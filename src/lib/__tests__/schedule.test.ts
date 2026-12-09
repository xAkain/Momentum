import { describe, expect, it } from 'vitest';
import { isRestDay, isScheduledOn, scheduleLabel, weeklyProgress, weeklyTarget } from '../schedule';
import { makeHabit } from './fixtures';

describe('isScheduledOn', () => {
  it('treats daily habits as due every day', () => {
    expect(isScheduledOn(makeHabit(), '2024-01-01')).toBe(true);
  });

  it('respects weekdays', () => {
    const habit = makeHabit({ schedule_type: 'weekdays' });
    expect(isScheduledOn(habit, '2024-01-05')).toBe(true); // Friday
    expect(isScheduledOn(habit, '2024-01-06')).toBe(false); // Saturday
    expect(isScheduledOn(habit, '2024-01-07')).toBe(false); // Sunday
  });

  it('respects specific days', () => {
    const habit = makeHabit({ schedule_type: 'specific_days', days_of_week: [1, 3, 5] });
    expect(isScheduledOn(habit, '2024-01-01')).toBe(true); // Monday
    expect(isScheduledOn(habit, '2024-01-02')).toBe(false); // Tuesday
    const custom = makeHabit({ schedule_type: 'custom', days_of_week: [2] });
    expect(isScheduledOn(custom, '2024-01-02')).toBe(true);
  });

  it('never treats weekly quotas as a daily obligation', () => {
    const habit = makeHabit({ schedule_type: 'weekly', times_per_week: 3 });
    expect(isScheduledOn(habit, '2024-01-01')).toBe(false);
    expect(weeklyTarget(habit)).toBe(3);
  });

  it('awards nothing to paused, archived, or not-yet-started habits', () => {
    expect(isScheduledOn(makeHabit({ is_paused: true }), '2024-01-01')).toBe(false);
    expect(isScheduledOn(makeHabit({ is_active: false }), '2024-01-01')).toBe(false);
    expect(isScheduledOn(makeHabit({ start_date: '2024-06-01' }), '2024-01-01')).toBe(false);
    expect(isScheduledOn(makeHabit({ start_date: '2024-06-01' }), '2024-06-01')).toBe(true);
  });

  it('lets rest days override a scheduled day', () => {
    const habit = makeHabit({ rest_days: [0] });
    expect(isScheduledOn(habit, '2024-01-07')).toBe(false); // Sunday
    expect(isScheduledOn(habit, '2024-01-08')).toBe(true); // Monday
    expect(isRestDay(habit, '2024-01-07')).toBe(true);
    expect(isRestDay(habit, '2024-01-08')).toBe(false);
  });

  it('clamps weekly targets into 1..7', () => {
    expect(weeklyTarget(makeHabit({ schedule_type: 'weekly', times_per_week: 0 }))).toBe(1);
    expect(weeklyTarget(makeHabit({ schedule_type: 'weekly', times_per_week: 99 }))).toBe(7);
  });
});

describe('weeklyProgress', () => {
  it('counts completions inside the current Sunday-based week', () => {
    const habit = makeHabit({ schedule_type: 'weekly', times_per_week: 3 });
    const completed = new Set(['2024-01-01', '2024-01-03', '2024-01-06', '2024-01-08']);
    const progress = weeklyProgress(habit, completed, '2024-01-08');
    expect(progress.weekStart).toBe('2024-01-07');
    expect(progress.completed).toBe(1);
    expect(progress.met).toBe(false);

    const met = weeklyProgress(habit, completed, '2024-01-06');
    expect(met.weekStart).toBe('2023-12-31');
    expect(met.completed).toBe(3);
    expect(met.met).toBe(true);
  });
});

describe('scheduleLabel', () => {
  it('summarises schedules for the UI', () => {
    expect(scheduleLabel(makeHabit())).toBe('Every day');
    expect(scheduleLabel(makeHabit({ schedule_type: 'weekdays' }))).toBe('Weekdays');
    expect(scheduleLabel(makeHabit({ schedule_type: 'weekly', times_per_week: 3 }))).toBe('3× per week');
    expect(scheduleLabel(makeHabit({ schedule_type: 'specific_days', days_of_week: [1, 3] }))).toBe('Mon, Wed');
    expect(scheduleLabel(makeHabit({ schedule_type: 'specific_days', days_of_week: [] }))).toBe('No days selected');
  });
});
