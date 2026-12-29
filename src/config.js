/**
 * Centralized configuration for G0540; HERBARIUM HYPsometer.
 */
export const CONFIG = Object.freeze({
  title: 'G0540; HERBARIUM HYPsometer',
  phase: 'Phase 1',
  canvas: {
    width: 960,
    height: 540,
  },
  loop: {
    targetFps: 60,
    maxDeltaSeconds: 0.05,
  },
  palette: {
    background: '#131d17',
    gridLine: 'rgba(158, 176, 162, 0.08)',
    horizonLine: 'rgba(127, 176, 105, 0.35)',
    textPrimary: '#e7e2d3',
    textMuted: '#9eb0a2',
    accent: '#7fb069',
  },
  debug: {
    showHud: true,
    showGrid: true,
    gridSize: 48,
  },
});
