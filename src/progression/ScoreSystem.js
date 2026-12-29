/**
 * Calculates level completion scores, performance ratings,
 * measurement bonuses, and optional achievements.
 */
export class ScoreSystem {
  /**
   * @param {import('../config.js').CONFIG} config
   */
  constructor(config) {
    this.config = config;
  }

  /**
   * @param {Object} params
   * @param {number} params.levelNumber
   * @param {number} params.alignments
   * @param {number} params.elapsedSeconds
   * @param {number} params.boilCycles
   * @param {number} params.contaminationExposure
   * @returns {{ score: number, rating: 'S'|'A'|'B'|'C', achievements: string[] }}
   */
  evaluate({
    levelNumber,
    alignments,
    elapsedSeconds,
    boilCycles,
    contaminationExposure,
  }) {
    const s = this.config.scoring;
    const base = s.baseLevelScore * levelNumber;
    const measurementBonus = alignments * s.alignmentBonus;
    const cleanBonus = contaminationExposure === 0 ? s.cleanRunBonus : 0;
    const penalty =
      boilCycles * s.boilCyclePenalty +
      Math.floor(elapsedSeconds * s.timePenaltyPerSecond);

    const score = Math.max(100, base + measurementBonus + cleanBonus - penalty);

    const maxReference = base + measurementBonus + s.cleanRunBonus;
    const ratio = score / Math.max(1, maxReference);
    const rating =
      ratio >= 0.9 ? 'S' : ratio >= 0.75 ? 'A' : ratio >= 0.55 ? 'B' : 'C';

    const achievements = [];
    if (contaminationExposure === 0) {
      achievements.push('PURE_BOTANIST');
    }
    if (boilCycles <= 1) {
      achievements.push('EFFICIENT_BOIL');
    }
    if (levelNumber === 4) {
      achievements.push('GRAND_CURATOR');
    }

    return { score, rating, achievements };
  }
}
