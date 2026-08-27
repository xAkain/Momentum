import { supabase } from './supabase';
import type { HabitCompletion } from '../types';

export async function completeHabit(
  habitId: string,
  userId: string,
  value?: number,
  notes?: string
): Promise<{ success: boolean; completion?: HabitCompletion; error?: string }> {
  try {
    // Check for existing completion today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const { data: existing } = await supabase
      .from('habit_completions')
      .select('id, value')
      .eq('habit_id', habitId)
      .gte('completed_at', today.toISOString())
      .lt('completed_at', tomorrow.toISOString());

    const { data: habit } = await supabase
      .from('habits')
      .select('*')
      .eq('id', habitId)
      .single();

    if (!habit) return { success: false, error: 'Habit not found' };

    const finalValue = value !== undefined ? value : (habit.habit_type === 'binary' ? 1 : habit.target_value);

    if (existing && existing.length > 0 && habit.habit_type === 'binary') {
      // Binary: if already completed today, don't duplicate
      return { success: false, error: 'Already completed today' };
    }

    const insertData = {
      habit_id: habitId,
      user_id: userId,
      completed_at: new Date().toISOString(),
      value: finalValue,
      source: 'manual' as const,
      notes: notes || null,
    };

    const { data, error } = await supabase.from('habit_completions').insert(insertData).select().single();
    if (error) return { success: false, error: error.message };

    return { success: true, completion: data as HabitCompletion };
  } catch (err: any) {
    return { success: false, error: err.message || 'Unknown error' };
  }
}

export async function getTodayCompletions(userId: string, date?: Date): Promise<HabitCompletion[]> {
  const d = date || new Date();
  d.setHours(0, 0, 0, 0);
  const next = new Date(d);
  next.setDate(d.getDate() + 1);

  const { data } = await supabase
    .from('habit_completions')
    .select('*')
    .eq('user_id', userId)
    .gte('completed_at', d.toISOString())
    .lt('completed_at', next.toISOString());
  return data || [];
}

export async function getHabitHistory(habitId: string): Promise<HabitCompletion[]> {
  const { data } = await supabase
    .from('habit_completions')
    .select('*')
    .eq('habit_id', habitId)
    .order('completed_at', { ascending: false })
    .limit(50);
  return data || [];
}
