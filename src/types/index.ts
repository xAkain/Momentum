/**
 * Domain types mirroring the Postgres schema in `supabase/migrations`.
 *
 * Naming note: a habit record is `Habit`; the *kind* of habit is `HabitKind`.
 * (Previously the record type and the enum were both called `HabitType`.)
 */

export type HabitKind = 'binary' | 'numeric' | 'target' | 'avoidance';
export type ScheduleKind = 'daily' | 'weekdays' | 'specific_days' | 'weekly' | 'custom';
export type CompletionSource = 'manual' | 'import' | 'recovery';
export type ThemePreference = 'light' | 'dark' | 'system';

export interface Profile {
  id: string;
  display_name: string;
  timezone: string;
  theme: ThemePreference;
  created_at: string;
  updated_at?: string;
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
  color_hex: string;
  icon_name: string;
  created_at: string;
}

export interface Habit {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  category_id: string | null;
  habit_type: HabitKind;
  schedule_type: ScheduleKind;
  days_of_week: number[];
  times_per_week: number;
  target_value: number;
  target_unit: string;
  base_xp: number;
  is_active: boolean;
  rest_days: number[];
  freeze_uses_remaining: number;
  icon_name: string;
  notes: string | null;
  reminder_hour: number;
  reminder_enabled: boolean;
  start_date: string;
  is_paused: boolean;
  sort_order: number;
  color_hex: string;
  created_at: string;
  updated_at: string;
}

export interface HabitCompletion {
  id: string;
  habit_id: string;
  user_id: string;
  /** Calendar day in the user's timezone. Unique per habit. */
  completed_on: string;
  completed_at: string;
  value: number;
  source: CompletionSource;
  notes: string | null;
  created_at: string;
}

export interface Goal {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  target_date: string | null;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

export interface AchievementDef {
  key: string;
  title: string;
  description: string;
  icon_name: string;
  xp_bonus: number;
  category: string;
}

export interface UserAchievement {
  id: string;
  user_id: string;
  achievement_key: string;
  earned_at: string;
}

export interface XPTransaction {
  id: string;
  user_id: string;
  habit_completion_id: string | null;
  amount: number;
  reason: string;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  title: string;
  body: string;
  type: string;
  read_at: string | null;
  action_url: string | null;
  created_at: string;
}
