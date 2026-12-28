import type { MissionResult } from '../core/Progression';
import { escapeHtml } from './escapeHtml';

export function renderMissionResult(result: MissionResult): string {
  if (!result.success) {
    return `
      <p class="muted" id="failed-text">${escapeHtml(result.reason ?? 'The defense team failed to hold the objective.')}</p>
      <div class="debrief-grid">
        <div><div class="stat-label">Mission</div><div class="stat-value">${escapeHtml(result.title)}</div></div>
        <div><div class="stat-label">Score</div><div class="stat-value">${escapeHtml(result.score)}</div></div>
        <div><div class="stat-label">Location</div><div class="stat-value">${escapeHtml(result.location)}</div></div>
      </div>
    `;
  }
  return `
    <p class="muted" id="complete-text">${escapeHtml(result.title)} secured. Rank ${escapeHtml(result.rank)}. Currency +$${escapeHtml(result.currencyAwarded)}.</p>
    <div class="debrief-grid">
      <div><div class="stat-label">Mission Score</div><div class="stat-value" id="debrief-score">${escapeHtml(result.score)}</div></div>
      <div><div class="stat-label">Mission Rank</div><div class="stat-value" id="debrief-rank">${escapeHtml(result.rank)}</div></div>
      <div><div class="stat-label">Player Currency</div><div class="stat-value" id="debrief-cash">$${escapeHtml(result.currencyTotal)}</div></div>
      <div><div class="stat-label">Time Remaining</div><div class="stat-value">${escapeHtml(Math.max(0, Math.floor(result.remainingTime)))}s</div></div>
      <div><div class="stat-label">Waves Cleared</div><div class="stat-value">${escapeHtml(result.wavesCleared)} / ${escapeHtml(result.waveTotal)}</div></div>
      <div><div class="stat-label">Civilians / Gold</div><div class="stat-value">${escapeHtml(result.rescued)} · ${escapeHtml(result.goldRecovered)}</div></div>
    </div>
    <ul class="debrief-lines">
      ${result.lines.map((line) => `<li><span>${escapeHtml(line.label)}</span><strong>${escapeHtml(line.value)}</strong></li>`).join('')}
    </ul>
    <p class="muted">${result.unlockedNext ? `Mission ${escapeHtml(String(result.unlockedNext).padStart(2, '0'))} unlocked.` : result.campaignComplete ? 'Campaign complete. BANKDRILL vault secured.' : ''}</p>
  `;
}
