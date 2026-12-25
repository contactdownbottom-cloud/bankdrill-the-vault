import type { MissionResult } from '../core/Progression';

export function renderMissionResult(result: MissionResult): string {
  if (!result.success) {
    return `
      <p class="muted" id="failed-text">${result.reason ?? 'The defense team failed to hold the objective.'}</p>
      <div class="debrief-grid">
        <div><div class="stat-label">Mission</div><div class="stat-value">${result.title}</div></div>
        <div><div class="stat-label">Score</div><div class="stat-value">${result.score}</div></div>
        <div><div class="stat-label">Location</div><div class="stat-value">${result.location}</div></div>
      </div>
    `;
  }
  return `
    <p class="muted" id="complete-text">${result.title} secured. Rank ${result.rank}. Currency +$${result.currencyAwarded}.</p>
    <div class="debrief-grid">
      <div><div class="stat-label">Mission Score</div><div class="stat-value" id="debrief-score">${result.score}</div></div>
      <div><div class="stat-label">Mission Rank</div><div class="stat-value" id="debrief-rank">${result.rank}</div></div>
      <div><div class="stat-label">Player Currency</div><div class="stat-value" id="debrief-cash">$${result.currencyTotal}</div></div>
      <div><div class="stat-label">Time Remaining</div><div class="stat-value">${Math.max(0, Math.floor(result.remainingTime))}s</div></div>
      <div><div class="stat-label">Waves Cleared</div><div class="stat-value">${result.wavesCleared} / ${result.waveTotal}</div></div>
      <div><div class="stat-label">Civilians / Gold</div><div class="stat-value">${result.rescued} · ${result.goldRecovered}</div></div>
    </div>
    <ul class="debrief-lines">
      ${result.lines.map((line) => `<li><span>${line.label}</span><strong>${line.value}</strong></li>`).join('')}
    </ul>
    <p class="muted">${result.unlockedNext ? `Mission ${String(result.unlockedNext).padStart(2, '0')} unlocked.` : result.campaignComplete ? 'Campaign complete. BANKDRILL vault secured.' : ''}</p>
  `;
}
