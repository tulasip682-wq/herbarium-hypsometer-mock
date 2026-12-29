import { BotanicalNode } from './BotanicalNode.js';

/**
 * Manages the pressed-flora hypsometer network of botanical nodes.
 */
export class HypsometerNetwork {
  /**
   * @param {import('../config.js').CONFIG} config
   */
  constructor(config) {
    this.config = config;
    /** @type {BotanicalNode[]} */
    this.nodes = [];
    this._nextId = 1;
    this.selectedNodeId = null;

    this._seedInitialNodes();
  }

  _seedInitialNodes() {
    const { width, height } = this.config.canvas;
    const count = this.config.environment.shaftCount;
    const marginX = width * 0.14;
    const span = width - marginX * 2;
    const step = count > 1 ? span / (count - 1) : 0;

    const presets = [
      { shaftIndex: 0, yRatio: 0.56, charge: 0.85, state: 'active', label: 'N-01' },
      { shaftIndex: 1, yRatio: 0.36, charge: 1.0, state: 'selected', label: 'N-02' },
      { shaftIndex: 2, yRatio: 0.62, charge: 0.25, state: 'inactive', label: 'N-03' },
      { shaftIndex: 3, yRatio: 0.44, charge: 0.65, state: 'active', label: 'N-04' },
    ];

    for (const preset of presets) {
      if (preset.shaftIndex >= count) continue;
      const node = this.addNode({
        shaftIndex: preset.shaftIndex,
        x: Math.round(marginX + preset.shaftIndex * step),
        y: Math.round(height * preset.yRatio),
        charge: preset.charge,
        state: preset.state,
        label: preset.label,
      });
      if (preset.state === 'selected') {
        this.selectedNodeId = node.id;
      }
    }
  }

  /**
   * Validate that no identically charged node already occupies the same rail.
   * @param {number} shaftIndex
   * @param {number} charge
   * @param {string | null} [excludeNodeId=null]
   * @returns {boolean}
   */
  canOccupyRail(shaftIndex, charge, excludeNodeId = null) {
    const eps = this.config.hypsometer.chargeEpsilon;
    return !this.nodes.some(
      (n) =>
        n.id !== excludeNodeId &&
        n.shaftIndex === shaftIndex &&
        Math.abs(n.charge - charge) <= eps
    );
  }

  /**
   * Create and register a new BotanicalNode with a unique ID.
   * @param {Omit<ConstructorParameters<typeof BotanicalNode>[0], 'id' | 'config'>} options
   * @returns {BotanicalNode}
   */
  addNode(options) {
    const charge = options.charge ?? 0;
    if (!this.canOccupyRail(options.shaftIndex, charge)) {
      throw new Error(
        `Rail ${options.shaftIndex} already contains a node with identical charge (${charge}).`
      );
    }

    const id = `node-${this._nextId++}`;
    const node = new BotanicalNode({
      ...options,
      id,
      config: this.config,
    });
    this.nodes.push(node);
    return node;
  }

  /**
   * @param {string} id
   * @returns {BotanicalNode | undefined}
   */
  getNodeById(id) {
    return this.nodes.find((n) => n.id === id);
  }

  /**
   * @param {string} id
   */
  selectNode(id) {
    for (const node of this.nodes) {
      if (node.id === id) {
        node.setState('selected');
        this.selectedNodeId = id;
      } else if (node.state === 'selected') {
        node.setState(node.charge > 0.3 ? 'active' : 'inactive');
      }
    }
  }

  /**
   * @returns {BotanicalNode | undefined}
   */
  getSelectedNode() {
    return this.getNodeById(this.selectedNodeId);
  }

  /**
   * @param {number} x
   * @param {number} y
   * @returns {BotanicalNode | undefined}
   */
  findNodeAt(x, y) {
    for (let i = this.nodes.length - 1; i >= 0; i -= 1) {
      if (this.nodes[i].hitTest(x, y)) {
        return this.nodes[i];
      }
    }
    return undefined;
  }

