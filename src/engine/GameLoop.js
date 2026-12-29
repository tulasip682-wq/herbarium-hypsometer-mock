/**
 * Fixed-cap delta-time rendering loop driven by requestAnimationFrame.
 */
export class GameLoop {
  /**
   * @param {Object} options
   * @param {(dt: number) => void} options.onUpdate
   * @param {(stats: { fps: number, elapsed: number }) => void} options.onRender
   * @param {number} [options.maxDeltaSeconds=0.05]
   */
  constructor({ onUpdate, onRender, maxDeltaSeconds = 0.05 }) {
    this.onUpdate = onUpdate;
    this.onRender = onRender;
    this.maxDeltaSeconds = maxDeltaSeconds;

    this._rafId = null;
    this._running = false;
    this._lastTimestamp = 0;
    this._elapsed = 0;

    this._fpsFrames = 0;
    this._fpsAccumulator = 0;
    this.fps = 0;

    this._tick = this._tick.bind(this);
  }

  start() {
    if (this._running) return;
    this._running = true;
    this._lastTimestamp = performance.now();
    this._rafId = requestAnimationFrame(this._tick);
  }

  stop() {
    if (!this._running) return;
    this._running = false;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  _tick(timestamp) {
    if (!this._running) return;

    const rawDelta = (timestamp - this._lastTimestamp) / 1000;
    this._lastTimestamp = timestamp;
    const dt = Math.min(Math.max(rawDelta, 0), this.maxDeltaSeconds);
    this._elapsed += dt;

    this._fpsFrames += 1;
    this._fpsAccumulator += rawDelta;
    if (this._fpsAccumulator >= 0.5) {
      this.fps = Math.round(this._fpsFrames / this._fpsAccumulator);
      this._fpsFrames = 0;
      this._fpsAccumulator = 0;
    }

    this.onUpdate(dt);
    this.onRender({ fps: this.fps, elapsed: this._elapsed });

    this._rafId = requestAnimationFrame(this._tick);
  }
}
