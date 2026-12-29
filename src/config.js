/**
 * Centralized configuration for G0540; HERBARIUM HYPsometer.
 */
export const CONFIG = Object.freeze({
  title: 'G0540; HERBARIUM HYPsometer',
  phase: 'Phase 5',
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
    conservatory: {
      skyTop: '#0d1814',
      skyBottom: '#1c3127',
      glassTint: 'rgba(168, 213, 186, 0.07)',
      glassHighlight: 'rgba(225, 245, 234, 0.14)',
      ironFrame: '#23362c',
      ironHighlight: '#365243',
      shaftWall: 'rgba(14, 24, 19, 0.55)',
      railBrass: '#9c8a58',
      railTick: 'rgba(231, 226, 211, 0.45)',
      foliageBack: '#1b3326',
      foliageMid: '#264935',
      foliageFront: '#346346',
      dustMote: 'rgba(231, 226, 211, 0.35)',
    },
    nodes: {
      inactiveFill: '#24352c',
      inactiveStroke: '#5b7365',
      activeFill: '#2f5e42',
      activeStroke: '#7fb069',
      selectedFill: '#3b6b4c',
      selectedStroke: '#e7d27c',
      railClamp: '#9c8a58',
      indicatorBg: 'rgba(13, 24, 20, 0.85)',
      indicatorBar: '#7fb069',
    },
  },
  environment: {
    shaftCount: 4,
    dustCount: 28,
    swaySpeed: 0.9,
  },
  controls: {
    railMinYRatio: 0.18,
    railMaxYRatio: 0.74,
    keyboardSpeed: 220,
    smoothing: 14,
  },
  hypsometer: {
    alignmentTolerancePx: 14,
    chargeEpsilon: 0.05,
    maxElevationMeters: 120,
    connectionColor: 'rgba(158, 176, 162, 0.35)',
    alignedColor: '#7fb069',
    conflictColor: '#d96b6b',
  },
  debug: {
    showHud: true,
    showGrid: true,
    gridSize: 48,
  },
});
