/**
 * Represents a pressed-flora botanical node attached to a conservatory rail.
 */
export class BotanicalNode {
  /**
   * @param {Object} options
   * @param {string} options.id - Unique node identifier
   * @param {number} options.shaftIndex - Index of the vertical shaft (0-based)
   * @param {number} options.x - Logical X coordinate
   * @param {number} options.y - Logical Y coordinate
   * @param {number} [options.radius=18]
   * @param {number} [options.charge=0] - Normalized charge in [0, 1]
   * @param {'inactive'|'active'|'selected'} [options.state='inactive']
   * @param {string} [options.label='']
   * @param {import('../config.js').CONFIG} options.config
   */
  constructor({
    id,
    shaftIndex,
    x,
    y,
    radius = 18,
    charge = 0,
    state = 'inactive',
    label = '',
    config,
  }) {
    this.id = id;
    this.shaftIndex = shaftIndex;
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.charge = Math.max(0, Math.min(1, charge));
    this.state = state;
    this.label = label || id;
    this.config = config;
    this._pulseTime = 0;
  }

  /**
   * @param {number} value - Normalized charge in [0, 1]
   */
  setCharge(value) {
    this.charge = Math.max(0, Math.min(1, value));
  }

  /**
   * @param {'inactive'|'active'|'selected'} nextState
   */
  setState(nextState) {
    this.state = nextState;
  }

  /**
   * @param {number} dt
   */
  update(dt) {
    this._pulseTime += dt;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    const colors = this.config.palette.nodes;
    const isSelected = this.state === 'selected';
    const isActive = this.state === 'active';

    const fill = isSelected
      ? colors.selectedFill
      : isActive
        ? colors.activeFill
        : colors.inactiveFill;
    const stroke = isSelected
      ? colors.selectedStroke
      : isActive
        ? colors.activeStroke
        : colors.inactiveStroke;

    ctx.save();

    // Brass rail attachment clamp
    ctx.fillStyle = colors.railClamp;
    ctx.fillRect(this.x - 6, this.y - this.radius - 6, 12, 6);

    // Outer pulse ring for active or selected nodes
    if (isSelected || isActive) {
      const pulse = 3 + Math.sin(this._pulseTime * (isSelected ? 5 : 2.8)) * 2;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = isSelected ? 2 : 1.25;
      ctx.globalAlpha = isSelected ? 0.85 : 0.45;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Main node disc
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = isSelected ? 2.5 : 1.75;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pressed-flora leaf motif inside node
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y + this.radius * 0.45);
    ctx.lineTo(this.x, this.y - this.radius * 0.45);
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - 6, this.y - 5);
    ctx.moveTo(this.x, this.y + 3);
    ctx.lineTo(this.x + 6, this.y - 2);
    ctx.stroke();

    // Measurement indicator bar below node
    const barW = 32;
    const barH = 4;
    const barX = this.x - barW / 2;
    const barY = this.y + this.radius + 6;
    ctx.fillStyle = colors.indicatorBg;
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = isSelected ? colors.selectedStroke : colors.indicatorBar;
    ctx.fillRect(barX, barY, barW * this.charge, barH);

    // Node identifier label
    ctx.font = '10px Consolas, "Courier New", monospace';
    ctx.fillStyle = this.config.palette.textMuted;
    ctx.textAlign = 'center';
    ctx.fillText(this.label, this.x, barY + 14);

    ctx.restore();
  }
}
