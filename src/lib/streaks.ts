import type { Habit } from '../types';
import { addDays, enumerateDays, startOfWeek, type DateKey } from './dates';
import { isScheduledOn, isWeeklyQuota, weeklyTarget } from './schedule';

/**
 * Streak + consistency engine.
 *
 * Rules (shared by the dashboard, calendar, heatmap, analytics and goals):
 *  - Only *scheduled* days can break or extend a streak.
 *  - An unfinished today never breaks a streak (you are not late yet).
 *  - A frozen day counts as completed.
 *  - Completions on unscheduled days are recorded but do not inflate streaks.
 *  - Weekly-quota habits are measured in weeks, not days.
 */

const DEFAULT_LOOKBACK_DAYS = 366;

export interface StreakResult {
  currentStreak: number;
  longestStreak: number;
  unit: 'day' | 'week';
  lastCompletedOn: DateKey | null;
  scheduledToday: boolean;
  completedToday: boolean;
  freezeUsesRemaining: number;
  freezeUsedToday: boolean;
  totalCompletions: number;
}

export interface StreakOptions {
  today: DateKey;
  /** Days covered by a freeze token. */
  freezesUsed?: Iterable<DateKey>;
  lookbackDays?: number;
}

function emptyStreak(habit: Habit, today: DateKey, freezesUsed: Set<DateKey>): StreakResult {
  return {
    currentStreak: 0,
    longestStreak: 0,
    unit: isWeeklyQuota(habit) ? 'week' : 'day',
    lastCompletedOn: null,
    scheduledToday: isScheduledOn(habit, today),
    completedToday: false,
    freezeUsesRemaining: Math.max(0, (habit.freeze_uses_remaining ?? 0) - freezesUsed.size),
    freezeUsedToday: freezesUsed.has(today),
    totalCompletions: 0,
  };
}

export function calculateStreak(
  habit: Habit,
  completedDays: ReadonlySet<DateKey>,
  options: StreakOptions,
): StreakResult {
  const today = options.today;
  const freezesUsed = new Set(options.freezesUsed ?? []);
  const lookbackDays = options.lookbackDays ?? DEFAULT_LOOKBACK_DAYS;
  const freezeRemaining = Math.max(0, (habit.freeze_uses_remaining ?? 0) - freezesUsed.size);
  const completedToday = completedDays.has(today);

  if (completedDays.size === 0) {
    return emptyStreak(habit, today, freezesUsed);
  }

  const base: Omit<StreakResult, 'currentStreak' | 'longestStreak' | 'unit'> = {
    lastCompletedOn: [...completedDays].sort().at(-1) ?? null,
    scheduledToday: isScheduledOn(habit, today),
    completedToday,
    freezeUsesRemaining: freezeRemaining,
    freezeUsedToday: freezesUsed.has(today),
    totalCompletions: completedDays.size,
  };

  if (isWeeklyQuota(habit)) {
    const { current, longest } = weeklyStreaks(habit, completedDays, today, lookbackDays);
    return { ...base, currentStreak: current, longestStreak: longest, unit: 'week' };
  }

  const windowStart = addDays(today, -lookbackDays);
  const isCounted = (key: DateKey) => completedDays.has(key) || freezesUsed.has(key);

  // ---- current streak: walk backwards, skipping unscheduled days ----
  let cursor = today;
  // Don't punish an unfinished (but scheduled) today.
  if (isScheduledOn(habit, cursor) && !isCounted(cursor)) cursor = addDays(cursor, -1);

  let current = 0;
  while (cursor >= windowStart) {
    if (!isScheduledOn(habit, cursor)) {
      cursor = addDays(cursor, -1);
      continue;
    }
    if (!isCounted(cursor)) break;
    current += 1;
    cursor = addDays(cursor, -1);
  }

  // ---- longest streak: scan forward across the window ----
  let longest = 0;
  let run = 0;
  for (const key of enumerateDays(windowStart, today)) {
    if (!isScheduledOn(habit, key)) continue;
    if (isCounted(key)) {
      run += 1;
      longest = Math.max(longest, run);
    } else if (key === today) {
      // Today is not over; it cannot break a run.
      continue;
    } else {
      run = 0;
    }
  }

  return { ...base, currentStreak: current, longestStreak: Math.max(longest, current), unit: 'day' };
}

