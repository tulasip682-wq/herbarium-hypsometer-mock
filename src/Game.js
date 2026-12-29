import { CONFIG } from './config.js';
import { GameLoop } from './engine/GameLoop.js';
import { Renderer } from './engine/Renderer.js';
import { ConservatoryEnvironment } from './environment/ConservatoryEnvironment.js';
import { HypsometerNetwork } from './entities/HypsometerNetwork.js';
import { InputController } from './input/InputController.js';
import { BoilSystem } from './mechanics/BoilSystem.js';
import { SporeHazardSystem } from './hazards/SporeHazardSystem.js';
import { CollisionSystem } from './physics/CollisionSystem.js';
import { LevelManager } from './levels/LevelManager.js';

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
    this.boilSystem = new BoilSystem(config);
    this.hazardSystem = new SporeHazardSystem(config);
    this.collisionSystem = new CollisionSystem(config);
    this.levelManager = new LevelManager(
      config,
      this.network,
      this.boilSystem,
      this.hazardSystem,
      this.collisionSystem
    );
    this.input = new InputController(
      canvas,
      this.network,
      config,
      this.boilSystem,
      this.hazardSystem,
      () => this.levelManager.restart(),
      () => this.levelManager.advanceToNextLevel(),
      (lvl) => this.levelManager.loadLevel(lvl)
    );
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

  destroy() {
    this.stop();
    this.input.destroy();
  }

  /**
   * Advance game state by dt seconds.
   * @param {number} dt
   */
  update(dt) {
    this.input.update(dt);
    this.boilSystem.update(dt);
    if (this.levelManager.isHazardActiveWindow()) {
      this.hazardSystem.update(dt);
    }
    this.environment.update(dt);
    this.network.update(dt);
    this.collisionSystem.update(dt, this.network, this.hazardSystem);
    this.levelManager.update(dt);
  }

  /**
   * Render current frame.
   * @param {{ fps: number, elapsed: number }} stats
   */
  render(stats) {
    this.renderer.render(
      stats,
      this.environment,
      this.network,
      this.boilSystem,
      this.hazardSystem,
      this.collisionSystem,
      this.levelManager
    );
  }
}
