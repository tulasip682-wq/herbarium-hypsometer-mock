/**
 * Manages boil-driven pressure buildup, controlled boil cycles,
 * adjustment limits, and pressure meter rendering.
 */
export class BoilSystem {
  /**
   * @param {import('../config.js').CONFIG} config
   */
  constructor(config) {
    this.config = config;
    this.pressure = config.boil.initialPressure;
    this.isBoiling = false;
    this.cycleCount = 0;
    this._pulse = 0;
  }

  /**
   * Begin building controlled boil pressure.
   */
  startBoil() {
    if (!this.isBoiling) {
      this.isBoiling = true;
      this.cycleCount += 1;
    }
  }

  /**
   * Stop active boiling and allow controlled decay.
   */
  stopBoil() {
    this.isBoiling = false;
  }

  /**
   * @returns {boolean}
   */
  canAdjust() {
    return this.pressure >= this.config.boil.minAdjustPressure;
  }

  /**
   * Consume pressure proportional to a node movement delta in pixels.
   * Returns the actual permitted movement scale in [0, 1].
   * @param {number} pixelDistance
   * @returns {number}
   */
  consumeForMovement(pixelDistance) {
    if (!this.canAdjust() || pixelDistance <= 0) return 0;
    const cost = pixelDistance * this.config.boil.moveCostPerPixel;
    if (this.pressure >= cost) {
      this.pressure = Math.max(0, this.pressure - cost);
      return 1;
    }
    const ratio = this.pressure / cost;
    this.pressure = 0;
    return Math.max(0, Math.min(1, ratio));
  }

  /**
   * @param {number} dt
   */
  update(dt) {
    this._pulse += dt;
    const { maxPressure, chargeRate, decayRate } = this.config.boil;

    if (this.isBoiling) {
      this.pressure = Math.min(maxPressure, this.pressure + chargeRate * dt);
    } else {
      this.pressure = Math.max(0, this.pressure - decayRate * dt);
    }
  }

  /**
   * Render the pressure meter and boil activation feedback.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width
   * @param {number} _height
   */
  render(ctx, width, _height) {
    const b = this.config.boil;
    const ratio = this.pressure / b.maxPressure;
    const isOver = this.pressure >= b.overpressureThreshold;
    const barW = 180;
    const barH = 12;
    const x = width - barW - 20;
    const y = 20;

    ctx.save();
    ctx.fillStyle = b.meterBg;
    ctx.fillRect(x - 6, y - 6, barW + 12, barH + 26);

    ctx.fillStyle = isOver
      ? b.overpressureColor
      : this.isBoiling
        ? b.boilActiveColor
        : b.meterFill;
    ctx.fillRect(x, y, barW * ratio, barH);

    ctx.strokeStyle = this.config.palette.textMuted;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, barW, barH);

    ctx.font = '11px Consolas, "Courier New", monospace';
    ctx.fillStyle = this.config.palette.textPrimary;
    const status = this.isBoiling ? 'BOILING' : this.canAdjust() ? 'READY' : 'LOW';
    ctx.fillText(`PRESSURE ${Math.round(this.pressure)}% [${status}]`, x, y + barH + 14);
    ctx.restore();
  }
}
