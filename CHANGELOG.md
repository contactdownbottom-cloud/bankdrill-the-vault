# Changelog

All notable BANKDRILL: THE VAULT engineering changes are recorded here. Each Phase 1 item followed the 8-step change management discipline: identify affected files, evaluate risks, record the change, implement, run tests, fix errors, verify existing functionality, and document results.

## Phase 1 — Test suite, CI, save/security hardening, AssetLoader fix

Date: 2026-12-28  
Branch: `cursor/phase1-tests-ci-hardening-3cbc`  
Scope: review-only pull request. Not merged to `main`. Not deployed to production.

### 1. Vitest unit test suite

**Affected files:** `package.json`, `package-lock.json`, `vitest.config.ts`, `src/__tests__/*`

**Risk evaluation:** Low. Dev-only tooling. `tsconfig.json` stays unchanged so `npm run build` (`tsc && vite build`) still typechecks `src`. Tests live under `src/__tests__/` and compile with the same strict settings.

**Implementation:** Installed `vitest` and `happy-dom` as devDependencies. Added `"test": "vitest run"` and `"test:watch": "vitest"`. Covered Save, Progression, BankdrillCameraSystem, Mission01Score, MissionCountdown, AABB/collision helpers, HTML escaping, and AssetLoader catalog/HEAD probes.

**Verification:** `npm test` — 8 files, 30 tests, all passing. `npx tsc --noEmit` — zero errors.

### 2. Non-deploying PR CI workflow

**Affected files:** `.github/workflows/ci.yml`, `.github/workflows/deploy.yml`

**Risk evaluation:** Low for CI (does not deploy). Deploy workflow change is limited to Node 20 → 22 and `npm install` → `npm ci`. GitHub Pages trigger, `base: './'`, and deploy steps stay intact. The next `main` deploy will use the lockfile install path.

**Implementation:** Added `.github/workflows/ci.yml` on `pull_request` to `main` and `workflow_dispatch`. Runner: `ubuntu-latest`, Node 22 LTS, `npm ci`. Steps: `npx tsc --noEmit`, `npm test`, `npm run build`, advisory `npm audit --audit-level=high || true`. Updated `deploy.yml` only for Node 22 and `npm ci`.

**Verification:** Local equivalents passed: `npx tsc --noEmit`, `npm test`, `npm run build`. CI will run on the pull request.

### 3. Save, security, and `.gitignore` hardening

**Affected files:** `src/core/Save.ts`, `src/ui/escapeHtml.ts`, `src/ui/UI.ts`, `src/ui/CameraSettingsMenu.ts`, `src/ui/InventoryScreen.ts`, `src/ui/ResultsScreen.ts`, `src/main.ts`, `.gitignore`

**Risk evaluation:** Medium. Save sanitization can rewrite corrupt or out-of-range localStorage values to safe defaults. Valid v2 saves round-trip. Pre-v2 night defaults still migrate to daytime clear weather. Storage quota / private-mode failures now degrade instead of throwing. HTML escaping is applied to `innerHTML` interpolations; generated picture markup is left intact. Debug globals stay available in Vite dev and `?debug=1`. Production players no longer get cheat/teleport handles by default.

**Implementation:**
- `loadSave()` sanitizes types and bounds (currency, ranks, upgrades, graphics, controls, audio, weather, mission ids).
- `localStorage.getItem` / `setItem` / `removeItem` are wrapped in `try/catch`.
- Added tested `escapeHtml()` and applied it to dynamic `innerHTML` strings.
- Gated `window.bankdrill`, `bankdrillCamera`, `bankdrillMission01`, `bankdrillUI`, `bankdrillDebug`, and `bankdrillRuntime` behind `import.meta.env.DEV || ?debug=1`.
- Ignored `.env` and `.env.*`, keeping `!.env.example`.

**Verification:** Save/escapeHtml unit tests passed. Production preview: normal URL left all six debug hooks `undefined`; `?debug=1` exposed them as objects. Title, inventory, camera settings, pause, and free roam UI rendered without raw escaped tags.

### 4. AssetLoader double-download and dead guard probes

**Affected files:** `src/assets/AssetLoader.ts`, `src/__tests__/AssetLoader.test.ts`

**Risk evaluation:** Medium. Probe behavior changed from a Range GET that consumed the body to a HEAD check, then a single GLTF/FBX load. Catalog no longer lists nonexistent `guard-one` / `guard-two` GLB/FBX URLs. Guards continue to use the existing procedural/humanoid path. Mint dressing still calls `loadGroup()`, which hits the loader cache after preload.

