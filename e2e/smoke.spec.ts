import { expect, test, type Page } from '@playwright/test';

type Probe = {
  consoleErrors: string[];
  pageErrors: string[];
  notFound: string[];
};

function attachProbe(page: Page): Probe {
  const probe: Probe = { consoleErrors: [], pageErrors: [], notFound: [] };
  page.on('console', (msg) => {
    if (msg.type() === 'error') probe.consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => probe.pageErrors.push(String(err)));
  page.on('response', (res) => {
    if (res.status() === 404) probe.notFound.push(res.url());
  });
  return probe;
}

function expectClean(probe: Probe): void {
  expect(probe.pageErrors, probe.pageErrors.join('\n')).toEqual([]);
  expect(probe.consoleErrors, probe.consoleErrors.join('\n')).toEqual([]);
  expect(probe.notFound, probe.notFound.join('\n')).toEqual([]);
}

async function openGame(page: Page, path: string): Promise<void> {
  await page.addInitScript(() => {
    localStorage.clear();
  });
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'BANKDRILL' })).toBeVisible();
  await expect(page.getByText('THE VAULT').first()).toBeVisible();
}

async function clickAct(page: Page, act: string): Promise<void> {
  const button = page.locator(`[data-act="${act}"]`).first();
  await expect(button).toBeVisible();
  // Headless WebGL can stall animation frames, so click through the DOM instead of waiting for pointer stability.
  await button.evaluate((el) => (el as HTMLElement).click());
}

test.describe('BANKDRILL production smoke', () => {
  test('title screen renders without console, page, or 404 errors', async ({ page }) => {
    const probe = attachProbe(page);
    await openGame(page, '/');
    await expect(page.locator('#screen-title')).toBeVisible();
    await page.waitForTimeout(1500);
    expectClean(probe);
  });

  test('debug hooks stay hidden on / and appear on /?debug=1', async ({ page }) => {
    await openGame(page, '/');
    const hidden = await page.evaluate(() => ({
      bankdrill: 'bankdrill' in window,
      bankdrillDebug: 'bankdrillDebug' in window,
    }));
    expect(hidden).toEqual({ bankdrill: false, bankdrillDebug: false });

    await openGame(page, '/?debug=1');
    await page.waitForFunction(() => 'bankdrill' in window && 'bankdrillDebug' in window);
    const exposed = await page.evaluate(() => {
      const debug = (window as unknown as { bankdrillDebug: { pose: () => unknown; startFreeRoam: () => void } }).bankdrillDebug;
      return {
        bankdrill: typeof (window as unknown as { bankdrill: unknown }).bankdrill === 'object',
        pose: typeof debug.pose === 'function',
        startFreeRoam: typeof debug.startFreeRoam === 'function',
      };
    });
    expect(exposed).toEqual({ bankdrill: true, pose: true, startFreeRoam: true });
  });

  test('camera settings open with first-person disabled by default', async ({ page }) => {
    const probe = attachProbe(page);
    await openGame(page, '/');
    await clickAct(page, 'camera-settings');
    await expect(page.locator('#screen-camera-settings')).toBeVisible();
    await expect(page.locator('#cam-fp')).toBeVisible();
    await expect(page.locator('#cam-fp')).not.toBeChecked();
    await expect(page.locator('#cam-dist')).toHaveValue('350');
    await expect(page.locator('#cam-fov')).toHaveValue('90');
    await expect(page.locator('#cam-shoulder')).toHaveValue('right');
    expectClean(probe);
  });

  test('character select switches from Guard One to Guard Two', async ({ page }) => {
    const probe = attachProbe(page);
    await openGame(page, '/?debug=1');
    await clickAct(page, 'new');
    await expect(page.locator('#screen-character')).toBeVisible();
    await expect(page.locator('[data-char="guardOne"]')).toHaveClass(/selected/);
    await page.locator('[data-char="guardTwo"]').evaluate((el) => (el as HTMLElement).click());
    await expect(page.locator('[data-char="guardTwo"]')).toHaveClass(/selected/);
    await expect(page.locator('[data-char="guardOne"]')).not.toHaveClass(/selected/);
    const character = await page.evaluate(() => {
      const ui = (window as unknown as { bankdrillUI: { save: () => { character: string } } }).bankdrillUI;
      return ui.save().character;
    });
    expect(character).toBe('guardTwo');
    expectClean(probe);
  });

  test('free roam starts in daytime and WASD moves the player', async ({ page }) => {
    const probe = attachProbe(page);
    await openGame(page, '/?debug=1');
    await page.waitForFunction(() => {
      const runtime = (window as unknown as { bankdrillRuntime?: { physics: () => { ready: boolean } } }).bankdrillRuntime;
      return runtime?.physics().ready === true;
    });
    await clickAct(page, 'roam');
    await expect(page.locator('#screen-roam-select')).toBeVisible();
    await clickAct(page, 'roam-start');
    await page.waitForFunction(() => {
      const ui = (window as unknown as { bankdrillUI?: { screen: () => string } }).bankdrillUI;
      return ui?.screen() === 'playing';
    });
    const pose = await page.evaluate(() => {
      const debug = (window as unknown as { bankdrillDebug: { pose: () => { time: string; weather: string; player: { x: number; z: number } } } }).bankdrillDebug;
      return debug.pose();
    });
    expect(pose.time).toBe('Day');
    expect(pose.weather).toBe('clear');
    await expect(page.locator('#hud-weather')).toContainText('Day', { timeout: 45_000 });

    await page.locator('#game-canvas').evaluate((el) => (el as HTMLElement).click());
    const before = pose.player;
    await page.keyboard.down('KeyW');
    await page.waitForFunction((start) => {
      const debug = (window as unknown as { bankdrillDebug: { pose: () => { player: { x: number; z: number } } } }).bankdrillDebug;
      const now = debug.pose().player;
      return Math.hypot(now.x - start.x, now.z - start.z) > 0.2;
    }, before, { timeout: 20_000 });
    await page.keyboard.up('KeyW');
    expectClean(probe);
  });

  test('mission 01 launches into its opening cinematic', async ({ page }) => {
    const probe = attachProbe(page);
    await openGame(page, '/?debug=1');
    await clickAct(page, 'new');
    await expect(page.locator('#screen-character')).toBeVisible();
    await clickAct(page, 'to-briefing');
    await expect(page.locator('#screen-briefing')).toBeVisible();
    await expect(page.locator('#briefing-title')).toContainText('Headquarters');
    await clickAct(page, 'launch-mission');
    await expect(page.locator('#cinematic-overlay')).toBeVisible({ timeout: 45_000 });
    await expect(page.locator('#cine-step')).toContainText('Step 1');
    await page.waitForFunction(() => {
      const mission = (window as unknown as { bankdrillMission01?: { state: () => { phase: string; step: number } } }).bankdrillMission01;
      const state = mission?.state();
      return state?.phase === 'cinematic' && state.step >= 1;
    });
    expectClean(probe);
  });
});
