-- =============================================================================
-- Momentum — repair missing table grants on existing databases
-- =============================================================================
-- RLS only filters rows; it does not grant table privileges. Databases created
-- before this migration could show "permission denied for table categories"
-- because the `authenticated` role had no SELECT/INSERT privileges on tables
-- created from the Supabase SQL editor.
--
-- This migration is self-contained and safe to re-run. It does not change any
-- row-level security policy: clients still see and modify only their own rows,
-- while XP and achievements remain write-protected.
-- =============================================================================

begin;

grant usage on schema public to anon, authenticated;

-- Anonymous callers do not need access to account data or XP views.
revoke all on
  public.profiles,
  public.categories,
  public.habits,
  public.habit_completions,
  public.goals,
  public.goal_habits,
  public.achievements,
  public.user_achievements,
  public.xp_transactions,
  public.notifications,
  public.settings,
  public.user_xp_totals
  from anon;

-- The app reads and writes these tables through RLS policies scoped to
-- auth.uid() (goal_habits is scoped through an owned goal).
grant select, insert, update, delete on
  public.profiles,
  public.categories,
  public.habits,
  public.habit_completions,
  public.goals,
  public.goal_habits,
  public.notifications,
  public.settings
  to authenticated;

-- Achievements and XP are read-only for clients. The security_invoker view
-- also needs SELECT on its underlying xp_transactions table.
grant select on public.achievements to anon, authenticated;
grant select on public.xp_transactions, public.user_achievements to authenticated;
grant select on public.user_xp_totals to authenticated;
grant execute on function public.evaluate_achievements(date) to authenticated;

-- Only SECURITY DEFINER triggers/functions may award XP or unlock achievements.
revoke insert, update, delete, truncate on
  public.achievements,
  public.user_achievements,
  public.xp_transactions,
  public.user_xp_totals
  from anon, authenticated;

commit;
