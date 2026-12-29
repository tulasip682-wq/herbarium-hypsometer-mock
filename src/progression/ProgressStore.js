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
   */
  markCompleted(levelNumber) {
    if (levelNumber < 1 || levelNumber > this.totalLevels) return;
    this.completedLevels.add(levelNumber);
    if (levelNumber >= this.unlockedLevel && levelNumber < this.totalLevels) {
      this.unlockedLevel = levelNumber + 1;
    }
    this.save();
  }
}
