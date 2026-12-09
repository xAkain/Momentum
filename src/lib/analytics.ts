import { supabase } from './supabase';
import type { Category, Habit, HabitCompletion } from '../types';
import { addDays, formatDateKey, type DateKey, weekdayOf, startOfWeek, enumerateDays } from './dates';
import { isScheduledOn } from './schedule';
import {
  buildCompletionIndex,
  completedDaysFor,
  type CompletionIndex,
} from './completions';
import { calculateStreak, habitConsistency, type HabitConsistency } from './streaks';

/**
 * Analytics: one pure aggregation (`computeAnalytics`) plus a thin fetcher.
 * A pure core means the maths is unit-testable and the page can never disagree
 * with the calendar/heatmap.
 */

export const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export interface HabitPerformance extends HabitConsistency {
  name: string;
  sessions: number;
  currentStreak: number;
  longestStreak: number;
  streakUnit: 'day' | 'week';
}

export interface CategoryPerformance {
  categoryId: string | null;
  categoryName: string;
  habitCount: number;
  scheduled: number;
  completed: number;
  rate: number;
}

export interface WeekdayConsistency {
  weekday: number;
  label: string;
  scheduled: number;
  completed: number;
  percent: number;
}

export interface WeeklyTrendPoint {
  weekStart: DateKey;
  label: string;
  scheduled: number;
  completed: number;
  percent: number;
}

export interface AnalyticsData {
  rangeDays: number;
  from: DateKey;
  to: DateKey;
  historyDays: number;
  totalCompletions: number;
  scheduledOpportunities: number;
  completionRate: number;
  perfectDays: number;
  activeDays: number;
  activeHabitCount: number;
  bestHabitName: string | null;
  weakestHabitName: string | null;
  bestWeekdayName: string | null;
  mostConsistentWeekdayName: string | null;
  bestMonthName: string | null;
  habits: Habit[];
  completions: HabitCompletion[];
  habitPerformance: HabitPerformance[];
  categoryPerformance: CategoryPerformance[];
  weekdayConsistency: WeekdayConsistency[];
  weeklyTrend: WeeklyTrendPoint[];
}

export interface ComputeAnalyticsInput {
  habits: readonly Habit[];
  /** Completions covering at least the range; more history improves streaks. */
  completions: readonly HabitCompletion[];
  categories?: readonly Category[];
  rangeDays: number;
  today: DateKey;
}

function clampRange(rangeDays: number): number {
  if (!Number.isFinite(rangeDays)) return 30;
  return Math.min(730, Math.max(1, Math.round(rangeDays)));
}

function aggregate(
  habits: readonly Habit[],
  index: CompletionIndex,
  from: DateKey,
  to: DateKey,
): { scheduled: number; completed: number; rate: number } {
  let scheduled = 0;
  let completed = 0;
  for (const habit of habits) {
    const consistency = habitConsistency(habit, completedDaysFor(habit.id, index), from, to);
    scheduled += consistency.scheduled;
    completed += consistency.completed;
  }
  return {
    scheduled,
    completed,
    rate: scheduled > 0 ? Math.min(100, Math.round((completed / scheduled) * 100)) : 0,
  };
}

