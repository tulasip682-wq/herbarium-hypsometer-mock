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
   * Create and register a new BotanicalNode with a unique ID.
   * @param {Omit<ConstructorParameters<typeof BotanicalNode>[0], 'id' | 'config'>} options
   * @returns {BotanicalNode}
   */
  addNode(options) {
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
    for (const node of this.nodes) {
      node.render(ctx);
    }
  }
}
