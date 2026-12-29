/**
 * Persists unlocked levels and completion tracking in localStorage.
 */
export class ProgressStore {
  /**
   * @param {string} storageKey
   * @param {number} [totalLevels=4]
   * @param {Storage | null} [storage=null]
   */
  constructor(storageKey, totalLevels = 4, storage = null) {
    this.storageKey = storageKey;
    this.totalLevels = totalLevels;
    this.storage =
      storage ?? (typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null);

    this.unlockedLevel = 1;
    /** @type {Set<number>} */
    this.completedLevels = new Set();
    /** @type {Record<number, number>} */
    this.bestScores = {};
    /** @type {Set<string>} */
    this.achievements = new Set();

    this.load();
  }

  load() {
    if (!this.storage) return;
    try {
      const raw = this.storage.getItem(this.storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (typeof parsed.unlockedLevel === 'number') {
        this.unlockedLevel = Math.max(1, Math.min(this.totalLevels, parsed.unlockedLevel));
      }
      if (Array.isArray(parsed.completedLevels)) {
        this.completedLevels = new Set(
          parsed.completedLevels.filter(
            (n) => typeof n === 'number' && n >= 1 && n <= this.totalLevels
          )
        );
      }
      if (parsed.bestScores && typeof parsed.bestScores === 'object') {
        this.bestScores = { ...parsed.bestScores };
      }
      if (Array.isArray(parsed.achievements)) {
        this.achievements = new Set(
          parsed.achievements.filter((a) => typeof a === 'string')
        );
      }
    } catch {
      // Ignore malformed storage data and keep defaults
    }
  }

  save() {
    if (!this.storage) return;
    try {
      this.storage.setItem(
        this.storageKey,
        JSON.stringify({
          unlockedLevel: this.unlockedLevel,
          completedLevels: [...this.completedLevels].sort((a, b) => a - b),
          bestScores: this.bestScores,
          achievements: [...this.achievements].sort(),
        })
      );
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  /**
   * @param {number} levelNumber
   * @returns {boolean}
   */
  isUnlocked(levelNumber) {
    return levelNumber >= 1 && levelNumber <= this.unlockedLevel;
  }

  /**
   * @param {number} levelNumber
   * @returns {boolean}
   */
  isCompleted(levelNumber) {
    return this.completedLevels.has(levelNumber);
  }

  /**
   * @param {number} levelNumber
   * @param {number} [score=0]
   * @param {string[]} [achievements=[]]
   */
  markCompleted(levelNumber, score = 0, achievements = []) {
    if (levelNumber < 1 || levelNumber > this.totalLevels) return;
    this.completedLevels.add(levelNumber);
    if (score > (this.bestScores[levelNumber] ?? 0)) {
      this.bestScores[levelNumber] = score;
    }
    for (const ach of achievements) {
      this.achievements.add(ach);
    }
    if (levelNumber >= this.unlockedLevel && levelNumber < this.totalLevels) {
      this.unlockedLevel = levelNumber + 1;
    }
    this.save();
  }
}
