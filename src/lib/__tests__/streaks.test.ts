import { describe, expect, it } from 'vitest';
import {
  calculateDailyConsistency,
  calculateStreak,
  habitConsistency,
  perfectDayRun,
} from '../streaks';
import { buildCompletionIndex } from '../completions';
import { completionsFor, makeHabit } from './fixtures';

const today = '2024-01-10';

describe('calculateStreak — daily habits', () => {
  it('counts consecutive scheduled days ending today', () => {
    const habit = makeHabit();
    const completed = new Set(['2024-01-08', '2024-01-09', '2024-01-10']);
    const result = calculateStreak(habit, completed, { today });
    expect(result.currentStreak).toBe(3);
    expect(result.longestStreak).toBe(3);
    expect(result.unit).toBe('day');
    expect(result.completedToday).toBe(true);
    expect(result.lastCompletedOn).toBe('2024-01-10');
  });

  it('does not break the streak just because today is unfinished', () => {
    const habit = makeHabit();
    const result = calculateStreak(habit, new Set(['2024-01-08', '2024-01-09']), { today });
    expect(result.currentStreak).toBe(2);
    expect(result.scheduledToday).toBe(true);
    expect(result.completedToday).toBe(false);
  });

  it('breaks on a missed scheduled day but remembers the longest run', () => {
    const habit = makeHabit();
    const completed = new Set(['2024-01-01', '2024-01-02', '2024-01-03', '2024-01-08', '2024-01-09']);
    const result = calculateStreak(habit, completed, { today });
    expect(result.currentStreak).toBe(2);
    expect(result.longestStreak).toBe(3);
  });

  it('returns zeroes when there is no history', () => {
    const habit = makeHabit();
    const result = calculateStreak(habit, new Set(), { today });
    expect(result.currentStreak).toBe(0);
    expect(result.longestStreak).toBe(0);
    expect(result.totalCompletions).toBe(0);
    expect(result.freezeUsesRemaining).toBe(3);
  });

  it('ends the streak at a gap', () => {
    const habit = makeHabit();
    const result = calculateStreak(habit, new Set(['2024-01-01', '2024-01-10']), { today });
    expect(result.currentStreak).toBe(1);
    expect(result.longestStreak).toBe(1);
  });
});

describe('calculateStreak — schedules', () => {
  it('ignores completions on unscheduled days', () => {
    const habit = makeHabit({ schedule_type: 'weekdays' });
    // Mon 1 Jan – Fri 5 Jan plus an unscheduled Saturday completion.
    const completed = new Set(['2024-01-01', '2024-01-02', '2024-01-03', '2024-01-04', '2024-01-05', '2024-01-06']);
    const result = calculateStreak(habit, completed, { today: '2024-01-07' });
    expect(result.currentStreak).toBe(5);
    expect(result.longestStreak).toBe(5);
  });

  it('skips rest days without breaking', () => {
    const habit = makeHabit({ rest_days: [0] }); // Sundays off
    const completed = new Set(['2024-01-01', '2024-01-02', '2024-01-03', '2024-01-04', '2024-01-05', '2024-01-06']);
    const result = calculateStreak(habit, completed, { today: '2024-01-07' });
    expect(result.currentStreak).toBe(6);
    expect(result.scheduledToday).toBe(false);
  });

  it('counts frozen days as completed and deducts them from the allowance', () => {
    const habit = makeHabit();
    const completed = new Set(['2024-01-01', '2024-01-02', '2024-01-03', '2024-01-05']);
    const result = calculateStreak(habit, completed, { today: '2024-01-05', freezesUsed: ['2024-01-04'] });
    expect(result.currentStreak).toBe(5);
    expect(result.freezeUsesRemaining).toBe(2);
    expect(result.freezeUsedToday).toBe(false);
  });

  it('never reports negative freezes', () => {
    const habit = makeHabit({ freeze_uses_remaining: 1 });
    const result = calculateStreak(habit, new Set(['2024-01-01']), {
      today,
      freezesUsed: ['2024-01-02', '2024-01-03'],
    });
    expect(result.freezeUsesRemaining).toBe(0);
  });
});