**Implementation:** Replaced the Range probe with `probeModelUrl()` (`HEAD`, reject non-OK and `text/html`). Removed the four missing guard model URLs and unused fallback URLs that are not in the shipped catalog. Kept the 20 Mint CC0 `.glb` entries.

**Verification:** Vite preview HEAD on all 20 Mint models returned `200` + `model/gltf-binary`. Browser smoke: zero 404s, zero requests to `guard-one.glb` / `guard-two.glb` / matching FBX files. `bankdrillRuntime.assets()` reported 23/23 catalog loads. `mint()` reported 20 loaded, 0 failed, SUV and vault door applied.

### 5. Change record

**Affected files:** `CHANGELOG.md`

**Risk evaluation:** None. Documentation only.

**Verification results (local + production preview):**
- `npm test`: 30/30 passed
- `npx tsc --noEmit`: zero errors
- `npm run build`: succeeded; `dist/index.html` uses `./assets/...` (`base: './'`)
- Production preview smoke on `http://127.0.0.1:4173/` and `?debug=1`: zero console errors, zero 404s, daytime clear free roam, HUD/menus/pause intact, WASD moved the player (`z` 8 → 7.49) with `?debug=1`
- Existing gameplay functionality verified intact: title flow, inventory/loadout, camera settings (first-person off by default), free roam, Rapier physics, Mint world dressing

Existing campaign, combat, camera, and mission rules were not redesigned in this phase.

## Phase 2 — Bundle splitting, asset dedupe, license reconciliation

Date: 2026-12-28  
Branch: `cursor/phase1-tests-ci-hardening-3cbc`  
Scope: same review PR. Not merged to `main`. Not deployed to production.

### 1. Bundle code-splitting and size reduction

**Affected files:** `vite.config.ts`, `src/physics/PhysicsWorld.ts`, `src/gfx/PostFX.ts` (loaded dynamically), `src/assets/AssetLoader.ts`, `src/Game.ts`, `src/main.ts`

**Risk evaluation:** Medium. Title/boot now starts before Rapier WASM, Mission 01 controllers, and High-preset post-processing finish loading. AABB physics remains the fallback until Rapier is ready. Mission 01 start waits for its async chunk. Default Balanced/Performance presets never download PostFX. No `.fbx` files exist under `public/`; FBX support remains behind a dynamic import.

**Implementation:**
- Rapier loads with `import('@dimforge/rapier3d-compat')` inside `PhysicsWorld.init()`.
- PostFX loads only when the active quality preset enables bloom (`High`).
- `FBXLoader` is no longer a static import.
- Mission 01 game mode/manager load after the title screen is shown.
- `base: './'` is preserved. Vendor split keeps core `three` and Rapier in named chunks; Three addons stay out of the initial vendor chunk.

**Bundle sizes (production `npm run build`):**

| Chunk | Before raw / gzip | After raw / gzip |
|---|---|---|
| Initial main JS | 5,413,143 B / 1,958,438 B (`index-*.js` monolith) | `index` 329,568 / 93,201 + `three` 600,192 / 146,312 |
| Rapier WASM physics | included in monolith | async `rapier` 4,332,586 / 1,651,124 |
| PostFX | included in monolith | async `PostFX` 80,546 / 43,030 (High only) |
| FBXLoader | included in monolith | async `FBXLoader` 50,228 / 16,352 (only if an FBX is requested) |
| Mission 01 | included in monolith | async `Mission01GameMode` 8,005 / 2,701 + `Mission01Manager` 14,919 / 4,879 |

Initial JS dropped from one 5.41 MB file to about 0.93 MB raw / 0.24 MB gzip before Rapier, Mission 01, and PostFX.

**Verification:** `npm test` 34/34, `npx tsc --noEmit` clean, `npm run build` clean. Production preview loaded `index` + `three` first; Rapier and Mission 01 arrived asynchronously. Balanced gameplay reported `postEnabled: false` and did not request the PostFX chunk.

### 2. Deduplicate identical image assets

**Affected files:** deleted `public/assets/civilians/*` and `public/assets/intruders/*` (15 byte-identical copies, 3,887,914 B / 3.71 MB). Canonical files remain under `public/assets/characters/`.

**Risk evaluation:** Low. Runtime code already referenced `./assets/characters/...`. No unique character, weapon, vehicle, or environment asset was removed or recompressed.

