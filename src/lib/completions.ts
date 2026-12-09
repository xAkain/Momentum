import { supabase } from './supabase';
import type { Habit, HabitCompletion } from '../types';
import type { DateKey } from './dates';

/**
 * Completion data access.
 *
 * One row per habit per calendar day (`unique (habit_id, completed_on)`), so a
 * "3 problems" habit updates its row instead of inserting duplicates. This is
 * what keeps analytics/streaks honest and makes completion idempotent across
 * tabs and retries.
 */

export type CompletionIndex = Map<DateKey, Map<string, HabitCompletion>>;

export interface CompletionResult {
  ok: boolean;
  completion?: HabitCompletion;
  /** Achievement keys unlocked by this completion (evaluated server-side). */
  unlocked?: string[];
  error?: string;
}

export function buildCompletionIndex(completions: readonly HabitCompletion[]): CompletionIndex {
  const index: CompletionIndex = new Map();
  for (const completion of completions) {
    let byHabit = index.get(completion.completed_on);
    if (!byHabit) {
      byHabit = new Map();
      index.set(completion.completed_on, byHabit);
    }
    byHabit.set(completion.habit_id, completion);
  }
  return index;
}

export function completionFor(index: CompletionIndex, date: DateKey, habitId: string): HabitCompletion | undefined {
  return index.get(date)?.get(habitId);
}

export function completedDaysFor(habitId: string, index: CompletionIndex): Set<DateKey> {
  const days = new Set<DateKey>();
  for (const [date, byHabit] of index) {
    if (byHabit.has(habitId)) days.add(date);
  }
  return days;
}

/** Pure value calculation, shared by the UI and tests. */
export function nextCompletionValue(
  habit: Habit,
  existing: HabitCompletion | undefined,
  requested?: number,
): { value: number; error?: string } {
  const target = Math.max(1, habit.target_value || 1);

  switch (habit.habit_type) {
    case 'binary':
    case 'avoidance':
      if (existing) return { value: existing.value, error: 'Already completed today' };
      return { value: 1 };
    case 'numeric': {
      const value = requested ?? existing?.value ?? target;
      if (!Number.isFinite(value) || value <= 0) return { value: existing?.value ?? 0, error: 'Enter a value greater than 0' };
      return { value };
    }
    case 'target': {
      const current = existing?.value ?? 0;
      if (current >= target) return { value: current, error: `Target already reached (${target}/${target})` };
      const requestedValue = requested ?? current + 1;
      return { value: Math.min(Math.max(requestedValue, current + 1), target) };
    }
    default:
      return { value: 1 };
  }
}

export async function completeHabit(input: {
  habit: Habit;
  userId: string;
  date: DateKey;
  value?: number;
  notes?: string;
}): Promise<CompletionResult> {
  const { habit, userId, date, value, notes } = input;

  const { data: existingRows, error: existingError } = await supabase
    .from('habit_completions')
    .select('*')
    .eq('habit_id', habit.id)
    .eq('completed_on', date)
    .limit(1);

  if (existingError) return { ok: false, error: existingError.message };
  const existing = (existingRows?.[0] ?? undefined) as HabitCompletion | undefined;

  const { value: finalValue, error } = nextCompletionValue(habit, existing, value);
  if (error) return { ok: false, error };

  const { data, error: upsertError } = await supabase
    .from('habit_completions')
    .upsert(
      {
        habit_id: habit.id,
        user_id: userId,
        completed_on: date,
        value: finalValue,
        source: 'manual',
        notes: notes ?? existing?.notes ?? null,
      },
      { onConflict: 'habit_id,completed_on' },
    )
    .select()
    .single();

  if (upsertError) return { ok: false, error: upsertError.message };

  // XP and achievements are awarded by database triggers/functions, never by
  // the client (see supabase/migrations/0001_init.sql).
  const unlocked = await evaluateAchievements(date);

  return { ok: true, completion: data as HabitCompletion, unlocked };
}

/** Remove a completion (undo a mis-tap). */
export async function uncompleteHabit(habitId: string, date: DateKey): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase
    .from('habit_completions')
    .delete()
    .eq('habit_id', habitId)
    .eq('completed_on', date);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function getCompletionsForRange(
  userId: string,
  from: DateKey,
  to: DateKey,
): Promise<{ data: HabitCompletion[]; error?: string }> {
  const { data, error } = await supabase
    .from('habit_completions')
    .select('*')
    .eq('user_id', userId)
    .gte('completed_on', from)
    .lte('completed_on', to)
    .order('completed_on', { ascending: true });
  if (error) return { data: [], error: error.message };
  return { data: (data ?? []) as HabitCompletion[] };
}

export async function getCompletionsForDay(
  userId: string,
  date: DateKey,
): Promise<{ data: HabitCompletion[]; error?: string }> {
  return getCompletionsForRange(userId, date, date);
}

export async function getHabitHistory(
  habitId: string,
  limit: number = 365,
): Promise<{ data: HabitCompletion[]; error?: string }> {
  const { data, error } = await supabase
    .from('habit_completions')
    .select('*')
    .eq('habit_id', habitId)
    .order('completed_on', { ascending: false })
    .limit(limit);
  if (error) return { data: [], error: error.message };
  return { data: (data ?? []) as HabitCompletion[] };
}

/** Server-side achievement evaluation; returns newly unlocked keys. */
export async function evaluateAchievements(today?: DateKey): Promise<string[]> {
  const { data, error } = await supabase.rpc('evaluate_achievements', today ? { p_today: today } : {});
  if (error) return [];
  if (Array.isArray(data)) return data as string[];
  return [];
}
