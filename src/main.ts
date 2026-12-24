import './style.css';
import { Game } from './Game';

const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas');
const ui = document.querySelector<HTMLElement>('#ui-root');
if (!canvas || !ui) {
  throw new Error('BANKDRILL failed to find canvas or UI root');
}

const game = new Game(canvas, ui);
(window as unknown as { bankdrill: Game }).bankdrill = game;