function weeklyStreaks(
  habit: Habit,
  completedDays: ReadonlySet<DateKey>,
  today: DateKey,
  lookbackDays: number,
): { current: number; longest: number } {
  const target = weeklyTarget(habit);
  const completedByWeek = new Map<DateKey, number>();
  for (const day of completedDays) {
    const week = startOfWeek(day);
    completedByWeek.set(week, (completedByWeek.get(week) ?? 0) + 1);
  }

  const currentWeek = startOfWeek(today);
  const firstWeek = startOfWeek(addDays(today, -lookbackDays));
  const weeks: DateKey[] = [];
  for (let week = firstWeek; week <= currentWeek; week = addDays(week, 7)) weeks.push(week);

  const met = (week: DateKey) => (completedByWeek.get(week) ?? 0) >= target;

  let current = 0;
  let index = weeks.length - 1;
  // The in-progress week cannot break a streak.
  if (index >= 0 && !met(weeks[index])) index -= 1;
  while (index >= 0 && met(weeks[index])) {
    current += 1;
    index -= 1;
  }

  let longest = 0;
  let run = 0;
  weeks.forEach((week) => {
    if (met(week)) {
      run += 1;
      longest = Math.max(longest, run);
    } else if (week !== currentWeek) {
      run = 0;
    }
  });

  return { current, longest: Math.max(longest, current) };
}

export interface DailyConsistency {
  date: DateKey;
  scheduledCount: number;
  completedCount: number;
  consistencyPercent: number;
  completedHabitIds: string[];
  missedHabitIds: string[];
  restDay: boolean;
  /** XP actually awarded for the day (base_xp of completed scheduled habits). */
  xpEarned: number;
  isPerfect: boolean;
}

/**
 * Consistency for one day. Weekly-quota habits are excluded here — they are
 * measured weekly (see `weeklyProgress`) rather than forced onto a single day.
 */
export function calculateDailyConsistency(
  habits: readonly Habit[],
  completedHabitIds: ReadonlySet<string>,
  date: DateKey,
): DailyConsistency {
  const completed: string[] = [];
  const missed: string[] = [];
  let scheduled = 0;
  let xpEarned = 0;

  for (const habit of habits) {
    if (!isScheduledOn(habit, date)) continue;
    scheduled += 1;
    if (completedHabitIds.has(habit.id)) {
      completed.push(habit.id);
      xpEarned += habit.base_xp ?? 0;
    } else {
      missed.push(habit.id);
    }
  }

  return {
    date,
    scheduledCount: scheduled,
    completedCount: completed.length,
    consistencyPercent: scheduled > 0 ? Math.round((completed.length / scheduled) * 100) : 0,
    completedHabitIds: completed,
    missedHabitIds: missed,
    restDay: scheduled === 0,
    xpEarned,
    isPerfect: scheduled > 0 && completed.length === scheduled,
  };
}

export interface HabitConsistency {
  habitId: string;
  scheduled: number;
  completed: number;
  rate: number;
}

/** Completion rate for a habit over `[from, to]`, respecting its schedule. */
export function habitConsistency(
  habit: Habit,
  completedDays: ReadonlySet<DateKey>,
  from: DateKey,
  to: DateKey,
): HabitConsistency {
  if (isWeeklyQuota(habit)) {
    const target = weeklyTarget(habit);
    const firstWeek = startOfWeek(from);
    const lastWeek = startOfWeek(to);
    let weeks = 0;
    let met = 0;
    for (let week = firstWeek; week <= lastWeek; week = addDays(week, 7)) {
      weeks += 1;
      let count = 0;
      for (let i = 0; i < 7; i += 1) {
        if (completedDays.has(addDays(week, i))) count += 1;
      }
      if (count >= target) met += 1;
    }
    return {
      habitId: habit.id,
      scheduled: weeks * target,
      // Counted as "obligations met" so aggregation can never exceed 100%.
      completed: met * target,
      rate: weeks > 0 ? Math.round((met / weeks) * 100) : 0,
    };
  }

  const scheduledDays = enumerateDays(from, to).filter((key) => isScheduledOn(habit, key));
  const completed = scheduledDays.filter((key) => completedDays.has(key)).length;
  return {
    habitId: habit.id,
    scheduled: scheduledDays.length,
    completed,
    rate: scheduledDays.length > 0 ? Math.round((completed / scheduledDays.length) * 100) : 0,
  };
}

/**
 * Consecutive "perfect days" ending today (or yesterday when today is still
 * open) — used by the Perfect Week achievement copy and the dashboard.
 */
export function perfectDayRun(
  habits: readonly Habit[],
  index: ReadonlyMap<DateKey, ReadonlyMap<string, unknown>>,
  today: DateKey,
  maxDays: number = 30,
): number {
  let run = 0;
  let cursor = today;
  for (let i = 0; i < maxDays; i += 1) {
    const dayHabits = habits.filter((habit) => isScheduledOn(habit, cursor));
    if (dayHabits.length === 0) {
      cursor = addDays(cursor, -1);
      continue;
    }
    const completed = new Set(index.get(cursor)?.keys() ?? []);
    const allDone = dayHabits.every((habit) => completed.has(habit.id));
    if (!allDone) {
      if (cursor === today) {
        cursor = addDays(cursor, -1);
        continue;
      }
      break;
    }
    run += 1;
    cursor = addDays(cursor, -1);
  }
  return run;
}