**Implementation:** Confirmed each duplicate hashed identically to a `characters/` file, then removed the unused copies. No code path referenced the deleted folders.

**Verification:** zero remaining image hash collisions. Preview HEAD checks returned 200 for all 98 remaining PNG/WEBP/JPG/GLB files. Smoke requests never hit `/civilians/` or `/intruders/`. Guard, civilian, and weapon textures loaded at 200.

### 3. Reconcile `ASSET_LICENSES.md`

**Affected files:** `ASSET_LICENSES.md`

**Risk evaluation:** Low. Documentation only. The previous audit listed Mint character GLBs and texture-set folders that are not shipped, and omitted Creative Director character/weapon art plus several on-disk textures.

**Implementation:** Rewrote the audit so every file currently under `public/assets/` has a canonical path, license, commercial-use flag, and attribution status. Unshipped Mint character GLBs are listed separately as not present in the repo.

**Verification:** unit test asserts every `public/assets` file path appears in `ASSET_LICENSES.md`.

### 4. Tests and gameplay verification

**Affected files:** `src/__tests__/phase2Assets.test.ts`

**Verification results:**
- `npm test`: 9 files, 34 tests, all passing
- `npx tsc --noEmit`: zero errors
- `npm run build`: succeeded; `dist/index.html` still uses `./assets/...`
- Production preview smoke on `/?debug=1`: title rendered, zero console errors, zero 404s, 23/23 catalog loads, 20/20 Mint models, Rapier ready with 132 colliders, daytime clear free roam, HUD/camera intact, WASD moved the player (`z` 8 → 7.49), Escape paused
- Existing gameplay functionality verified intact after the split and asset cleanup

## Phase 3 — Modular refactor of Game, Humanoid, and UI

Date: 2026-12-28  
Branch: `cursor/phase1-tests-ci-hardening-3cbc`  
Scope: same review PR. Not merged to `main`. Not deployed to production.

### 1. Split `src/Game.ts` into gameplay subsystems

**Affected files:** `src/Game.ts`, `src/game/actors.ts`, `src/game/combatMath.ts`, `src/game/playLoop.ts`, `src/game/vehicleControl.ts`, `src/game/armoryPreview.ts`, `src/game/menuFlow.ts`, `src/game/debugHooks.ts`

**Risk evaluation:** Medium. Combat, movement, vehicle entry, co-op partner AI, mission scoring, HUD sync, and `?debug=1` hooks must keep the same behavior. `Game` remains the public orchestrator imported by `main.ts`.

**Implementation:** Moved actor types, hitscan math, the player/combat/enemy/mission loop, vehicle enter/drive, armory preview rendering, inventory/settings navigation, and debug hooks out of `Game.ts`. `Game.ts` is now 995 lines and still owns boot, session start, rendering, and the debug method names used by `?debug=1`.

**Verification:** `npx tsc --noEmit` clean after the split. Gameplay smoke is recorded below.

### 2. Split `src/characters/Humanoid.ts`

**Affected files:** `src/characters/Humanoid.ts`, `src/characters/humanoidParts.ts`, `src/characters/humanoidBuilders.ts`, `src/characters/weaponMesh.ts`, `src/characters/humanoidAnim.ts`

**Risk evaluation:** Medium. Guard One, Guard Two, the four Intruders, and both Civilians must keep the same proportions, outfits, faces, and procedural poses. Existing imports of `createHumanoid`, `animateHumanoid`, `attachWeapon`, `createWeaponMesh`, and `setMask` stay on `Humanoid.ts`.

**Implementation:** Mesh helpers, materials, photo faces, and boots moved to `humanoidParts.ts`. Character construction moved to `humanoidBuilders.ts`. Weapon meshes moved to `weaponMesh.ts`. Pose reset and `animateHumanoid` moved to `humanoidAnim.ts`. `Humanoid.ts` is the 85-line public facade.

**Verification:** Typecheck passed. Character select and free-roam spawn still construct the same rigs.

### 3. Split `src/ui/UI.ts`

**Affected files:** `src/ui/UI.ts`, `src/ui/shellMarkup.ts`, `src/ui/hudView.ts`

**Risk evaluation:** Medium. Screen markup, button `data-act` bindings, and HUD updates must stay identical. Dynamic debrief and progress strings still go through `escapeHtml()`.

**Implementation:** The mounted screen HTML moved to `shellMarkup()`. HUD vitals, prompts, co-op overlay, and portraits moved to `HudView`. `UI` still owns screen switching, menus, and handler wiring.

