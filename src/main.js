import { CONFIG } from './config.js';
import { Game } from './Game.js';

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  const statusEl = document.getElementById('status-text');

  if (!(canvas instanceof HTMLCanvasElement)) {
    if (statusEl) statusEl.textContent = 'Error: #game-canvas element not found.';
    return;
  }

  try {
    const game = new Game(canvas, CONFIG);
    game.start();

    if (statusEl) {
      statusEl.textContent = `Running (${CONFIG.canvas.width}x${CONFIG.canvas.height})`;
    }
  } catch (err) {
    console.error('Failed to initialize game:', err);
    if (statusEl) {
      statusEl.textContent = `Startup error: ${err instanceof Error ? err.message : String(err)}`;
    }
  }
}

window.addEventListener('DOMContentLoaded', bootstrap);
