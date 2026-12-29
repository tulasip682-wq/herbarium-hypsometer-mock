/**
 * Manages Level 1: The Conservatory Introduction, tracking tutorial objectives,
 * grace period before active spore-drift cycles, win/lose conditions, and restart.
 */
export class LevelManager {
  /**
   * @param {import('../config.js').CONFIG} config
   * @param {import('../entities/HypsometerNetwork.js').HypsometerNetwork} network
   * @param {import('../mechanics/BoilSystem.js').BoilSystem} boilSystem
   * @param {import('../hazards/SporeHazardSystem.js').SporeHazardSystem} hazardSystem
   * @param {import('../physics/CollisionSystem.js').CollisionSystem} collisionSystem
   */
  constructor(config, network, boilSystem, hazardSystem, collisionSystem) {
    this.config = config;
    this.network = network;
    this.boilSystem = boilSystem;
    this.hazardSystem = hazardSystem;
    this.collisionSystem = collisionSystem;

    /** @type {'playing'|'won'|'lost'} */
    this.status = 'playing';
    this.elapsed = 0;
    this.contaminationExposure = 0;
    this.measurementsCompleted = 0;
    this.exitUnlocked = false;
  }

  restart() {
    this.status = 'playing';
    this.elapsed = 0;
    this.contaminationExposure = 0;
    this.measurementsCompleted = 0;
    this.exitUnlocked = false;

    this.network.nodes = [];
    this.network._nextId = 1;
    this.network.selectedNodeId = null;
    this.network._seedInitialNodes();

    this.boilSystem.pressure = this.config.boil.initialPressure;
    this.boilSystem.isBoiling = false;
    this.boilSystem.cycleCount = 0;

    this.hazardSystem.elapsed = 0;
    this.hazardSystem.phase = 'calm';
    this.hazardSystem.targetShaftIndex = 0;

    this.collisionSystem.feedbackTimer = 0;
    this.collisionSystem.lastFeedback = '';
    this.collisionSystem.hasConflict = false;
    this.collisionSystem.contaminatedNodeIds.clear();
  }

  /**
   * @returns {boolean}
   */
  isHazardActiveWindow() {
    return this.elapsed >= this.config.level1.introGraceSeconds;
  }

  /**
   * @param {number} dt
   */
  update(dt) {
    if (this.status !== 'playing') return;

    this.elapsed += dt;

    const { alignedCount } = this.network.computeMeasurements();
    this.measurementsCompleted = alignedCount;

    if (alignedCount >= this.config.level1.requiredAlignments) {
      this.exitUnlocked = true;
      this.status = 'won';
      return;
    }

    if (this.collisionSystem.contaminatedNodeIds.size > 0) {
      this.contaminationExposure += dt;
      if (this.contaminationExposure >= this.config.level1.maxContaminationSeconds) {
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
    ctx.save();
    ctx.font = '11px Consolas, "Courier New", monospace';
    ctx.fillStyle = this.config.palette.textPrimary;
    ctx.fillText(
      `${this.config.level1.name} | Alignments: ${this.measurementsCompleted}/${this.config.level1.requiredAlignments}`,
      16,
      height - 16
    );

    ctx.fillStyle = this.config.palette.textMuted;
    ctx.textAlign = 'right';
    ctx.fillText('Arrows/WASD: Move | Space/B: Boil | R: Restart', width - 16, height - 16);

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
          ? 'LEVEL 1 COMPLETE — EXIT UNLOCKED'
          : 'CONTAMINATION OVERLOAD — LEVEL FAILED',
        width / 2,
        y + 30
      );

      ctx.font = '11px Consolas, "Courier New", monospace';
      ctx.fillStyle = this.config.palette.textPrimary;
      ctx.fillText('Press R to restart Level 1', width / 2, y + 54);
    }
    ctx.restore();
  }
}
