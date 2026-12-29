/**
 * Layered botanical glass conservatory environment with atmospheric lighting,
 * glass reflections, vertical shafts, measurement rails, and subtle animations.
 */
export class ConservatoryEnvironment {
  /**
   * @param {import('../config.js').CONFIG} config
   */
  constructor(config) {
    this.config = config;
    this.time = 0;

    this._dustMotes = Array.from({ length: config.environment.dustCount }, (_, i) => ({
      x: (i * 0.6180339887) % 1,
      y: (i * 0.3819660113) % 1,
      radius: 1 + (i % 3) * 0.6,
      speedY: 0.008 + (i % 5) * 0.003,
      phase: i * 0.9,
    }));
  }

  /**
   * Advance subtle environmental animations.
   * @param {number} dt
   */
  update(dt) {
    this.time += dt;
  }

  /**
   * Render all conservatory layers to the 2D canvas.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width
   * @param {number} height
   */
  render(ctx, width, height) {
    this._drawAtmosphere(ctx, width, height);
    this._drawGlassStructure(ctx, width, height);
    this._drawVerticalShaftsAndRails(ctx, width, height);
    this._drawBotanicalDecorations(ctx, width, height);
    this._drawDustMotes(ctx, width, height);
  }

  _drawAtmosphere(ctx, width, height) {
    const c = this.config.palette.conservatory;
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    skyGrad.addColorStop(0, c.skyTop);
    skyGrad.addColorStop(1, c.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle diagonal atmospheric sunbeams
    ctx.save();
    const beamGrad = ctx.createLinearGradient(width * 0.15, 0, width * 0.65, height);
    beamGrad.addColorStop(0, 'rgba(225, 245, 234, 0.08)');
    beamGrad.addColorStop(1, 'rgba(225, 245, 234, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(width * 0.12, 0);
    ctx.lineTo(width * 0.34, 0);
    ctx.lineTo(width * 0.72, height);
    ctx.lineTo(width * 0.44, height);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawGlassStructure(ctx, width, height) {
    const c = this.config.palette.conservatory;
    const paneCount = 6;
    const paneW = width / paneCount;
    const archTop = height * 0.12;

    ctx.save();
    // Translucent glass panes
    ctx.fillStyle = c.glassTint;
    ctx.fillRect(0, archTop, width, height - archTop);

    // Arched roof trusses & vertical iron mullions
    ctx.strokeStyle = c.ironFrame;
    ctx.lineWidth = 3;
    for (let i = 0; i <= paneCount; i += 1) {
      const x = Math.round(i * paneW) + 0.5;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();

      if (i < paneCount) {
        ctx.beginPath();
        ctx.arc(x + paneW * 0.5, archTop, paneW * 0.5, Math.PI, 0);
        ctx.stroke();
      }
    }

    // Horizontal ironwork purlins
    ctx.lineWidth = 2;
    for (const ratio of [0.12, 0.42, 0.78]) {
      const y = Math.round(height * ratio) + 0.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Subtle glass reflections
    ctx.fillStyle = c.glassHighlight;
    for (let i = 0; i < paneCount; i += 2) {
      const x0 = i * paneW + paneW * 0.18;
      ctx.beginPath();
      ctx.moveTo(x0, archTop + 8);
      ctx.lineTo(x0 + 18, archTop + 8);
      ctx.lineTo(x0 - 24, height * 0.76);
      ctx.lineTo(x0 - 42, height * 0.76);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _drawVerticalShaftsAndRails(ctx, width, height) {
    const c = this.config.palette.conservatory;
    const count = this.config.environment.shaftCount;
    const marginX = width * 0.14;
    const span = width - marginX * 2;
    const step = count > 1 ? span / (count - 1) : 0;
    const topY = height * 0.14;
    const bottomY = height * 0.78;

    ctx.save();
    for (let i = 0; i < count; i += 1) {
      const cx = Math.round(marginX + i * step);

      // Translucent vertical shaft column
      ctx.fillStyle = c.shaftWall;
      ctx.fillRect(cx - 18, topY, 36, bottomY - topY);

      // Brass measurement rail
      ctx.strokeStyle = c.railBrass;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + 0.5, topY);
      ctx.lineTo(cx + 0.5, bottomY);
      ctx.stroke();

      // Graduated hypsometer tick marks
      ctx.strokeStyle = c.railTick;
      ctx.lineWidth = 1;
      for (let y = topY + 16; y < bottomY - 8; y += 14) {
        const isMajor = Math.round(y - topY) % 42 === 16;
        const tickLen = isMajor ? 10 : 5;
        ctx.beginPath();
        ctx.moveTo(cx - tickLen, y + 0.5);
        ctx.lineTo(cx + tickLen, y + 0.5);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  _drawBotanicalDecorations(ctx, width, height) {
    const c = this.config.palette.conservatory;
    const sway = Math.sin(this.time * this.config.environment.swaySpeed) * 6;
    const floorY = height * 0.78;

    ctx.save();
    // Back foliage silhouettes along conservatory floor
    ctx.fillStyle = c.foliageBack;
    for (let i = 0; i < 8; i += 1) {
      const x = (i + 0.5) * (width / 8);
      ctx.beginPath();
      ctx.ellipse(x, floorY + 8, 58, 28, 0, Math.PI, 0);
      ctx.fill();
    }

    // Hanging fern fronds from upper ironwork
    ctx.strokeStyle = c.foliageMid;
    ctx.lineWidth = 2.5;
    for (const ratio of [0.1, 0.32, 0.68, 0.9]) {
      const anchorX = width * ratio;
      const anchorY = height * 0.12;
      ctx.beginPath();
      ctx.moveTo(anchorX, anchorY);
      ctx.quadraticCurveTo(anchorX + sway * 0.6, anchorY + 46, anchorX + sway, anchorY + 88);
      ctx.stroke();
    }

    // Foreground planter accents
    ctx.fillStyle = c.foliageFront;
    for (const ratio of [0.06, 0.94]) {
      const px = width * ratio;
      ctx.beginPath();
      ctx.ellipse(px + sway * 0.25, floorY + 4, 28, 18, 0, Math.PI, 0);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawDustMotes(ctx, width, height) {
    const c = this.config.palette.conservatory;
    ctx.save();
    ctx.fillStyle = c.dustMote;
    for (const mote of this._dustMotes) {
      const y = ((mote.y - this.time * mote.speedY) % 1 + 1) % 1;
      const x = mote.x + Math.sin(this.time * 0.7 + mote.phase) * 0.008;
      ctx.beginPath();
      ctx.arc(x * width, y * height, mote.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
