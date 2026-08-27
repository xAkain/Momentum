-- Momentum Database Schema (Supabase / PostgreSQL)
-- Source of truth: habit_completions. Streaks are derived/cached.

CREATE TYPE habit_type AS ENUM ('binary', 'numeric', 'target', 'avoidance');
CREATE TYPE schedule_type AS ENUM ('daily', 'weekdays', 'specific_days', 'weekly', 'custom');

CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  theme TEXT DEFAULT 'system' CHECK (theme IN ('light', 'dark', 'system')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  color_hex TEXT DEFAULT '#10b981',
  icon_name TEXT DEFAULT 'circle',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE habits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  habit_type habit_type NOT NULL DEFAULT 'binary',
  schedule_type schedule_type NOT NULL DEFAULT 'daily',
  days_of_week INTEGER[] DEFAULT ARRAY[0,1,2,3,4,5,6]::INTEGER[],
  times_per_week INTEGER DEFAULT 7,
  target_value INTEGER DEFAULT 1,
  target_unit TEXT DEFAULT 'units',
  base_xp INTEGER DEFAULT 10,
  is_active BOOLEAN DEFAULT true,
  rest_days INTEGER[] DEFAULT '{}',
  freeze_uses_remaining INTEGER DEFAULT 3,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE habit_completions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  habit_id UUID REFERENCES habits(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  completed_at TIMESTAMPTZ NOT NULL,
  value INTEGER DEFAULT 1,
  source TEXT DEFAULT 'manual' CHECK (source IN ('manual', 'import', 'recovery')),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_completions_habit_date ON habit_completions (habit_id, completed_at);
CREATE INDEX idx_completions_user_date ON habit_completions (user_id, completed_at);

CREATE TABLE goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  target_date DATE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE goal_habits (
  goal_id UUID REFERENCES goals(id) ON DELETE CASCADE NOT NULL,
  habit_id UUID REFERENCES habits(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (goal_id, habit_id)
);

CREATE TABLE achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  icon_name TEXT DEFAULT 'trophy',
  xp_bonus INTEGER DEFAULT 0,
  category TEXT DEFAULT 'streak'
);

CREATE TABLE user_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  achievement_key TEXT REFERENCES achievements(key) ON DELETE CASCADE NOT NULL,
  earned_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (user_id, achievement_key)
);

CREATE TABLE xp_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  habit_completion_id UUID REFERENCES habit_completions(id) ON DELETE SET NULL,
  amount INTEGER NOT NULL,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_xp_user_created ON xp_transactions (user_id, created_at);

CREATE TABLE streaks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  habit_id UUID REFERENCES habits(id) ON DELETE CASCADE NOT NULL,
  current_streak INTEGER DEFAULT 0,
  longest_streak INTEGER DEFAULT 0,
  last_completed_date DATE,
  freeze_uses_remaining INTEGER DEFAULT 3,
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (user_id, habit_id)
);

CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  type TEXT DEFAULT 'system',
  read_at TIMESTAMPTZ,
  action_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  notification_email BOOLEAN DEFAULT true,
  notification_reminder_hour INTEGER DEFAULT 20,
  reminder_timezone TEXT DEFAULT 'UTC',
  weekly_review_day INTEGER DEFAULT 0,
  reduced_motion BOOLEAN DEFAULT false,
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (user_id)
);

-- RLS Policies (enable on each table)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE habit_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Profiles: users access own" ON profiles FOR ALL USING (auth.uid() = id);
CREATE POLICY "Categories: users access own" ON categories FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Habits: users access own" ON habits FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Completions: users access own" ON habit_completions FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Goals: users access own" ON goals FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Goal habits: users access own" ON goal_habits FOR ALL USING (auth.uid() IN (SELECT user_id FROM goals WHERE id = goal_id));
CREATE POLICY "Achievements: public read, user write" ON achievements FOR SELECT USING (true); FOR INSERT WITH CHECK (false);
CREATE POLICY "User achievements: users access own" ON user_achievements FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "XP: users access own" ON xp_transactions FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Streaks: users access own" ON streaks FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Notifications: users access own" ON notifications FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Settings: users access own" ON settings FOR ALL USING (auth.uid() = user_id);

-- Phase 2A additions
ALTER TABLE habits ADD COLUMN IF NOT EXISTS icon_name TEXT DEFAULT 'circle';
ALTER TABLE habits ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE habits ADD COLUMN IF NOT EXISTS reminder_hour INTEGER DEFAULT 8;
ALTER TABLE habits ADD COLUMN IF NOT EXISTS reminder_enabled BOOLEAN DEFAULT false;
ALTER TABLE habits ADD COLUMN IF NOT EXISTS start_date DATE DEFAULT CURRENT_DATE;
ALTER TABLE habits ADD COLUMN IF NOT EXISTS is_paused BOOLEAN DEFAULT false;
ALTER TABLE habits ADD COLUMN IF NOT EXISTS sort_order INTEGER DEFAULT 0;
ALTER TABLE habits ADD COLUMN IF NOT EXISTS color_hex TEXT DEFAULT '#10b981';

ALTER TABLE habit_completions ADD COLUMN IF NOT EXISTS notes TEXT;
