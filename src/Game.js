import { CONFIG } from './config.js';
import { GameLoop } from './engine/GameLoop.js';
import { Renderer } from './engine/Renderer.js';

/**
 * Top-level game coordinator.
 */
export class Game {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {import('./config.js').CONFIG} [config]
   */
  constructor(canvas, config = CONFIG) {
    this.config = config;
    this.canvas = canvas;
    this.renderer = new Renderer(canvas, config);
    this.loop = new GameLoop({
      maxDeltaSeconds: config.loop.maxDeltaSeconds,
      onUpdate: (dt) => this.update(dt),
      onRender: (stats) => this.render(stats),
    });
  }

  start() {
    this.loop.start();
  }

  stop() {
    this.loop.stop();
  }

  /**
   * Advance game state by dt seconds.
   * @param {number} _dt
   */
  update(_dt) {
    // Phase 1: core loop active; gameplay entities added in subsequent phases.
  }

  /**
   * Render current frame.
   * @param {{ fps: number, elapsed: number }} stats
   */
  render(stats) {
    this.renderer.render(stats);
  }
}