export function computeAnalytics(input: ComputeAnalyticsInput): AnalyticsData {
  const { habits, completions, categories = [], today } = input;
  const rangeDays = clampRange(input.rangeDays);
  const from = addDays(today, -(rangeDays - 1));
  const to = today;

  const index = buildCompletionIndex(completions);
  const inRange = completions.filter((completion) => completion.completed_on >= from && completion.completed_on <= to);
  const inRangeIndex = buildCompletionIndex(inRange);

  const overall = aggregate(habits, index, from, to);

  // ---- per habit ----
  const habitPerformance: HabitPerformance[] = habits.map((habit) => {
    const days = completedDaysFor(habit.id, index);
    const consistency = habitConsistency(habit, days, from, to);
    const streak = calculateStreak(habit, days, { today });
    const sessions = inRange.filter((completion) => completion.habit_id === habit.id).length;
    return {
      ...consistency,
      name: habit.name,
      sessions,
      currentStreak: streak.currentStreak,
      longestStreak: streak.longestStreak,
      streakUnit: streak.unit,
    };
  });

  const ranked = habitPerformance.filter((habit) => habit.scheduled > 0);
  const best = [...ranked].sort((a, b) => b.rate - a.rate || b.completed - a.completed)[0] ?? null;
  const weakest = [...ranked].sort((a, b) => a.rate - b.rate || a.completed - b.completed)[0] ?? null;

  // ---- weekday breakdown (daily obligations only) ----
  const weekdayCounts = WEEKDAY_NAMES.map((label, weekday) => ({
    weekday,
    label,
    scheduled: 0,
    completed: 0,
    percent: 0,
  }));

  for (const key of enumerateDays(from, to)) {
    const weekday = weekdayOf(key);
    const bucket = weekdayCounts[weekday];
    const completionsToday = inRangeIndex.get(key);
    for (const habit of habits) {
      if (!isScheduledOn(habit, key)) continue;
      bucket.scheduled += 1;
      if (completionsToday?.has(habit.id)) bucket.completed += 1;
    }
  }
  for (const bucket of weekdayCounts) {
    bucket.percent = bucket.scheduled > 0 ? Math.round((bucket.completed / bucket.scheduled) * 100) : 0;
  }

  const byCompletions = [...weekdayCounts].sort((a, b) => b.completed - a.completed)[0] ?? null;
  const byRate = [...weekdayCounts].filter((b) => b.scheduled > 0).sort((a, b) => b.percent - a.percent)[0] ?? null;

  // ---- weekly trend ----
  const weeklyTrend: WeeklyTrendPoint[] = [];
  const firstWeek = startOfWeek(from);
  const lastWeek = startOfWeek(to);
  for (let week = firstWeek; week <= lastWeek; week = addDays(week, 7)) {
    const weekEnd = addDays(week, 6);
    const windowFrom = week < from ? from : week;
    const windowTo = weekEnd > to ? to : weekEnd;
    const totals = aggregate(habits, index, windowFrom, windowTo);
    weeklyTrend.push({
      weekStart: week,
      label: formatDateKey(week, { month: 'short', day: 'numeric' }),
      scheduled: totals.scheduled,
      completed: totals.completed,
      percent: totals.rate,
    });
  }

  // ---- categories ----
  const categoryPerformance: CategoryPerformance[] = [];
  const categoryNameById = new Map(categories.map((category) => [category.id, category.name]));
  const groups = new Map<string | null, Habit[]>();
  for (const habit of habits) {
    const key = habit.category_id && categoryNameById.has(habit.category_id) ? habit.category_id : null;
    const group = groups.get(key) ?? [];
    group.push(habit);
    groups.set(key, group);
  }
  for (const [categoryId, group] of groups) {
    const totals = aggregate(group, index, from, to);
    categoryPerformance.push({
      categoryId,
      categoryName: categoryId ? categoryNameById.get(categoryId) ?? 'Unknown category' : 'Uncategorized',
      habitCount: group.length,
      scheduled: totals.scheduled,
      completed: totals.completed,
      rate: totals.rate,
    });
  }
  categoryPerformance.sort((a, b) => b.rate - a.rate);

  // ---- perfect / active days ----
  let perfectDays = 0;
  let activeDays = 0;
  for (const key of enumerateDays(from, to)) {
    const completedToday = inRangeIndex.get(key);
    if (completedToday && completedToday.size > 0) activeDays += 1;
    const due = habits.filter((habit) => isScheduledOn(habit, key));
    if (due.length > 0 && due.every((habit) => completedToday?.has(habit.id))) perfectDays += 1;
  }

  // ---- best month (within the fetched history window) ----
  const monthCounts = new Map<string, number>();
  for (const completion of completions) {
    const month = completion.completed_on.slice(0, 7);
    monthCounts.set(month, (monthCounts.get(month) ?? 0) + 1);
  }
  const bestMonth = [...monthCounts.entries()].sort((a, b) => b[1] - a[1])[0];
  const bestMonthName = bestMonth
    ? formatDateKey(`${bestMonth[0]}-01`, { month: 'long', year: 'numeric' })
    : null;

  return {
    rangeDays,
    from,
    to,
    historyDays: Math.max(1, new Set(completions.map((c) => c.completed_on)).size),
    totalCompletions: inRange.length,
    scheduledOpportunities: overall.scheduled,
    completionRate: overall.rate,
    perfectDays,
    activeDays,
    activeHabitCount: habits.length,
    bestHabitName: best?.name ?? null,
    weakestHabitName: weakest?.name ?? null,
    bestWeekdayName: byCompletions && byCompletions.completed > 0 ? byCompletions.label : null,
    mostConsistentWeekdayName: byRate?.label ?? null,
    bestMonthName,
    habits: [...habits],
    completions: inRange,
    habitPerformance: habitPerformance.sort((a, b) => b.rate - a.rate || a.name.localeCompare(b.name)),
    categoryPerformance,
    weekdayConsistency: weekdayCounts,
    weeklyTrend,
  };
}

export async function getAnalyticsData(
  userId: string,
  rangeDays: number = 30,
  today: DateKey,
): Promise<{ data: AnalyticsData | null; error?: string }> {
  const safeRange = clampRange(rangeDays);
  // Fetch enough history for streaks and "best month" without scanning the table.
  const historyDays = Math.min(730, Math.max(safeRange, 365));
  const historyFrom = addDays(today, -(historyDays - 1));

  const [habitsResult, completionsResult, categoriesResult] = await Promise.all([
    supabase.from('habits').select('*').eq('user_id', userId).eq('is_active', true).order('sort_order'),
    supabase
      .from('habit_completions')
      .select('*')
      .eq('user_id', userId)
      .gte('completed_on', historyFrom)
      .lte('completed_on', today),
    supabase.from('categories').select('*').eq('user_id', userId),
  ]);

  const error = habitsResult.error ?? completionsResult.error ?? categoriesResult.error;
  if (error) return { data: null, error: error.message };

  return {
    data: computeAnalytics({
      habits: (habitsResult.data ?? []) as Habit[],
      completions: (completionsResult.data ?? []) as HabitCompletion[],
      categories: (categoriesResult.data ?? []) as Category[],
      rangeDays: safeRange,
      today,
    }),
  };
}

