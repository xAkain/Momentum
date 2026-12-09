import type { Habit, HabitCompletion, Goal, Category } from '../../types';
import type { DateKey } from '../dates';

export function makeHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'habit-1',
    user_id: 'user-1',
    name: 'Read',
    description: null,
    category_id: null,
    habit_type: 'binary',
    schedule_type: 'daily',
    days_of_week: [0, 1, 2, 3, 4, 5, 6],
    times_per_week: 7,
    target_value: 1,
    target_unit: 'times',
    base_xp: 10,
    is_active: true,
    rest_days: [],
    freeze_uses_remaining: 3,
    icon_name: 'circle',
    notes: null,
    reminder_hour: 8,
    reminder_enabled: false,
    start_date: '2020-01-01',
    is_paused: false,
    sort_order: 0,
    color_hex: '#10b981',
    created_at: '2020-01-01T00:00:00.000Z',
    updated_at: '2020-01-01T00:00:00.000Z',
    ...overrides,
  };
}

export function makeCompletion(
  habitId: string,
  date: DateKey,
  overrides: Partial<HabitCompletion> = {},
): HabitCompletion {
  return {
    id: `completion-${habitId}-${date}`,
    habit_id: habitId,
    user_id: 'user-1',
    completed_on: date,
    completed_at: `${date}T09:00:00.000Z`,
    value: 1,
    source: 'manual',
    notes: null,
    created_at: `${date}T09:00:00.000Z`,
    ...overrides,
  };
}

export function completionsFor(habitId: string, dates: DateKey[]): HabitCompletion[] {
  return dates.map((date) => makeCompletion(habitId, date));
}

export function makeGoal(overrides: Partial<Goal> = {}): Goal {
  return {
    id: 'goal-1',
    user_id: 'user-1',
    title: 'Ship a side project',
    description: null,
    target_date: null,
    is_active: true,
    created_at: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

export function makeCategory(overrides: Partial<Category> = {}): Category {
  return {
    id: 'category-1',
    user_id: 'user-1',
    name: 'Study',
    color_hex: '#10b981',
    icon_name: 'book',
    created_at: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}