  /**
   * Navigate between connected measurement rails (-1 = left, +1 = right).
   * @param {-1 | 1} direction
   * @returns {BotanicalNode | undefined}
   */
  selectAdjacentNode(direction) {
    if (this.nodes.length === 0) return undefined;
    const ordered = [...this.nodes].sort((a, b) => a.shaftIndex - b.shaftIndex);
    const currentIndex = ordered.findIndex((n) => n.id === this.selectedNodeId);
    const startIndex = currentIndex === -1 ? 0 : currentIndex;
    const nextIndex = (startIndex + direction + ordered.length) % ordered.length;
    const nextNode = ordered[nextIndex];
    this.selectNode(nextNode.id);
    return nextNode;
  }

  /**
   * @param {number} deltaY
   */
  moveSelectedBy(deltaY) {
    const selected = this.getSelectedNode();
    if (!selected) return;
    selected.setTargetY(selected.targetY + deltaY);
  }

  /**
   * Convert a logical Y coordinate on a rail to elevation in meters.
   * @param {number} y
   * @returns {number}
   */
  getElevationMeters(y) {
    const { height } = this.config.canvas;
    const minY = height * this.config.controls.railMinYRatio;
    const maxY = height * this.config.controls.railMaxYRatio;
    const clamped = Math.max(minY, Math.min(maxY, y));
    const normalized = (maxY - clamped) / Math.max(1, maxY - minY);
    return normalized * this.config.hypsometer.maxElevationMeters;
  }

  /**
   * Compute pairwise connectivity, alignment, and elevation steps across adjacent shafts.
   * @returns {{ connections: Array<{ from: BotanicalNode, to: BotanicalNode, aligned: boolean, deltaElevation: number }>, alignedCount: number }}
   */
  computeMeasurements() {
    const ordered = [...this.nodes].sort((a, b) => a.shaftIndex - b.shaftIndex);
    const tolerance = this.config.hypsometer.alignmentTolerancePx;
    const connections = [];
    let alignedCount = 0;

    for (let i = 0; i < ordered.length - 1; i += 1) {
      const from = ordered[i];
      const to = ordered[i + 1];
      if (to.shaftIndex === from.shaftIndex) continue;

      const aligned = Math.abs(from.y - to.y) <= tolerance;
      if (aligned) alignedCount += 1;

      const deltaElevation = Math.abs(
        this.getElevationMeters(to.y) - this.getElevationMeters(from.y)
      );
      connections.push({ from, to, aligned, deltaElevation });
    }

    return { connections, alignedCount };
  }

  /**
   * @param {number} dt
   */
  update(dt) {
    for (const node of this.nodes) {
      node.update(dt);
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    const { connections } = this.computeMeasurements();
    this._renderConnections(ctx, connections);
    for (const node of this.nodes) {
      node.render(ctx);
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {Array<{ from: BotanicalNode, to: BotanicalNode, aligned: boolean, deltaElevation: number }>} connections
   */
  _renderConnections(ctx, connections) {
    const { connectionColor, alignedColor } = this.config.hypsometer;
    ctx.save();
    ctx.font = '10px Consolas, "Courier New", monospace';
    ctx.textAlign = 'center';

    for (const conn of connections) {
      ctx.strokeStyle = conn.aligned ? alignedColor : connectionColor;
      ctx.lineWidth = conn.aligned ? 2.5 : 1.25;
      ctx.setLineDash(conn.aligned ? [] : [5, 5]);
      ctx.beginPath();
      ctx.moveTo(conn.from.x, conn.from.y);
      ctx.lineTo(conn.to.x, conn.to.y);
      ctx.stroke();

      const midX = (conn.from.x + conn.to.x) / 2;
      const midY = (conn.from.y + conn.to.y) / 2 - 6;
      ctx.setLineDash([]);
      ctx.fillStyle = conn.aligned ? alignedColor : this.config.palette.textMuted;
      ctx.fillText(
        `${conn.aligned ? 'ALIGNED ' : ''}${conn.deltaElevation.toFixed(1)}m`,
        midX,
        midY
      );
    }
    ctx.restore();
  }
}
