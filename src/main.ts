import './style.css';
import { Game } from './Game';

const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas');
const ui = document.querySelector<HTMLElement>('#ui-root');
if (!canvas || !ui) {
  throw new Error('BANKDRILL failed to find canvas or UI root');
}

const game = new Game(canvas, ui);
(window as unknown as { bankdrill: Game }).bankdrill = game;
(window as unknown as { bankdrillMission01: unknown }).bankdrillMission01 = {
  start: () => {
    game.ui.handlers.onStartMission(1);
  },
  skipToSelect: () => game.mission01.debugSkipToSelect(),
  skipToGameplay: () => game.mission01.debugSkipToGameplay({ character: game.save.selectedCharacter, mode: game.mode }),
  succeed: () => game.mission01.debugSucceed(),
  fail: () => game.mission01.debugFail(),
  state: () => ({
    phase: game.mission01.phase,
    step: game.mission01.cinematic.step,
    hud: game.mission01.inGameplay || game.mission01.phase === 'success' || game.mission01.phase === 'failure' ? game.mission01Manager.hud() : null,
    debrief: game.mission01.debrief,
    currency: game.save.currency,
    unlocked: game.save.campaignUnlocked,
    rank: game.save.missionRanks.m1 ?? null,
  }),
};
