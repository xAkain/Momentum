import { describe, expect, it } from 'vitest';
import { XP_CONFIG, levelFromXP, levelProgress, xpForLevel, xpToNextLevel } from '../xp';

describe('level thresholds', () => {
  it('starts at level 1 with 0 XP', () => {
    expect(xpForLevel(1)).toBe(0);
    expect(levelFromXP(0)).toBe(1);
    expect(levelFromXP(-50)).toBe(1);
  });

  it('is monotonic', () => {
    for (let level = 1; level < 50; level += 1) {
      expect(xpForLevel(level + 1)).toBeGreaterThan(xpForLevel(level));
    }
  });

  it('levels up exactly at the threshold', () => {
    expect(levelFromXP(99)).toBe(1);
    expect(levelFromXP(100)).toBe(2);
    expect(levelFromXP(xpForLevel(3) - 1)).toBe(2);
    expect(levelFromXP(xpForLevel(3))).toBe(3);
    expect(levelFromXP(xpForLevel(5))).toBe(5);
  });

  it('caps at the maximum level', () => {
    expect(levelFromXP(10_000_000)).toBe(XP_CONFIG.MAX_LEVEL);
  });
});

describe('levelProgress', () => {
  it('reports progress inside the current level', () => {
    const progress = levelProgress(150);
    expect(progress.level).toBe(2);
    expect(progress.xpIntoLevel).toBe(50);
    expect(progress.xpForNextLevel).toBe(xpForLevel(3) - xpForLevel(2));
    expect(progress.xpToNextLevel).toBe(progress.xpForNextLevel - 50);
    expect(progress.percent).toBe(Math.round((50 / progress.xpForNextLevel) * 100));
  });

  it('is 0% at the start of a level and never exceeds 100%', () => {
    expect(levelProgress(100).percent).toBe(0);
    const almostNext = levelProgress(xpForLevel(3) - 1);
    expect(almostNext.percent).toBeLessThanOrEqual(100);
    expect(levelProgress(xpForLevel(3)).percent).toBe(0);
  });

  it('handles max level without dividing by zero', () => {
    const progress = levelProgress(Number.MAX_SAFE_INTEGER);
    expect(progress.level).toBe(XP_CONFIG.MAX_LEVEL);
    expect(progress.percent).toBe(100);
    expect(progress.xpToNextLevel).toBe(0);
  });

  it('handles negative and NaN input safely', () => {
    expect(levelProgress(-10).level).toBe(1);
    expect(levelProgress(Number.NaN).percent).toBe(0);
    expect(xpToNextLevel(0)).toBe(100);
  });
});