**Verification:** Typecheck passed. Title, character select, camera settings, and HUD were exercised in the production preview.

### 4. Remove unused `FollowCamera.ts`

**Affected files:** deleted `src/camera/FollowCamera.ts`

**Risk evaluation:** Low. The file was a one-line re-export of `BankdrillCameraSystem` and had no remaining imports.

**Implementation:** Confirmed zero references outside the file itself, then removed it.

**Verification:** Repository search finds no `FollowCamera` references.

### 5. Tests and verification

**Affected files:** `src/__tests__/phase3Modules.test.ts`

**Verification results:**
- `npm test`: 10 files, 39 tests, all passing
- `npx tsc --noEmit`: zero errors
- `npm run build`: succeeded; `dist/index.html` still uses `./assets/...`. Initial chunks remain `index` 326.46 kB / 94.76 kB gzip and `three` 600.19 kB / 148.69 kB gzip. Rapier, PostFX, FBXLoader, and Mission 01 stay async.
- Production preview smoke on `/?debug=1`: title rendered, zero console errors, zero 404s, 20/20 Mint models, Rapier ready with 132 colliders, Camera Settings opened, Character Select switched to Guard Two, daytime clear free roam, WASD moved the player (`z` 8 → 7.49), Mission 01 started into cinematic step 1.

## Phase 4 — Playwright E2E smoke suite and PR CI

Date: 2026-12-28  
Branch: `cursor/phase1-tests-ci-hardening-3cbc`  
Scope: same review PR. Not merged to `main` by this change. The repository owner will merge PR #15 after CI is green; that merge deploys through the existing GitHub Pages workflow.

### 1. Playwright E2E smoke suite

**Affected files:** `package.json`, `package-lock.json`, `playwright.config.ts`, `e2e/smoke.spec.ts`, `.gitignore`

**Risk evaluation:** Low for gameplay. The suite only reads the production preview and clicks existing menu actions. Headless Chromium uses software WebGL (`--use-gl=angle --use-angle=swiftshader --enable-webgl --ignore-gpu-blocklist`) so the checks can run on GitHub Actions. Menu clicks go through the DOM because a stalled animation frame can make Playwright's pointer-stability wait time out.

**Implementation:** Added `@playwright/test` and `npm run test:e2e`. `playwright.config.ts` starts `vite preview` on port 4173 with `--strictPort` and runs Chromium. `e2e/smoke.spec.ts` checks the production `dist/` build for:
- title screen with zero `console.error`, zero `pageerror`, and zero HTTP 404s
- debug hooks hidden on `/` and exposed on `/?debug=1`
- Camera Settings defaults, including First-Person unchecked
- Character Select switching Guard One to Guard Two
- daytime Free Roam and WASD movement
- Mission 01 opening cinematic

`npm run test:e2e` expects `npm run build` first so preview serves `dist/`.

**Verification:** `npm run test:e2e` — 6 passed.

### 2. Wire E2E into pull-request CI

**Affected files:** `.github/workflows/ci.yml`

**Risk evaluation:** Low. The new `e2e` job runs only on pull requests to `main` and `workflow_dispatch`. It does not deploy. It rebuilds, installs Chromium, and runs the smoke suite after the existing `verify` job.

**Implementation:** Added an `e2e` job that runs `npm ci`, `npm run build`, `npx playwright install --with-deps chromium`, and `npm run test:e2e`.

**Verification:** Local equivalents passed. CI will run the new job on the pull request.

### 3. Deploy workflow left ready for the approved merge

**Affected files:** none in `.github/workflows/deploy.yml`

**Risk evaluation:** Low. `deploy.yml` still builds and publishes GitHub Pages on push to `main`. This Phase 4 commit does not change that flow.

**Implementation:** Left the deploy workflow unchanged so the approved merge of PR #15 can deploy. For later deploys, a GitHub Environment protection rule on `github-pages` can require a manual reviewer before Pages publishes. That rule is optional and is not enabled here, because the owner approved merge-to-deploy for this pull request.

**Verification:** `deploy.yml` still triggers on push to `main` and deploys `./dist`.

### 4. Final verification

**Verification results:**
- `npm test`: 10 files, 39 tests, all passing
- `npx tsc --noEmit`: zero errors
- `npm run build`: succeeded; `dist/index.html` still uses `./assets/...`
- `npm run test:e2e`: 6/6 passing against the production preview

