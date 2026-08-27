import { supabase } from './supabase';
import type { HabitType } from '../types';

export const XP_CONFIG = {
  EASY: 5,
  MEDIUM: 10,
  HARD: 20,
  PERFECT_DAY: 50,
  MILESTONE_7_DAYS: 100,
  MILESTONE_30_DAYS: 500,
  MILESTONE_100_DAYS: 1000,
  MILESTONE_365_DAYS: 2000,
};

export function xpForLevel(level: number): number {
  return Math.round(100 * Math.pow(level, 1.4));
}

export function levelFromXP(totalXP: number): number {
  if (totalXP < 0) return 1;
  let level = 1;
  let required = xpForLevel(level);
  while (totalXP >= required && level < 100) {
    level++;
    required = xpForLevel(level);
  }
  return level;
}

export function xpToNextLevel(currentXP: number, currentLevel: number): number {
  const nextLevel = currentLevel + 1;
  return Math.max(0, xpForLevel(nextLevel) - currentXP);
}

export interface XPTransactionData {
  user_id: string;
  amount: number;
  reason: string;
  habit_completion_id?: string | null;
  habit_id?: string;
  date?: string;
}

export async function awardXP(data: XPTransactionData): Promise<{ success: boolean; transaction?: any; error?: string }> {
  const { data: session } = await supabase.auth.getSession();
  if (!session.session) return { success: false, error: 'Not authenticated' };

  // Prevent duplicate XP for same habit_completion_id + same reason
  if (data.habit_completion_id) {
    const { data: existing } = await supabase
      .from('xp_transactions')
      .select('id')
      .eq('user_id', data.user_id)
      .eq('habit_completion_id', data.habit_completion_id)
      .eq('reason', data.reason);
    if (existing && existing.length > 0) {
      return { success: false, error: 'XP already awarded for this event' };
    }
  }

  const insertData = {
    user_id: data.user_id,
    amount: data.amount,
    reason: data.reason,
    habit_completion_id: data.habit_completion_id || null,
    created_at: new Date().toISOString(),
  };

  const { data: result, error } = await supabase
    .from('xp_transactions')
    .insert(insertData)
    .select()
    .single();

  if (error) return { success: false, error: error.message };
  return { success: true, transaction: result };
}

export async function getUserTotalXP(userId: string): Promise<number> {
  const { data } = await supabase
    .from('xp_transactions')
    .select('amount')
    .eq('user_id', userId);
  if (!data) return 0;
  return data.reduce((sum, tx) => sum + (tx.amount || 0), 0);
}

export async function getXPForToday(userId: string): Promise<number> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  const { data } = await supabase
    .from('xp_transactions')
    .select('amount')
    .eq('user_id', userId)
    .gte('created_at', today.toISOString())
    .lt('created_at', tomorrow.toISOString());
  if (!data) return 0;
  return data.reduce((sum, tx) => sum + (tx.amount || 0), 0);
}

export async function checkDailyPerfectBonus(habits: HabitType[], completions: any[]): Promise<boolean> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  // Filter active scheduled habits for today
  const scheduledHabits = habits.filter((h) => {
    const day = today.getDay();
    if (!h.is_active || h.is_paused) return false;
    if (h.rest_days?.includes(day)) return false;
    switch (h.schedule_type) {
      case 'daily': return true;
      case 'weekdays': return day >= 1 && day <= 5;
      case 'specific_days': return h.days_of_week?.includes(day) ?? false;
      case 'weekly': return true; // Simplified
      default: return true;
    }
  });

  if (scheduledHabits.length === 0) return false;

  const completedIds = new Set(
    completions
      .filter((c) => new Date(c.completed_at) >= today && new Date(c.completed_at) < tomorrow)
      .map((c) => c.habit_id)
  );

  return scheduledHabits.every((h) => completedIds.has(h.id));
}
