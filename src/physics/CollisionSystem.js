/**
 * Enforces rail boundaries, prevents node overlaps, detects conflicting
 * charges and contamination zone interactions, and provides safe recovery.
 */
export class CollisionSystem {
  /**
   * @param {import('../config.js').CONFIG} config
   */
  constructor(config) {
    this.config = config;
    this.feedbackTimer = 0;
    this.lastFeedback = '';
    this.hasConflict = false;
    this.contaminatedNodeIds = new Set();
  }

  /**
   * Resolve all collisions and interactions for the current frame.
   * @param {number} dt
   * @param {import('../entities/HypsometerNetwork.js').HypsometerNetwork} network
   * @param {import('../hazards/SporeHazardSystem.js').SporeHazardSystem | null} [hazardSystem=null]
   */
  update(dt, network, hazardSystem = null) {
    if (this.feedbackTimer > 0) {
      this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
      if (this.feedbackTimer === 0) {
        this.hasConflict = false;
        this.lastFeedback = '';
      }
    }

    const { height } = this.config.canvas;
    const minY = height * this.config.controls.railMinYRatio;
    const maxY = height * this.config.controls.railMaxYRatio;
    const minSep = this.config.collision.minNodeSeparationPx;
    const eps = this.config.hypsometer.chargeEpsilon;

    // 1. Enforce rail boundary clamping on all nodes
    for (const node of network.nodes) {
      node.y = Math.max(minY, Math.min(maxY, node.y));
      node.targetY = Math.max(minY, Math.min(maxY, node.targetY));
    }

    // 2. Group nodes by shaft to prevent overlaps and detect charge conflicts
    const byShaft = new Map();
    for (const node of network.nodes) {
      if (!byShaft.has(node.shaftIndex)) {
        byShaft.set(node.shaftIndex, []);
      }
      byShaft.get(node.shaftIndex).push(node);
    }

    for (const [, shaftNodes] of byShaft) {
      if (shaftNodes.length < 2) continue;
      shaftNodes.sort((a, b) => a.y - b.y);

      for (let i = 0; i < shaftNodes.length - 1; i += 1) {
        const upper = shaftNodes[i];
        const lower = shaftNodes[i + 1];

        // Conflicting / identical charge check
        if (Math.abs(upper.charge - lower.charge) <= eps) {
          this._triggerFeedback(
            `CHARGE CONFLICT on Rail ${upper.shaftIndex + 1}`,
            true
          );
        }

        // Overlap resolution with safe recovery
        const dist = lower.y - upper.y;
        if (dist < minSep) {
          const overlap = (minSep - dist) / 2 + this.config.collision.recoveryBouncePx * 0.25;
          upper.y = Math.max(minY, upper.y - overlap);
          lower.y = Math.min(maxY, lower.y + overlap);
          if (lower.y - upper.y < minSep) {
            lower.y = Math.min(maxY, upper.y + minSep);
            if (lower.y - upper.y < minSep) {
              upper.y = Math.max(minY, lower.y - minSep);
            }
          }
          upper.targetY = upper.y;
          lower.targetY = lower.y;
          this._triggerFeedback(
            `RAIL OVERLAP RESOLVED (${upper.label}/${lower.label})`,
            false
          );
        }
      }
    }

    // 3. Contamination zone interaction
    this.contaminatedNodeIds.clear();
    if (hazardSystem) {
      for (const node of network.nodes) {
        if (hazardSystem.isShaftContaminated(node.shaftIndex)) {
          this.contaminatedNodeIds.add(node.id);
        }
      }
    }
  }

  _triggerFeedback(message, isConflict) {
    this.lastFeedback = message;
    this.hasConflict = isConflict;
    this.feedbackTimer = this.config.collision.feedbackDuration;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width
   * @param {number} height
   */
  render(ctx, width, height) {
    if (this.feedbackTimer <= 0 || !this.lastFeedback) return;

    ctx.save();
    const bannerW = 340;
    const bannerH = 26;
    const x = Math.round((width - bannerW) / 2);
    const y = height - 42;

    ctx.fillStyle = 'rgba(13, 24, 20, 0.9)';
    ctx.fillRect(x, y, bannerW, bannerH);
    ctx.strokeStyle = this.hasConflict
      ? this.config.hypsometer.conflictColor
      : this.config.boil.boilActiveColor;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 0.5, y + 0.5, bannerW, bannerH);

    ctx.font = '11px Consolas, "Courier New", monospace';
    ctx.fillStyle = this.hasConflict
      ? this.config.hypsometer.conflictColor
      : this.config.palette.textPrimary;
    ctx.textAlign = 'center';
    ctx.fillText(this.lastFeedback, width / 2, y + 17);
    ctx.restore();
  }
}
