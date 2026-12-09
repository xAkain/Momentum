import type { AchievementDef, Habit, HabitCompletion } from '../types';
import { buildCompletionIndex, completedDaysFor, type CompletionIndex } from './completions';
import { calculateStreak, perfectDayRun } from './streaks';
import type { DateKey } from './dates';

/**
 * Achievement catalogue + progress derivation for the UI.
 *
 * Unlock decisions live in Postgres (`evaluate_achievements`) so they cannot be
 * forged from the browser. Keys here must match the seed in
 * supabase/migrations/0001_init.sql.
 */
export const ACHIEVEMENTS: AchievementDef[] = [
  { key: 'first_step', title: 'First Step', description: 'Complete your first habit.', icon_name: 'sprout', xp_bonus: 50, category: 'milestone' },
  { key: 'seven_day_warrior', title: '7-Day Warrior', description: 'Reach a 7-day streak on any habit.', icon_name: 'flame', xp_bonus: 100, category: 'streak' },
  { key: 'thirty_day_warrior', title: '30-Day Warrior', description: 'Reach a 30-day streak on any habit.', icon_name: 'shield', xp_bonus: 300, category: 'streak' },
  { key: 'perfect_week', title: 'Perfect Week', description: 'Complete every scheduled habit 7 days in a row.', icon_name: 'star', xp_bonus: 200, category: 'consistency' },
  { key: 'century', title: 'Century', description: 'Reach a 100-day streak on any habit.', icon_name: 'trophy', xp_bonus: 500, category: 'streak' },
  { key: 'comeback', title: 'Comeback', description: 'Complete a habit after a break of 3+ days.', icon_name: 'refresh', xp_bonus: 150, category: 'streak' },
  { key: 'scholar', title: 'Scholar', description: 'Complete 100 categorized habit sessions.', icon_name: 'book', xp_bonus: 200, category: 'habit' },
  { key: 'iron_will', title: 'Iron Will', description: 'Maintain an avoidance habit 100 times.', icon_name: 'target', xp_bonus: 200, category: 'habit' },
];

export interface AchievementStats {
  totalCompletions: number;
  bestStreak: number;
  bestPerfectDayRun: number;
  categorizedCompletions: number;
  avoidanceCompletions: number;
  comebackCount: number;
}

export function computeAchievementStats(
  habits: readonly Habit[],
  completions: readonly HabitCompletion[],
  today: DateKey,
  index: CompletionIndex = buildCompletionIndex(completions),
): AchievementStats {
  const habitById = new Map(habits.map((habit) => [habit.id, habit]));

  let bestStreak = 0;
  let comebackCount = 0;

  for (const habit of habits) {
    const days = completedDaysFor(habit.id, index);
    const streak = calculateStreak(habit, days, { today });
    bestStreak = Math.max(bestStreak, streak.longestStreak);

    const sorted = [...days].sort();
    for (let i = 1; i < sorted.length; i += 1) {
      const gap = (new Date(`${sorted[i]}T00:00:00Z`).getTime() - new Date(`${sorted[i - 1]}T00:00:00Z`).getTime()) / 86_400_000;
      if (gap >= 4) comebackCount += 1;
    }
  }

  let categorizedCompletions = 0;
  let avoidanceCompletions = 0;
  for (const completion of completions) {
    const habit = habitById.get(completion.habit_id);
    if (!habit) continue;
    if (habit.category_id) categorizedCompletions += 1;
    if (habit.habit_type === 'avoidance') avoidanceCompletions += 1;
  }

  return {
    totalCompletions: index.size === 0 ? 0 : [...index.values()].reduce((sum, day) => sum + day.size, 0),
    bestStreak,
    bestPerfectDayRun: perfectDayRun(habits, index, today),
    categorizedCompletions,
    avoidanceCompletions,
    comebackCount,
  };
}

export interface AchievementState {
  definition: AchievementDef;
  unlocked: boolean;
  earnedAt?: string;
  progress: { current: number; target: number; label: string } | null;
}

export function achievementStates(
  unlockedKeys: ReadonlyMap<string, string>,
  stats: AchievementStats,
): AchievementState[] {
  return ACHIEVEMENTS.map((definition) => {
    const earnedAt = unlockedKeys.get(definition.key);
    return {
      definition,
      unlocked: Boolean(earnedAt),
      earnedAt,
      progress: progressFor(definition.key, stats),
    };
  });
}

function progressFor(key: string, stats: AchievementStats): AchievementState['progress'] {
  switch (key) {
    case 'first_step':
      return { current: Math.min(1, stats.totalCompletions), target: 1, label: 'completions' };
    case 'seven_day_warrior':
      return { current: Math.min(7, stats.bestStreak), target: 7, label: 'day streak' };
    case 'thirty_day_warrior':
      return { current: Math.min(30, stats.bestStreak), target: 30, label: 'day streak' };
    case 'century':
      return { current: Math.min(100, stats.bestStreak), target: 100, label: 'day streak' };
    case 'perfect_week':
      return { current: Math.min(7, stats.bestPerfectDayRun), target: 7, label: 'perfect days in a row' };
    case 'comeback':
      return { current: Math.min(1, stats.comebackCount), target: 1, label: 'comebacks' };
    case 'scholar':
      return { current: Math.min(100, stats.categorizedCompletions), target: 100, label: 'categorized completions' };
    case 'iron_will':
      return { current: Math.min(100, stats.avoidanceCompletions), target: 100, label: 'avoidance completions' };
    default:
      return null;
  }
}
