-- =============================================================================
-- Momentum — database schema (single source of truth)
-- =============================================================================
-- Apply with the Supabase CLI (`supabase db push`) or paste into the SQL editor.
--
-- Design notes
--  * `habit_completions.completed_on` is the calendar day *in the user's
--    timezone* and is unique per habit. Day bucketing therefore never depends on
--    UTC offsets or the device clock, and a habit cannot be completed twice on
--    the same day.
--  * XP, perfect-day bonuses, streak milestones and achievements are written
--    exclusively here (triggers + SECURITY DEFINER functions). Clients have
--    SELECT-only access to `xp_transactions` and `user_achievements`, so XP
--    cannot be minted from the browser.
--  * Kick-off logic in `handle_new_user` creates the profile/settings rows
--    server-side; the browser must never be responsible for them.
-- =============================================================================

begin;

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- Enums (idempotent)
-- -----------------------------------------------------------------------------
do $$
begin
  create type public.habit_type as enum ('binary', 'numeric', 'target', 'avoidance');
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.schedule_type as enum ('daily', 'weekdays', 'specific_days', 'weekly', 'custom');
exception
  when duplicate_object then null;
end $$;

-- -----------------------------------------------------------------------------
-- Tables
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Friend',
  timezone text not null default 'UTC',
  theme text not null default 'system' check (theme in ('light', 'dark', 'system')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  color_hex text not null default '#10b981',
  icon_name text not null default 'circle',
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  description text,
  category_id uuid references public.categories (id) on delete set null,
  habit_type public.habit_type not null default 'binary',
  schedule_type public.schedule_type not null default 'daily',
  days_of_week smallint[] not null default '{0,1,2,3,4,5,6}',
  times_per_week smallint not null default 7 check (times_per_week between 1 and 7),
  target_value integer not null default 1 check (target_value >= 1),
  target_unit text not null default 'units',
  base_xp integer not null default 10 check (base_xp >= 0),
  is_active boolean not null default true,
  rest_days smallint[] not null default '{}',
  freeze_uses_remaining integer not null default 3 check (freeze_uses_remaining >= 0),
  icon_name text not null default 'circle',
  notes text,
  reminder_hour smallint not null default 8 check (reminder_hour between 0 and 23),
  reminder_enabled boolean not null default false,
  start_date date not null default current_date,
  is_paused boolean not null default false,
  sort_order integer not null default 0,
  color_hex text not null default '#10b981',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists habits_user_active_idx on public.habits (user_id, is_active, sort_order);

create table if not exists public.habit_completions (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid not null references public.habits (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  completed_on date not null,
  completed_at timestamptz not null default now(),
  value integer not null default 1,
  source text not null default 'manual' check (source in ('manual', 'import', 'recovery')),
  notes text,
  created_at timestamptz not null default now()
);

-- Upgrade path for databases created before `completed_on` existed.
alter table public.habit_completions add column if not exists completed_on date;
update public.habit_completions
   set completed_on = (completed_at at time zone 'utc')::date
 where completed_on is null;
alter table public.habit_completions alter column completed_on set not null;

-- Collapse accidental duplicates before enforcing one row per habit per day.
delete from public.habit_completions older
 using public.habit_completions newer
 where older.habit_id = newer.habit_id
   and older.completed_on = newer.completed_on
   and older.ctid > newer.ctid;

create unique index if not exists habit_completions_habit_day_key
  on public.habit_completions (habit_id, completed_on);
create index if not exists habit_completions_user_day_idx
  on public.habit_completions (user_id, completed_on);

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  description text,
  target_date date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.goal_habits (
  goal_id uuid not null references public.goals (id) on delete cascade,
  habit_id uuid not null references public.habits (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (goal_id, habit_id)
);

create table if not exists public.achievements (
  key text primary key,
  title text not null,
  description text not null,
  icon_name text not null default 'trophy',
  xp_bonus integer not null default 0,
  category text not null default 'streak'
);

create table if not exists public.user_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  achievement_key text not null references public.achievements (key) on delete cascade,
  earned_at timestamptz not null default now(),
  unique (user_id, achievement_key)
);

create table if not exists public.xp_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  habit_completion_id uuid references public.habit_completions (id) on delete set null,
  amount integer not null,
  reason text not null,
  earned_on date not null default current_date,
  created_at timestamptz not null default now()
);

alter table public.xp_transactions add column if not exists earned_on date;
update public.xp_transactions
   set earned_on = (created_at at time zone 'utc')::date
 where earned_on is null;
alter table public.xp_transactions alter column earned_on set not null;

-- Idempotency: one transaction per user per logical event
-- ("completion:<uuid>", "perfect_day:<date>", "milestone:<habit>:<n>",
-- "achievement:<key>").
create unique index if not exists xp_transactions_user_reason_key
  on public.xp_transactions (user_id, reason);
create index if not exists xp_transactions_user_earned_idx
  on public.xp_transactions (user_id, earned_on);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  body text not null,
  type text not null default 'system',
  read_at timestamptz,
  action_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  notification_email boolean not null default true,
  notification_reminder_hour smallint not null default 20 check (notification_reminder_hour between 0 and 23),
  reminder_timezone text not null default 'UTC',
  weekly_review_day smallint not null default 0 check (weekly_review_day between 0 and 6),
  reduced_motion boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Read-only aggregate used by the dashboard (security_invoker keeps RLS active).
create or replace view public.user_xp_totals
with (security_invoker = true) as
select user_id,
       sum(amount)::int as total_xp,
       max(created_at) as last_earned_at
  from public.xp_transactions
 group by user_id;

-- -----------------------------------------------------------------------------
-- Achievements catalogue (must match src/lib/achievements.ts)
-- -----------------------------------------------------------------------------
insert into public.achievements (key, title, description, icon_name, xp_bonus, category) values
  ('first_step',          'First Step',        'Complete your first habit.',                                'sprout',  50,  'milestone'),
  ('seven_day_warrior',   '7-Day Warrior',     'Reach a 7-day streak on any habit.',                        'flame',   100, 'streak'),
  ('thirty_day_warrior',  '30-Day Warrior',    'Reach a 30-day streak on any habit.',                       'shield',  300, 'streak'),
  ('perfect_week',        'Perfect Week',      'Complete every scheduled habit 7 days in a row.',           'star',    200, 'consistency'),
  ('century',             'Century',           'Reach a 100-day streak on any habit.',                      'trophy',  500, 'streak'),
  ('comeback',            'Comeback',          'Complete a habit after a break of 3+ days.',                'refresh', 150, 'streak'),
  ('scholar',             'Scholar',           'Complete 100 categorized habit sessions.',                  'book',    200, 'habit'),
  ('iron_will',           'Iron Will',         'Maintain an avoidance habit 100 times.',                    'target',  200, 'habit')
on conflict (key) do update
  set title = excluded.title,
      description = excluded.description,
      icon_name = excluded.icon_name,
      xp_bonus = excluded.xp_bonus,
      category = excluded.category;

-- -----------------------------------------------------------------------------
-- Helpers
-- -----------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Mirrors isScheduledOn() in src/lib/schedule.ts.
-- Weekly-quota habits intentionally return false: they are measured per week,
-- not as a daily obligation.
create or replace function public.habit_is_scheduled(h public.habits, p_date date)
returns boolean
language sql
immutable
as $$
  select coalesce(h.is_active, false)
     and not coalesce(h.is_paused, false)
     and (h.start_date is null or p_date >= h.start_date)
     and h.schedule_type <> 'weekly'
     and not (extract(dow from p_date)::int = any (coalesce(h.rest_days, '{}'::smallint[])))
     and case h.schedule_type
           when 'daily' then true
           when 'weekdays' then extract(dow from p_date)::int between 1 and 5
           when 'specific_days' then extract(dow from p_date)::int = any (coalesce(h.days_of_week, '{}'::smallint[]))
           when 'custom' then extract(dow from p_date)::int = any (coalesce(h.days_of_week, '{}'::smallint[]))
           else false
         end;
$$;

-- Current + longest streak using only scheduled days, with "an unfinished today
-- never breaks a streak" semantics. Mirrors calculateStreak() in the client.
create or replace function public.habit_streak_summary(
  p_habit_id uuid,
  p_today date,
  out current_streak int,
  out longest_streak int
)
language plpgsql
stable
set search_path = public
as $$
declare
  h public.habits;
  d date;
  run int := 0;
  i int;
begin
  current_streak := 0;
  longest_streak := 0;

  select * into h from public.habits where id = p_habit_id;
  if not found then
    return;
  end if;
  if h.schedule_type = 'weekly' then
    return;
  end if;

  -- Longest run across the last year.
  for i in reverse 365 .. 0 loop
    d := p_today - i;
    if not public.habit_is_scheduled(h, d) then
      continue;
    end if;
    if exists (select 1 from public.habit_completions c where c.habit_id = h.id and c.completed_on = d) then
      run := run + 1;
      if run > longest_streak then
        longest_streak := run;
      end if;
    elsif d <> p_today then
      run := 0;
    end if;
  end loop;

  -- Current run, walking backwards from today.
  run := 0;
  for i in 0 .. 365 loop
    d := p_today - i;
    if not public.habit_is_scheduled(h, d) then
      continue;
    end if;
    if exists (select 1 from public.habit_completions c where c.habit_id = h.id and c.completed_on = d) then
      run := run + 1;
    elsif d = p_today then
      continue;
    else
      exit;
    end if;
  end loop;
  current_streak := run;
end;
$$;

-- -----------------------------------------------------------------------------
-- New-user bootstrap (profile + settings)
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, timezone)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), split_part(coalesce(new.email, ''), '@', 1), 'Friend'),
    coalesce(nullif(new.raw_user_meta_data ->> 'timezone', ''), 'UTC')
  )
  on conflict (id) do nothing;

  insert into public.settings (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill accounts that predate the trigger.
insert into public.profiles (id, display_name, timezone, theme)
select u.id,
       coalesce(nullif(u.raw_user_meta_data ->> 'display_name', ''), split_part(coalesce(u.email, ''), '@', 1), 'Friend'),
       'UTC',
       'system'
  from auth.users u
 where not exists (select 1 from public.profiles p where p.id = u.id)
on conflict (id) do nothing;

insert into public.settings (user_id)
select p.id from public.profiles p
 where not exists (select 1 from public.settings s where s.user_id = p.id)
on conflict (user_id) do nothing;

-- -----------------------------------------------------------------------------
-- XP awarding (server-side only)
-- -----------------------------------------------------------------------------
create or replace function public.award_completion_xp()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_base_xp integer;
  v_scheduled int;
  v_completed int;
begin
  select base_xp into v_base_xp from public.habits where id = new.habit_id;
  if v_base_xp is null then
    return new;
  end if;

  -- The reason is keyed by habit + day (not by completion row id) so undoing and
  -- redoing the same day can never mint a second base-XP transaction.
  insert into public.xp_transactions (user_id, habit_completion_id, amount, reason, earned_on)
  values (
    new.user_id,
    new.id,
    v_base_xp,
    'completion:' || new.habit_id::text || ':' || new.completed_on::text,
    new.completed_on
  )
  on conflict (user_id, reason) do nothing;

  -- Perfect day: every habit scheduled that day is completed.
  select count(*) into v_scheduled
    from public.habits h
   where h.user_id = new.user_id
     and public.habit_is_scheduled(h, new.completed_on);

  if v_scheduled > 0 then
    select count(*) into v_completed
      from public.habits h
      join public.habit_completions c
        on c.habit_id = h.id
       and c.completed_on = new.completed_on
     where h.user_id = new.user_id
       and public.habit_is_scheduled(h, new.completed_on);

    if v_completed >= v_scheduled then
      insert into public.xp_transactions (user_id, amount, reason, earned_on)
      values (new.user_id, 50, 'perfect_day:' || new.completed_on::text, new.completed_on)
      on conflict (user_id, reason) do nothing;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists award_completion_xp on public.habit_completions;
create trigger award_completion_xp
  after insert or update of value on public.habit_completions
  for each row execute function public.award_completion_xp();

-- Removing a completion (the UI's undo) must also take its XP back, otherwise
-- "complete → undo → complete" would farm base XP and leave phantom totals.
create or replace function public.revoke_completion_xp()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_scheduled int;
  v_completed int;
  v_perfect_reason text := 'perfect_day:' || old.completed_on::text;
begin
  delete from public.xp_transactions
   where user_id = old.user_id
     and reason = 'completion:' || old.habit_id::text || ':' || old.completed_on::text;

  select count(*) into v_scheduled
    from public.habits h
   where h.user_id = old.user_id
     and public.habit_is_scheduled(h, old.completed_on);

  if v_scheduled = 0 then
    delete from public.xp_transactions where user_id = old.user_id and reason = v_perfect_reason;
    return old;
  end if;

  select count(*) into v_completed
    from public.habits h
    join public.habit_completions c
      on c.habit_id = h.id
     and c.completed_on = old.completed_on
   where h.user_id = old.user_id
     and public.habit_is_scheduled(h, old.completed_on);

  if v_completed < v_scheduled then
    delete from public.xp_transactions where user_id = old.user_id and reason = v_perfect_reason;
  end if;

  return old;
end;
$$;

drop trigger if exists revoke_completion_xp on public.habit_completions;
create trigger revoke_completion_xp
  after delete on public.habit_completions
  for each row execute function public.revoke_completion_xp();

-- -----------------------------------------------------------------------------
-- Achievements + streak milestones (server-side evaluation)
-- -----------------------------------------------------------------------------
create or replace function public.evaluate_achievements(p_today date default null)
returns text[]
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_today date := coalesce(p_today, current_date);
  v_new text[] := '{}';
  v_total int := 0;
  v_best int := 0;
  v_perfect int := 0;
  v_scholar int := 0;
  v_iron int := 0;
  v_comeback boolean := false;
  v_habit record;
  v_cur int;
  v_long int;
  v_milestone int;
  v_bonus int;
  rec record;
begin
  if v_user is null then
    raise exception 'evaluate_achievements requires an authenticated user';
  end if;

  select count(*) into v_total
    from public.habit_completions
   where user_id = v_user;

  for v_habit in
    select id from public.habits where user_id = v_user and is_active
  loop
    select s.current_streak, s.longest_streak
      into v_cur, v_long
      from public.habit_streak_summary(v_habit.id, v_today) s;

    if coalesce(v_long, 0) > v_best then
      v_best := v_long;
    end if;

    foreach v_milestone in array array[7, 30, 100, 365] loop
      if coalesce(v_long, 0) >= v_milestone then
        v_bonus := case v_milestone when 7 then 100 when 30 then 500 when 100 then 1000 else 2000 end;
        insert into public.xp_transactions (user_id, amount, reason, earned_on)
        values (v_user, v_bonus, 'milestone:' || v_habit.id::text || ':' || v_milestone::text, v_today)
        on conflict (user_id, reason) do nothing;
      end if;
    end loop;
  end loop;

  -- Longest run of consecutive perfect days (gap-and-islands on the dates).
  with perfect_days as (
    select distinct earned_on as d
      from public.xp_transactions
     where user_id = v_user
       and reason like 'perfect_day:%'
  ),
  grouped as (
    select d, d - (row_number() over (order by d))::int as grp
      from perfect_days
  )
  select coalesce(max(cnt), 0) into v_perfect
    from (select count(*) as cnt from grouped group by grp) runs;

  -- Completions returning after a 3+ day break.
  with days as (
    select distinct habit_id, completed_on
      from public.habit_completions
     where user_id = v_user
  ),
  gaps as (
    select completed_on,
           lag(completed_on) over (partition by habit_id order by completed_on) as previous
      from days
  )
  select exists (
    select 1 from gaps where previous is not null and completed_on - previous >= 4
  ) into v_comeback;

  select count(*) into v_scholar
    from public.habit_completions c
    join public.habits h on h.id = c.habit_id
   where c.user_id = v_user
     and h.category_id is not null;

  select count(*) into v_iron
    from public.habit_completions c
    join public.habits h on h.id = c.habit_id
   where c.user_id = v_user
     and h.habit_type = 'avoidance';

  for rec in
    select *
      from (values
        ('first_step', v_total >= 1),
        ('seven_day_warrior', v_best >= 7),
        ('thirty_day_warrior', v_best >= 30),
        ('century', v_best >= 100),
        ('perfect_week', v_perfect >= 7),
        ('comeback', v_comeback),
        ('scholar', v_scholar >= 100),
        ('iron_will', v_iron >= 100)
      ) as t(key, earned)
  loop
    if rec.earned then
      insert into public.user_achievements (user_id, achievement_key, earned_at)
      values (v_user, rec.key, now())
      on conflict (user_id, achievement_key) do nothing;

      if found then
        v_new := array_append(v_new, rec.key);
        insert into public.xp_transactions (user_id, amount, reason, earned_on)
        select v_user, a.xp_bonus, 'achievement:' || rec.key, v_today
          from public.achievements a
         where a.key = rec.key
        on conflict (user_id, reason) do nothing;
      end if;
    end if;
  end loop;

  return v_new;
end;
$$;

-- -----------------------------------------------------------------------------
-- updated_at triggers
-- -----------------------------------------------------------------------------
drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists habits_touch_updated_at on public.habits;
create trigger habits_touch_updated_at before update on public.habits
  for each row execute function public.touch_updated_at();

drop trigger if exists goals_touch_updated_at on public.goals;
create trigger goals_touch_updated_at before update on public.goals
  for each row execute function public.touch_updated_at();

drop trigger if exists settings_touch_updated_at on public.settings;
create trigger settings_touch_updated_at before update on public.settings
  for each row execute function public.touch_updated_at();

-- -----------------------------------------------------------------------------
-- Row level security
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.habits enable row level security;
alter table public.habit_completions enable row level security;
alter table public.goals enable row level security;
alter table public.goal_habits enable row level security;
alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;
alter table public.xp_transactions enable row level security;
alter table public.notifications enable row level security;
alter table public.settings enable row level security;

drop policy if exists "profiles_own" on public.profiles;
create policy "profiles_own" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "categories_own" on public.categories;
create policy "categories_own" on public.categories
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "habits_own" on public.habits;
create policy "habits_own" on public.habits
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "completions_own" on public.habit_completions;
create policy "completions_own" on public.habit_completions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "goals_own" on public.goals;
create policy "goals_own" on public.goals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "goal_habits_own" on public.goal_habits;
create policy "goal_habits_own" on public.goal_habits
  for all
  using (exists (select 1 from public.goals g where g.id = goal_habits.goal_id and g.user_id = auth.uid()))
  with check (
    exists (select 1 from public.goals g where g.id = goal_habits.goal_id and g.user_id = auth.uid())
    and exists (select 1 from public.habits h where h.id = goal_habits.habit_id and h.user_id = auth.uid())
  );

drop policy if exists "achievements_read" on public.achievements;
create policy "achievements_read" on public.achievements
  for select using (true);

-- XP and achievements are read-only for clients: they are written by the
-- SECURITY DEFINER functions above.
drop policy if exists "xp_read_own" on public.xp_transactions;
create policy "xp_read_own" on public.xp_transactions
  for select using (auth.uid() = user_id);

drop policy if exists "user_achievements_read_own" on public.user_achievements;
create policy "user_achievements_read_own" on public.user_achievements
  for select using (auth.uid() = user_id);

drop policy if exists "notifications_own" on public.notifications;
create policy "notifications_own" on public.notifications
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "settings_own" on public.settings;
create policy "settings_own" on public.settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- Grants (defence in depth on top of RLS)
--
-- RLS only filters rows; it does not grant table privileges. Supabase projects
-- are not guaranteed to apply their default table grants to objects created
-- from the SQL editor, so every privilege the client needs is explicit here.
-- Without these, queries fail with "permission denied for table categories".
-- -----------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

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

-- User-owned tables: normal DML is safe because every policy is scoped to
-- auth.uid() (or through an owned goal).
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

-- Achievements and XP records are read-only for clients. The security_invoker
-- view also requires SELECT on its base table.
grant select on public.achievements to anon, authenticated;
grant select on public.xp_transactions, public.user_achievements to authenticated;
grant select on public.user_xp_totals to authenticated;
grant execute on function public.evaluate_achievements(date) to authenticated;

-- XP and achievements are written only by SECURITY DEFINER triggers/functions.
revoke insert, update, delete, truncate on
  public.achievements,
  public.user_achievements,
  public.xp_transactions,
  public.user_xp_totals
  from anon, authenticated;

commit;
