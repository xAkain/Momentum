import { supabase } from './supabase';
import type { HabitType, HabitCompletion } from '../types';

export interface AchievementDef {
  key: string;
  title: string;
  description: string;
  icon_name: string;
  xp_bonus: number;
  category: string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { key: 'first_step', title: 'First Step', description: 'Complete your first habit.', icon_name: 'sprout', xp_bonus: 50, category: 'milestone' },
  { key: 'seven_day_warrior', title: '7-Day Warrior', description: 'Reach a 7-day streak on any habit.', icon_name: 'flame', xp_bonus: 100, category: 'streak' },
  { key: 'thirty_day_warrior', title: '30-Day Warrior', description: 'Reach a 30-day streak.', icon_name: 'shield', xp_bonus: 300, category: 'streak' },
  { key: 'perfect_week', title: 'Perfect Week', description: 'Complete all scheduled habits for 7 consecutive days.', icon_name: 'star', xp_bonus: 200, category: 'consistency' },
  { key: 'century', title: 'Century', description: 'Reach a 100-day streak.', icon_name: 'trophy', xp_bonus: 500, category: 'streak' },
  { key: 'comeback', title: 'Comeback', description: 'Complete a habit after a streak break of 3+ days.', icon_name: 'refresh', xp_bonus: 150, category: 'streak' },
  { key: 'scholar', title: 'Scholar', description: 'Complete 100 academic habit sessions.', icon_name: 'book', xp_bonus: 200, category: 'habit' },
  { key: 'iron_will', title: 'Iron Will', description: 'Complete 100 avoidance habit sessions.', icon_name: 'target', xp_bonus: 200, category: 'habit' },
];

export async function evaluateAchievements(userId: string, habits: HabitType[], completions: HabitCompletion[]): Promise<string[]> {
  const unlocked: string[] = [];
  
  // Check existing achievements
  const { data: existing } = await supabase
    .from('user_achievements')
    .select('achievement_key')
    .eq('user_id', userId);
  const unlockedKeys = new Set(existing?.map((e) => e.achievement_key) || []);

  for (const ach of ACHIEVEMENTS) {
    if (unlockedKeys.has(ach.key)) continue;

    let shouldUnlock = false;
    switch (ach.key) {
      case 'first_step':
        shouldUnlock = completions.length > 0;
        break;
      case 'seven_day_warrior':
        // Simplified streak check
        shouldUnlock = completions.length >= 7;
        break;
      case 'thirty_day_warrior':
        shouldUnlock = completions.length >= 30;
        break;
      case 'perfect_week':
        // Would need full consistency check; simplified
        shouldUnlock = false; // Calculated separately
        break;
      case 'century':
        shouldUnlock = false;
        break;
      case 'comeback':
        shouldUnlock = false;
        break;
      case 'scholar':
        shouldUnlock = completions.filter((c) => {
          const habitForCompletion = ([] as any[]).find((hab) => hab.id === c.habit_id);
          return habitForCompletion?.category_id !== null;
        }).length >= 100;
        break;
      case 'iron_will':
        shouldUnlock = completions.filter((c) => {
          const matchingHabit = habits.find((h2) => h2.id === c.habit_id);
          return matchingHabit?.habit_type === 'avoidance';
        }).length >= 100;
        break;
    }

    if (shouldUnlock) {
      unlocked.push(ach.key);
      await supabase.from('user_achievements').insert({
        user_id: userId,
        achievement_key: ach.key,
        earned_at: new Date().toISOString(),
      }).select().single();
      
      // Award XP
      await supabase.from('xp_transactions').insert({
        user_id: userId,
        amount: ach.xp_bonus,
        reason: `achievement_bonus:${ach.key}`,
        habit_completion_id: null,
        created_at: new Date().toISOString(),
      }).select().single();
    }
  }

  return unlocked;
}
