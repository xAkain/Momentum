import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS, achievementStates, computeAchievementStats } from '../achievements';
import { completionsFor, makeCompletion, makeHabit } from './fixtures';

const today = '2024-01-10';

describe('computeAchievementStats', () => {
  it('derives stats from benches of real completions', () => {
    const categorized = makeHabit({ id: 'cat', category_id: 'category-1' });
    const avoidance = makeHabit({ id: 'iron', habit_type: 'avoidance' });
    const completions = [
      ...completionsFor('cat', ['2024-01-01', '2024-01-02', '2024-01-03']),
      ...completionsFor('iron', ['2024-01-01']),
    ];

    const stats = computeAchievementStats([categorized, avoidance], completions, today);
    expect(stats.totalCompletions).toBe(4);
    expect(stats.categorizedCompletions).toBe(3);
    expect(stats.avoidanceCompletions).toBe(1);
    expect(stats.bestStreak).toBe(3);
  });

  it('detects comebacks after a 3+ day break', () => {
    const habit = makeHabit({ id: 'h' });
    const completions = completionsFor('h', ['2024-01-01', '2024-01-05']); // 4-day gap
    const stats = computeAchievementStats([habit], completions, today);
    expect(stats.comebackCount).toBe(1);

    const shortGap = computeAchievementStats([habit], completionsFor('h', ['2024-01-01', '2024-01-03']), today);
    expect(shortGap.comebackCount).toBe(0);
  });

  it('counts consecutive perfect days', () => {
    const a = makeHabit({ id: 'a' });
    const b = makeHabit({ id: 'b' });
    const completions = [
      ...completionsFor('a', ['2024-01-08', '2024-01-09']),
      ...completionsFor('b', ['2024-01-08', '2024-01-09']),
      makeCompletion('a', '2024-01-10'),
    ];
    const stats = computeAchievementStats([a, b], completions, today);
    expect(stats.bestPerfectDayRun).toBe(2);
  });

  it('returns zeroed stats for an empty account', () => {
    const stats = computeAchievementStats([], [], today);
    expect(stats).toMatchObject({
      totalCompletions: 0,
      bestStreak: 0,
      bestPerfectDayRun: 0,
      categorizedCompletions: 0,
      avoidanceCompletions: 0,
      comebackCount: 0,
    });
  });
});

describe('achievementStates', () => {
  const stats = {
    totalCompletions: 12,
    bestStreak: 9,
    bestPerfectDayRun: 2,
    categorizedCompletions: 40,
    avoidanceCompletions: 3,
    comebackCount: 1,
  };

  it('marks unlocked achievements with their earned date', () => {
    const states = achievementStates(new Map([['first_step', '2024-01-02T10:00:00Z']]), stats);
    const firstStep = states.find((state) => state.definition.key === 'first_step');
    expect(firstStep?.unlocked).toBe(true);
    expect(firstStep?.earnedAt).toBe('2024-01-02T10:00:00Z');

    const century = states.find((state) => state.definition.key === 'century');
    expect(century?.unlocked).toBe(false);
  });

  it('reports capped progress toward locked achievements', () => {
    const states = achievementStates(new Map(), stats);
    const sevenDay = states.find((state) => state.definition.key === 'seven_day_warrior');
    expect(sevenDay?.progress).toEqual({ current: 7, target: 7, label: 'day streak' });

    const thirtyDay = states.find((state) => state.definition.key === 'thirty_day_warrior');
    expect(thirtyDay?.progress?.current).toBe(9);

    const century = states.find((state) => state.definition.key === 'century');
    expect(century?.progress?.current).toBe(9);
    expect(century?.progress?.target).toBe(100);
  });

  it('exposes every catalogue entry exactly once', () => {
    const states = achievementStates(new Map(), stats);
    expect(states).toHaveLength(ACHIEVEMENTS.length);
    expect(new Set(states.map((state) => state.definition.key)).size).toBe(ACHIEVEMENTS.length);
  });
});
