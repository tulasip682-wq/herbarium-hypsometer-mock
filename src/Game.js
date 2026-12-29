import { CONFIG } from './config.js';
import { GameLoop } from './engine/GameLoop.js';
import { Renderer } from './engine/Renderer.js';
import { ConservatoryEnvironment } from './environment/ConservatoryEnvironment.js';
import { HypsometerNetwork } from './entities/HypsometerNetwork.js';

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
    this.environment = new ConservatoryEnvironment(config);
    this.network = new HypsometerNetwork(config);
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
  update(dt) {
    this.environment.update(dt);
    this.network.update(dt);
  }

  /**
   * Render current frame.
   * @param {{ fps: number, elapsed: number }} stats
   */
  render(stats) {
    this.renderer.render(stats, this.environment, this.network);
  }
}