describe('calculateStreak — weekly quotas', () => {
  const habit = makeHabit({ schedule_type: 'weekly', times_per_week: 3 });

  it('measures streaks in weeks and tolerates an unfinished current week', () => {
    const completed = new Set([
      '2023-12-25',
      '2023-12-26',
      '2023-12-27', // week met
      '2024-01-01',
      '2024-01-02',
      '2024-01-03', // week met
      '2024-01-08',
      '2024-01-09', // current week: 2 of 3, not met yet
    ]);
    const result = calculateStreak(habit, completed, { today });
    expect(result.unit).toBe('week');
    expect(result.currentStreak).toBe(2);
    expect(result.longestStreak).toBe(2);
  });

  it('breaks when a completed week falls short', () => {
    const completed = new Set([
      '2023-12-25',
      '2023-12-26',
      '2023-12-27',
      '2024-01-01',
      '2024-01-02', // only 2 of 3
      '2024-01-08',
      '2024-01-09',
      '2024-01-10',
    ]);
    const result = calculateStreak(habit, completed, { today });
    expect(result.currentStreak).toBe(1);
    expect(result.longestStreak).toBe(1);
  });
});

describe('calculateDailyConsistency', () => {
  const daily = makeHabit({ id: 'a', base_xp: 10 });
  const weekday = makeHabit({ id: 'b', habit_type: 'numeric', base_xp: 20, schedule_type: 'weekdays' });
  const weekly = makeHabit({ id: 'c', schedule_type: 'weekly', times_per_week: 2 });

  it('counts only scheduled habits and sums real base XP', () => {
    const consistency = calculateDailyConsistency([daily, weekday, weekly], new Set(['a']), '2024-01-05');
    expect(consistency.scheduledCount).toBe(2); // weekly excluded
    expect(consistency.completedCount).toBe(1);
    expect(consistency.consistencyPercent).toBe(50);
    expect(consistency.completedHabitIds).toEqual(['a']);
    expect(consistency.missedHabitIds).toEqual(['b']);
    expect(consistency.xpEarned).toBe(10);
    expect(consistency.isPerfect).toBe(false);
  });

  it('flags perfect days and rest days', () => {
    const perfect = calculateDailyConsistency([daily], new Set(['a']), '2024-01-05');
    expect(perfect.isPerfect).toBe(true);
    expect(perfect.consistencyPercent).toBe(100);

    const restHabit = makeHabit({ rest_days: [5] });
    const rest = calculateDailyConsistency([restHabit], new Set(), '2024-01-05');
    expect(rest.scheduledCount).toBe(0);
    expect(rest.restDay).toBe(true);
    expect(rest.consistencyPercent).toBe(0);
  });

  it('excludes the weekly quota habit from the daily denominator on weekends', () => {
    const consistency = calculateDailyConsistency([daily, weekday, weekly], new Set(), '2024-01-06');
    expect(consistency.scheduledCount).toBe(1);
  });
});

describe('habitConsistency', () => {
  it('computes daily rates from scheduled days', () => {
    const habit = makeHabit();
    const completed = new Set(['2024-01-01', '2024-01-02', '2024-01-03', '2024-01-04', '2024-01-05']);
    const result = habitConsistency(habit, completed, '2024-01-01', '2024-01-07');
    expect(result.scheduled).toBe(7);
    expect(result.completed).toBe(5);
    expect(result.rate).toBe(71);
  });

  it('uses weekdays only for weekday habits', () => {
    const habit = makeHabit({ schedule_type: 'weekdays' });
    const result = habitConsistency(habit, new Set(), '2024-01-01', '2024-01-07');
    expect(result.scheduled).toBe(5);
    expect(result.rate).toBe(0);
  });

  it('measures weekly quotas by weeks met', () => {
    const habit = makeHabit({ schedule_type: 'weekly', times_per_week: 3 });
    const completed = new Set([
      '2023-12-31',
      '2024-01-01',
      '2024-01-02', // week 1 met
      '2024-01-07',
      '2024-01-08', // week 2 only 2 of 3
    ]);
    const result = habitConsistency(habit, completed, '2024-01-01', '2024-01-13');
    expect(result.scheduled).toBe(6); // 2 weeks × 3
    expect(result.completed).toBe(3); // only week 1 met
    expect(result.rate).toBe(50);
  });
});

describe('perfectDayRun', () => {
  it('counts consecutive perfect days and tolerates an open today', () => {
    const a = makeHabit({ id: 'a' });
    const b = makeHabit({ id: 'b' });
    const completions = [
      ...completionsFor('a', ['2024-01-07', '2024-01-08', '2024-01-09']),
      ...completionsFor('b', ['2024-01-07', '2024-01-08', '2024-01-09']),
    ];
    const index = buildCompletionIndex(completions);
    // Today (Jan 10) is not complete yet, so the run is the three prior days.
    expect(perfectDayRun([a, b], index, '2024-01-10')).toBe(3);
    expect(perfectDayRun([a, b], index, '2024-01-09')).toBe(3);
  });
});
