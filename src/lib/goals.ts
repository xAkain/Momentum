import type { Goal, Habit } from '../types';
import { habitConsistency } from './streaks';
import { completedDaysFor, type CompletionIndex } from './completions';
import type { DateKey } from './dates';

/** Pure goal progress: average consistency of the linked habits. */
export interface GoalHabitProgress {
  habitId: string;
  name: string;
  rate: number;
  scheduled: number;
  completed: number;
}

export interface GoalProgress {
  progress: number;
  habits: GoalHabitProgress[];
}

export function computeGoalProgress(
  habits: readonly Habit[],
  linkedHabitIds: readonly string[],
  index: CompletionIndex,
  from: DateKey,
  to: DateKey,
): GoalProgress {
  const byId = new Map(habits.map((habit) => [habit.id, habit]));
  const perHabit: GoalHabitProgress[] = [];

  for (const habitId of linkedHabitIds) {
    const habit = byId.get(habitId);
    if (!habit) continue;
    const consistency = habitConsistency(habit, completedDaysFor(habit.id, index), from, to);
    perHabit.push({
      habitId: habit.id,
      name: habit.name,
      rate: consistency.rate,
      scheduled: consistency.scheduled,
      completed: consistency.completed,
    });
  }

  const progress =
    perHabit.length > 0 ? Math.round(perHabit.reduce((sum, item) => sum + item.rate, 0) / perHabit.length) : 0;

  return { progress, habits: perHabit };
}

export interface GoalWithProgress extends Goal {
  linkedHabitIds: string[];
  progress: number;
  habitProgress: GoalHabitProgress[];
}

/** Days used for goal progress ("last 30 days"). */
export const GOAL_WINDOW_DAYS = 30;
