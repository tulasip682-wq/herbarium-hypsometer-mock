/**
 * HTML5 Canvas 2D renderer for the core engine.
 */
export class Renderer {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {import('../config.js').CONFIG} config
   */
  constructor(canvas, config) {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('2D canvas context is unavailable.');
    }

    this.canvas = canvas;
    this.ctx = ctx;
    this.config = config;
    this.logicalWidth = config.canvas.width;
    this.logicalHeight = config.canvas.height;

    this.resize(this.logicalWidth, this.logicalHeight);
  }

  resize(width, height) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.logicalWidth = width;
    this.logicalHeight = height;
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  clear() {
    this.ctx.fillStyle = this.config.palette.background;
    this.ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);
  }

  drawGrid() {
    if (!this.config.debug.showGrid) return;

    const width = this.logicalWidth;
    const height = this.logicalHeight;
    const step = this.config.debug.gridSize;
    const ctx = this.ctx;

    ctx.save();
    ctx.strokeStyle = this.config.palette.gridLine;
    ctx.lineWidth = 1;
    ctx.beginPath();

    for (let x = step; x < width; x += step) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
    }
    for (let y = step; y < height; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
    }
    ctx.stroke();

    // Baseline horizon guide
    const horizonY = Math.round(height * 0.78) + 0.5;
    ctx.strokeStyle = this.config.palette.horizonLine;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(width, horizonY);
    ctx.stroke();
    ctx.restore();
  }

  drawHud({ fps, elapsed }) {
    if (!this.config.debug.showHud) return;

    const ctx = this.ctx;
    ctx.save();
    ctx.font = '12px Consolas, "Courier New", monospace';
    ctx.fillStyle = this.config.palette.textMuted;
    ctx.fillText(
      `${this.config.title} | ${this.config.phase} | ${this.logicalWidth}x${this.logicalHeight}`,
      16,
      24
    );
    ctx.fillStyle = this.config.palette.accent;
    ctx.fillText(`FPS: ${fps} | t=${elapsed.toFixed(1)}s`, 16, 42);
    ctx.restore();
  }

  render(
    stats,
    environment = null,
    network = null,
    boilSystem = null,
    hazardSystem = null,
    collisionSystem = null,
    levelManager = null
  ) {
    this.clear();
    if (environment) {
      environment.render(this.ctx, this.logicalWidth, this.logicalHeight);
    }
    if (hazardSystem) {
      hazardSystem.render(this.ctx, this.logicalWidth, this.logicalHeight);
    }
    if (network) {
      network.render(this.ctx);
    }
    this.drawGrid();
    this.drawHud(stats);
    if (boilSystem) {
      boilSystem.render(this.ctx, this.logicalWidth, this.logicalHeight);
    }
    if (collisionSystem) {
      collisionSystem.render(this.ctx, this.logicalWidth, this.logicalHeight);
    }
    if (levelManager) {
      levelManager.render(this.ctx, this.logicalWidth, this.logicalHeight);
    }
  }
}
