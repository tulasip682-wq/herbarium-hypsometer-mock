import { ProgressStore } from '../progression/ProgressStore.js';
import { ScoreSystem } from '../progression/ScoreSystem.js';

/**
 * Manages Levels 1-4, tracking objectives, grace periods,
 * win/lose conditions, sequential unlocking, and persistence.
 */
export class LevelManager {
  /**
   * @param {import('../config.js').CONFIG} config
   * @param {import('../entities/HypsometerNetwork.js').HypsometerNetwork} network
   * @param {import('../mechanics/BoilSystem.js').BoilSystem} boilSystem
   * @param {import('../hazards/SporeHazardSystem.js').SporeHazardSystem} hazardSystem
   * @param {import('../physics/CollisionSystem.js').CollisionSystem} collisionSystem
   */
  constructor(
    config,
    network,
    boilSystem,
    hazardSystem,
    collisionSystem,
    progressStore = null
  ) {
    this.config = config;
    this.network = network;
    this.boilSystem = boilSystem;
    this.hazardSystem = hazardSystem;
    this.collisionSystem = collisionSystem;
    this.progress =
      progressStore ??
      new ProgressStore(config.progression.storageKey, config.progression.totalLevels);
    this.scoreSystem = new ScoreSystem(config);
    /** @type {{ score: number, rating: string, achievements: string[] } | null} */
    this.lastResult = null;

    /** @type {1|2|3|4} */
    this.currentLevel = 1;
    /** @type {'playing'|'won'|'lost'} */
    this.status = 'playing';
    this.elapsed = 0;
    this.contaminationExposure = 0;
    this.measurementsCompleted = 0;
    this.exitUnlocked = false;
    this.lastResult = null;
  }

  getActiveLevelConfig() {
    if (this.currentLevel === 4) return this.config.level4;
    if (this.currentLevel === 3) return this.config.level3;
    if (this.currentLevel === 2) return this.config.level2;
    return this.config.level1;
  }

  /**
   * @param {1|2|3|4} levelNumber
   * @returns {boolean}
   */
  loadLevel(levelNumber) {
    if (!this.progress.isUnlocked(levelNumber)) {
      return false;
    }
    this.currentLevel =
      levelNumber === 4 ? 4 : levelNumber === 3 ? 3 : levelNumber === 2 ? 2 : 1;
    this.restart();
    return true;
  }

  advanceToNextLevel() {
    if (this.status !== 'won') return;
    if (this.currentLevel === 1) this.loadLevel(2);
    else if (this.currentLevel === 2) this.loadLevel(3);
    else if (this.currentLevel === 3) this.loadLevel(4);
  }

  restart() {
    this.status = 'playing';
    this.elapsed = 0;
    this.contaminationExposure = 0;
    this.measurementsCompleted = 0;
    this.exitUnlocked = false;
    this.lastResult = null;

    this.network.nodes = [];
    this.network._nextId = 1;
    this.network.selectedNodeId = null;
    this.network._seedInitialNodes();

    if (this.currentLevel === 2 || this.currentLevel === 4) {
      // Split-rail / multi-shaft arrangement with non-identical charges
      const { width, height } = this.config.canvas;
      const marginX = width * 0.14;
      const span = width - marginX * 2;
      const step = span / Math.max(1, this.config.environment.shaftCount - 1);
      this.network.addNode({
        shaftIndex: 0,
        x: Math.round(marginX),
        y: Math.round(height * 0.28),
        charge: 0.4,
        state: 'active',
        label: 'N-05',
      });
      this.network.addNode({
        shaftIndex: 2,
        x: Math.round(marginX + 2 * step),
        y: Math.round(height * 0.34),
        charge: 0.9,
        state: 'active',
        label: 'N-06',
      });
    }

    if (this.currentLevel === 4) {
      const { width, height } = this.config.canvas;
      const marginX = width * 0.14;
      const span = width - marginX * 2;
      const step = span / Math.max(1, this.config.environment.shaftCount - 1);
      this.network.addNode({
        shaftIndex: 1,
        x: Math.round(marginX + step),
        y: Math.round(height * 0.66),
        charge: 0.5,
        state: 'active',
        label: 'N-07',
      });
      this.network.addNode({
        shaftIndex: 3,
        x: Math.round(marginX + 3 * step),
        y: Math.round(height * 0.24),
        charge: 0.3,
        state: 'active',
        label: 'N-08',
      });
    }

    this.boilSystem.pressure = this.config.boil.initialPressure;
    this.boilSystem.isBoiling = false;
    this.boilSystem.cycleCount = 0;

    this.hazardSystem.elapsed = 0;
    this.hazardSystem.phase = 'calm';
    this.hazardSystem.targetShaftIndex = 0;
    this.hazardSystem.dualShaftMode = this.currentLevel === 3 || this.currentLevel === 4;

    this.collisionSystem.feedbackTimer = 0;
    this.collisionSystem.lastFeedback = '';
    this.collisionSystem.hasConflict = false;
    this.collisionSystem.contaminatedNodeIds.clear();
  }

