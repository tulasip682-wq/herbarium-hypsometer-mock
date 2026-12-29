/**
 * Manages predictable spore drift contamination cycles across conservatory shafts,
 * providing visual warnings and temporary rail interference.
 */
export class SporeHazardSystem {
  /**
   * @param {import('../config.js').CONFIG} config
   */
  constructor(config) {
    this.config = config;
    this.elapsed = 0;
    this.targetShaftIndex = 0;
    this.dualShaftMode = false;
    /** @type {'calm'|'warning'|'active'} */
    this.phase = 'calm';

    this._spores = Array.from({ length: 18 }, (_, i) => ({
      offsetX: ((i * 0.6180339887) % 1) - 0.5,
      yRatio: (i * 0.3819660113) % 1,
      radius: 2 + (i % 3),
      speed: 0.14 + (i % 4) * 0.04,
    }));
  }

  /**
   * @param {number} dt
   */
  update(dt) {
    this.elapsed += dt;
    const { cycleDuration, warningDuration, activeDuration } = this.config.hazards;
    const shaftCount = this.config.environment.shaftCount;

    const cycleIndex = Math.floor(this.elapsed / cycleDuration);
    this.targetShaftIndex = cycleIndex % shaftCount;

    const cycleTime = this.elapsed % cycleDuration;
    const calmDuration = Math.max(0, cycleDuration - warningDuration - activeDuration);

    if (cycleTime < calmDuration) {
      this.phase = 'calm';
    } else if (cycleTime < calmDuration + warningDuration) {
      this.phase = 'warning';
    } else {
      this.phase = 'active';
    }
  }

  /**
   * @param {number} shaftIndex
   * @returns {boolean}
   */
  isShaftContaminated(shaftIndex) {
    if (this.phase !== 'active') return false;
    if (shaftIndex === this.targetShaftIndex) return true;
    if (this.dualShaftMode) {
      const secondary = (this.targetShaftIndex + 2) % this.config.environment.shaftCount;
      return shaftIndex === secondary;
    }
    return false;
  }

  /**
   * Returns movement scale factor in (0, 1] for a given shaft.
   * @param {number} shaftIndex
   * @returns {number}
   */
  getInterferenceFactor(shaftIndex) {
    if (this.isShaftContaminated(shaftIndex)) {
      return this.config.hazards.interferenceFactor;
    }
    return 1;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width
   * @param {number} height
   */
  render(ctx, width, height) {
    if (this.phase === 'calm') return;

    const count = this.config.environment.shaftCount;
    const marginX = width * 0.14;
    const span = width - marginX * 2;
    const step = count > 1 ? span / (count - 1) : 0;
    const cx = Math.round(marginX + this.targetShaftIndex * step);
    const topY = height * 0.14;
    const bottomY = height * 0.78;
    const zoneW = 52;

    ctx.save();
    if (this.phase === 'warning') {
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 10);
      ctx.fillStyle = this.config.hazards.warningColor;
      ctx.globalAlpha = 0.4 + pulse * 0.5;
      ctx.fillRect(cx - zoneW / 2, topY, zoneW, bottomY - topY);

      ctx.globalAlpha = 1;
      ctx.font = '10px Consolas, "Courier New", monospace';
      ctx.fillStyle = '#e7d27c';
      ctx.textAlign = 'center';
      ctx.fillText('SPORE WARN', cx, topY - 6);
    } else if (this.phase === 'active') {
      ctx.fillStyle = this.config.hazards.sporeColor;
      ctx.fillRect(cx - zoneW / 2, topY, zoneW, bottomY - topY);

      ctx.fillStyle = this.config.hazards.sporeParticleColor;
      for (const spore of this._spores) {
        const yNorm = (spore.yRatio + this.elapsed * spore.speed) % 1;
        const py = topY + yNorm * (bottomY - topY);
        const px = cx + spore.offsetX * (zoneW - 10);
        ctx.beginPath();
        ctx.arc(px, py, spore.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.font = '10px Consolas, "Courier New", monospace';
      ctx.fillStyle = '#e094a8';
      ctx.textAlign = 'center';
      ctx.fillText('CONTAMINATED', cx, topY - 6);
    }
    ctx.restore();
  }
}
