import type { Habit } from '../types';
import { addDays, weekdayOf, type DateKey, startOfWeek, enumerateDays } from './dates';

/**
 * Scheduling rules. Kept in one place so streaks, the calendar, the heatmap,
 * analytics and the day-detail modal can never disagree about what was due.
 *
 * Note on `weekly` habits: they describe a per-week quota ("3 times a week"),
 * not a fixed weekday. They therefore create *no* daily obligation — counting
 * them as "scheduled every day" (the old behaviour) made consistency and
 * streaks collapse.
 */

export function isWeeklyQuota(habit: Habit): boolean {
  return habit.schedule_type === 'weekly';
}

export function weeklyTarget(habit: Habit): number {
  return Math.max(1, Math.min(7, habit.times_per_week || 1));
}

/** Whether the habit is active on this date at all (ignoring weekday rules). */
export function isHabitRunningOn(habit: Habit, key: DateKey): boolean {
  if (!habit.is_active || habit.is_paused) return false;
  if (habit.start_date && key < habit.start_date) return false;
  return true;
}

/** Whether this date is a *daily* obligation for the habit. */
export function isScheduledOn(habit: Habit, key: DateKey): boolean {
  if (!isHabitRunningOn(habit, key)) return false;
  if (isWeeklyQuota(habit)) return false;

  const dow = weekdayOf(key);
  if (habit.rest_days?.includes(dow)) return false;

  switch (habit.schedule_type) {
    case 'daily':
      return true;
    case 'weekdays':
      return dow >= 1 && dow <= 5;
    case 'specific_days':
    case 'custom':
      return habit.days_of_week?.includes(dow) ?? false;
    default:
      return false;
  }
}

export function isRestDay(habit: Habit, key: DateKey): boolean {
  if (!isHabitRunningOn(habit, key)) return false;
  if (isWeeklyQuota(habit)) return false;
  const dow = weekdayOf(key);
  if (!habit.rest_days?.includes(dow)) return false;
  switch (habit.schedule_type) {
    case 'daily':
      return true;
    case 'weekdays':
      return dow >= 1 && dow <= 5;
    case 'specific_days':
    case 'custom':
      return habit.days_of_week?.includes(dow) ?? false;
    default:
      return false;
  }
}

/** Dates in `[from, to]` on which the habit is a daily obligation. */
export function scheduledDaysBetween(habit: Habit, from: DateKey, to: DateKey): DateKey[] {
  return enumerateDays(from, to).filter((key) => isScheduledOn(habit, key));
}

export interface WeeklyProgress {
  weekStart: DateKey;
  target: number;
  completed: number;
  /** True when the quota has been met (or exceeded) for the week. */
  met: boolean;
}

/** Completion count for a weekly-quota habit inside the week containing `key`. */
export function weeklyProgress(
  habit: Habit,
  completedDays: ReadonlySet<DateKey>,
  key: DateKey,
): WeeklyProgress {
  const weekStart = startOfWeek(key);
  const target = weeklyTarget(habit);
  let completed = 0;
  for (let i = 0; i < 7; i += 1) {
    if (completedDays.has(addDays(weekStart, i))) completed += 1;
  }
  return { weekStart, target, completed, met: completed >= target };
}

export function scheduleLabel(habit: Habit): string {
  switch (habit.schedule_type) {
    case 'daily':
      return 'Every day';
    case 'weekdays':
      return 'Weekdays';
    case 'specific_days':
    case 'custom': {
      const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const days = (habit.days_of_week ?? []).slice().sort((a, b) => a - b).map((d) => names[d] ?? '?');
      return days.length === 7 ? 'Every day' : days.join(', ') || 'No days selected';
    }
    case 'weekly':
      return `${weeklyTarget(habit)}× per week`;
    default:
      return habit.schedule_type;
  }
}