  /**
   * @returns {boolean}
   */
  isHazardActiveWindow() {
    return this.elapsed >= this.getActiveLevelConfig().introGraceSeconds;
  }

  /**
   * @param {number} dt
   */
  update(dt) {
    if (this.status !== 'playing') return;

    this.elapsed += dt;
    const lvlCfg = this.getActiveLevelConfig();

    const { alignedCount } = this.network.computeMeasurements();
    this.measurementsCompleted = alignedCount;

    if (alignedCount >= lvlCfg.requiredAlignments) {
      this.exitUnlocked = true;
      this.status = 'won';
      this.lastResult = this.scoreSystem.evaluate({
        levelNumber: this.currentLevel,
        alignments: alignedCount,
        elapsedSeconds: this.elapsed,
        boilCycles: this.boilSystem.cycleCount,
        contaminationExposure: this.contaminationExposure,
      });
      this.progress.markCompleted(
        this.currentLevel,
        this.lastResult.score,
        this.lastResult.achievements
      );
      return;
    }

    if (this.collisionSystem.contaminatedNodeIds.size > 0) {
      this.contaminationExposure += dt;
      if (this.contaminationExposure >= lvlCfg.maxContaminationSeconds) {
        this.status = 'lost';
      }
    } else {
      this.contaminationExposure = Math.max(0, this.contaminationExposure - dt * 0.5);
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width
   * @param {number} height
   */
  render(ctx, width, height) {
    const lvlCfg = this.getActiveLevelConfig();
    ctx.save();
    ctx.font = '11px Consolas, "Courier New", monospace';
    ctx.fillStyle = this.config.palette.textPrimary;
    ctx.fillText(
      `${lvlCfg.name} | Alignments: ${this.measurementsCompleted}/${lvlCfg.requiredAlignments}`,
      16,
      height - 16
    );

    ctx.fillStyle = this.config.palette.textMuted;
    ctx.textAlign = 'right';
    ctx.fillText('1-4: Select Level | Space/B: Boil | R: Restart', width - 16, height - 16);

    // Compact level selector bar with locked/completed indicators
    ctx.textAlign = 'left';
    let lx = 16;
    const ly = 60;
    for (let lvl = 1; lvl <= this.config.progression.totalLevels; lvl += 1) {
      const unlocked = this.progress.isUnlocked(lvl);
      const completed = this.progress.isCompleted(lvl);
      const isCurrent = lvl === this.currentLevel;
      const tag = !unlocked ? `[${lvl}:L]` : completed ? `[${lvl}*]` : `[${lvl}]`;
      ctx.fillStyle = isCurrent
        ? this.config.boil.boilActiveColor
        : unlocked
          ? this.config.palette.textPrimary
          : this.config.palette.textMuted;
      ctx.fillText(tag, lx, ly);
      lx += 42;
    }

    if (this.status === 'won' || this.status === 'lost') {
      const boxW = 360;
      const boxH = 74;
      const x = Math.round((width - boxW) / 2);
      const y = Math.round((height - boxH) / 2);

      ctx.fillStyle = 'rgba(13, 24, 20, 0.92)';
      ctx.fillRect(x, y, boxW, boxH);
      ctx.strokeStyle =
        this.status === 'won'
          ? this.config.hypsometer.alignedColor
          : this.config.hypsometer.conflictColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 0.5, y + 0.5, boxW, boxH);

      ctx.textAlign = 'center';
      ctx.font = '14px Consolas, "Courier New", monospace';
      ctx.fillStyle =
        this.status === 'won'
          ? this.config.hypsometer.alignedColor
          : this.config.hypsometer.conflictColor;
      ctx.fillText(
        this.status === 'won'
          ? `LEVEL ${this.currentLevel} COMPLETE — EXIT UNLOCKED`
          : 'CONTAMINATION OVERLOAD — LEVEL FAILED',
        width / 2,
        y + 30
      );

      ctx.font = '11px Consolas, "Courier New", monospace';
      ctx.fillStyle = this.config.palette.textPrimary;
      const scoreLine =
        this.status === 'won' && this.lastResult
          ? `Score: ${this.lastResult.score} (${this.lastResult.rating}) | `
          : '';
      const hint =
        this.status === 'won' && this.currentLevel < 4
          ? `${scoreLine}Press N for Level ${this.currentLevel + 1} | R to Restart`
          : `${scoreLine}Press R to restart Level ${this.currentLevel}`;
      ctx.fillText(hint, width / 2, y + 54);
    }
    ctx.restore();
  }
}
