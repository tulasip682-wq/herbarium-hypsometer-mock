/**
 * Handles keyboard and mouse input for selecting and positioning hypsometer nodes.
 */
export class InputController {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {import('../entities/HypsometerNetwork.js').HypsometerNetwork} network
   * @param {import('../config.js').CONFIG} config
   */
  constructor(canvas, network, config) {
    this.canvas = canvas;
    this.network = network;
    this.config = config;

    this._keysDown = new Set();
    this._draggingNodeId = null;
    this._dragOffsetY = 0;

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onMouseDown = this._onMouseDown.bind(this);
    this._onMouseMove = this._onMouseMove.bind(this);
    this._onMouseUp = this._onMouseUp.bind(this);

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    this.canvas.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mousemove', this._onMouseMove);
    window.addEventListener('mouseup', this._onMouseUp);
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.canvas.removeEventListener('mousedown', this._onMouseDown);
    window.removeEventListener('mousemove', this._onMouseMove);
    window.removeEventListener('mouseup', this._onMouseUp);
  }

  /**
   * Convert client mouse coordinates to logical canvas coordinates.
   * @param {MouseEvent} event
   * @returns {{ x: number, y: number }}
   */
  _toLogicalCoords(event) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      return { x: 0, y: 0 };
    }
    const scaleX = this.config.canvas.width / rect.width;
    const scaleY = this.config.canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  _onKeyDown(event) {
    const key = event.key;
    if (
      key === 'ArrowUp' ||
      key === 'ArrowDown' ||
      key === 'ArrowLeft' ||
      key === 'ArrowRight' ||
      key === 'Tab'
    ) {
      event.preventDefault();
    }

    if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
      if (!this._keysDown.has(key)) {
        this.network.selectAdjacentNode(-1);
      }
    } else if (key === 'ArrowRight' || key === 'd' || key === 'D' || key === 'Tab') {
      if (!this._keysDown.has(key)) {
        this.network.selectAdjacentNode(1);
      }
    } else if (key === 'Escape') {
      this._draggingNodeId = null;
      this.canvas.style.cursor = 'default';
    }

    this._keysDown.add(key);
  }

  _onKeyUp(event) {
    this._keysDown.delete(event.key);
  }

  _onMouseDown(event) {
    if (event.button !== 0) return;
    const { x, y } = this._toLogicalCoords(event);
    const hit = this.network.findNodeAt(x, y);
    if (!hit) return;

    this.network.selectNode(hit.id);
    this._draggingNodeId = hit.id;
    this._dragOffsetY = hit.targetY - y;
    this.canvas.style.cursor = 'grabbing';
  }

  _onMouseMove(event) {
    const { x, y } = this._toLogicalCoords(event);

    if (this._draggingNodeId) {
      const node = this.network.getNodeById(this._draggingNodeId);
      if (node) {
        node.setTargetY(y + this._dragOffsetY);
      }
      return;
    }

    const hovered = this.network.findNodeAt(x, y);
    this.canvas.style.cursor = hovered ? 'grab' : 'default';
  }

  _onMouseUp() {
    if (!this._draggingNodeId) return;
    this._draggingNodeId = null;
    this.canvas.style.cursor = 'default';
  }

  /**
   * Apply continuous keyboard movement each frame.
   * @param {number} dt
   */
  update(dt) {
    const moveUp =
      this._keysDown.has('ArrowUp') ||
      this._keysDown.has('w') ||
      this._keysDown.has('W');
    const moveDown =
      this._keysDown.has('ArrowDown') ||
      this._keysDown.has('s') ||
      this._keysDown.has('S');

    if (moveUp === moveDown) return;

    const direction = moveUp ? -1 : 1;
    const deltaY = direction * this.config.controls.keyboardSpeed * dt;
    this.network.moveSelectedBy(deltaY);
  }
}
