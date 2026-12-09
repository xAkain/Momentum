import { describe, expect, it } from 'vitest';
import { computeAnalytics } from '../analytics';
import { completionsFor, makeCategory, makeHabit } from './fixtures';

const today = '2024-01-07'; // Sunday

describe('computeAnalytics', () => {
  const habitA = makeHabit({ id: 'a', name: 'Read', category_id: 'category-1' });
  const habitB = makeHabit({ id: 'b', name: 'Run' });
  const completions = completionsFor('a', ['2024-01-01', '2024-01-02', '2024-01-03', '2024-01-04', '2024-01-05']);

  const data = computeAnalytics({
    habits: [habitA, habitB],
    completions,
    categories: [makeCategory({ id: 'category-1', name: 'Study' })],
    rangeDays: 7,
    today,
  });

  it('derives the range from the reference day', () => {
    expect(data.from).toBe('2024-01-01');
    expect(data.to).toBe('2024-01-07');
    expect(data.rangeDays).toBe(7);
  });

  it('computes a schedule-aware completion rate that cannot exceed 100%', () => {
    expect(data.scheduledOpportunities).toBe(14); // 2 habits × 7 days
    expect(data.totalCompletions).toBe(5);
    expect(data.completionRate).toBe(36); // 5/14
    expect(data.completionRate).toBeLessThanOrEqual(100);
  });

  it('ranks the best and weakest habits by rate', () => {
    expect(data.bestHabitName).toBe('Read');
    expect(data.weakestHabitName).toBe('Run');
    expect(data.habitPerformance[0].rate).toBe(71);
    expect(data.habitPerformance.at(-1)?.rate).toBe(0);
  });

  it('counts perfect and active days from real data', () => {
    expect(data.perfectDays).toBe(0);
    expect(data.activeDays).toBe(5);
  });

  it('breaks consistency down by weekday', () => {
    const monday = data.weekdayConsistency.find((day) => day.weekday === 1);
    expect(monday).toMatchObject({ scheduled: 2, completed: 1, percent: 50 });
    const sunday = data.weekdayConsistency.find((day) => day.weekday === 0);
    expect(sunday).toMatchObject({ scheduled: 2, completed: 0, percent: 0 });
    expect(data.bestWeekdayName).toBe('Monday');
  });

  it('builds a weekly trend covering the range', () => {
    expect(data.weeklyTrend.length).toBeGreaterThanOrEqual(2);
    expect(data.weeklyTrend[0].weekStart).toBe('2023-12-31');
    expect(data.weeklyTrend.at(-1)?.weekStart).toBe('2024-01-07');
    data.weeklyTrend.forEach((week) => {
      expect(week.percent).toBeGreaterThanOrEqual(0);
      expect(week.percent).toBeLessThanOrEqual(100);
    });
  });

  it('groups categories with real names', () => {
    expect(data.categoryPerformance).toHaveLength(2);
    const study = data.categoryPerformance.find((category) => category.categoryId === 'category-1');
    expect(study).toMatchObject({ categoryName: 'Study', habitCount: 1, rate: 71 });
    const uncategorized = data.categoryPerformance.find((category) => category.categoryId === null);
    expect(uncategorized?.rate).toBe(0);
  });

  it('reports the best month from history', () => {
    expect(data.bestMonthName).toBe('January 2024');
  });
});

describe('computeAnalytics edge cases', () => {
  it('does not truncate streaks to the selected range', () => {
    const habit = makeHabit({ id: 'a' });
    const days: string[] = [];
    for (let day = 1; day <= 20; day += 1) days.push(`2024-01-${String(day).padStart(2, '0')}`);
    const data = computeAnalytics({
      habits: [habit],
      completions: completionsFor('a', days),
      rangeDays: 3,
      today: '2024-01-20',
    });
    expect(data.habitPerformance[0].currentStreak).toBe(20);
    expect(data.habitPerformance[0].rate).toBe(100); // 3 of 3 days in range
  });

  it('handles an empty account without fabricating values', () => {
    const data = computeAnalytics({ habits: [], completions: [], rangeDays: 30, today });
    expect(data.totalCompletions).toBe(0);
    expect(data.scheduledOpportunities).toBe(0);
    expect(data.completionRate).toBe(0);
    expect(data.bestHabitName).toBeNull();
    expect(data.weakestHabitName).toBeNull();
    expect(data.bestWeekdayName).toBeNull();
    expect(data.bestMonthName).toBeNull();
    expect(data.weekdayConsistency.every((day) => day.percent === 0)).toBe(true);
    expect(data.categoryPerformance).toEqual([]);
  });

  it('measures weekly-quota habits by weeks met', () => {
    const habit = makeHabit({ id: 'w', schedule_type: 'weekly', times_per_week: 2 });
    const completions = completionsFor('w', [
      '2024-01-01',
      '2024-01-02', // week starting Dec 31: met
      '2024-01-09',
      '2024-01-10', // week starting Jan 7: met
    ]);
    const data = computeAnalytics({ habits: [habit], completions, rangeDays: 14, today: '2024-01-14' });
    expect(data.habitPerformance[0].rate).toBe(67); // 2 of 3 weeks met
    expect(data.habitPerformance[0].streakUnit).toBe('week');
    expect(data.completionRate).toBeLessThanOrEqual(100);
  });

  it('clamps absurd ranges', () => {
    expect(computeAnalytics({ habits: [], completions: [], rangeDays: 5000, today }).rangeDays).toBe(730);
    expect(computeAnalytics({ habits: [], completions: [], rangeDays: 0, today }).rangeDays).toBe(1);
  });

  it('counts a perfect day when every due habit is completed', () => {
    const a = makeHabit({ id: 'a' });
    const b = makeHabit({ id: 'b' });
    const data = computeAnalytics({
      habits: [a, b],
      completions: [...completionsFor('a', ['2024-01-02']), ...completionsFor('b', ['2024-01-02'])],
      rangeDays: 7,
      today,
    });
    expect(data.perfectDays).toBe(1);
  });
});
