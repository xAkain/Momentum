import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Flame, Plus, Sparkles, Target, TrendingUp, Zap } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { HabitCard } from '../components/HabitCard';
import { XPProgress } from '../components/XPProgress';
import { MilestoneToast } from '../components/MilestoneToast';
import { useAuth } from '../context/AuthContext';
import { useHabitData } from '../hooks/useHabitData';
import { addDays, lastNDays, toDateKey } from '../lib/dates';
import { calculateDailyConsistency, calculateStreak, perfectDayRun } from '../lib/streaks';
import { completedDaysFor } from '../lib/completions';
import { isScheduledOn, isWeeklyQuota, weeklyProgress } from '../lib/schedule';
import { getUserTotalXP, getXPForDay } from '../lib/xp';
import { computeAnalytics } from '../lib/analytics';
import { buildInsights } from '../lib/insights';
import { computeGoalProgress, GOAL_WINDOW_DAYS } from '../lib/goals';
import { ACHIEVEMENTS } from '../lib/achievements';
import { supabase } from '../lib/supabase';
import type { Goal } from '../types';

export function DashboardPage() {
  const { user, profile, today, timeZone } = useAuth();
  const { habits, completions, index, loading, error, reload } = useHabitData({ rangeDays: 371, activeOnly: true });

  const [totalXP, setTotalXP] = useState(0);
  const [xpToday, setXpToday] = useState(0);
  const [goals, setGoals] = useState<(Goal & { linkedHabitIds: string[] })[]>([]);
  const [unlockedToast, setUnlockedToast] = useState<string | null>(null);

  const loadXP = useCallback(async () => {
    if (!user) return;
    const [total, todayXP] = await Promise.all([getUserTotalXP(user.id), getXPForDay(user.id, today)]);
    setTotalXP(total);
    setXpToday(todayXP);
  }, [user, today]);

  useEffect(() => {
    void loadXP();
  }, [loadXP]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    const load = async () => {
      const { data } = await supabase
        .from('goals')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(2);
      const goalRows = (data ?? []) as Goal[];
      if (goalRows.length === 0) {
        if (active) setGoals([]);
        return;
      }
      const { data: links } = await supabase
        .from('goal_habits')
        .select('goal_id, habit_id')
        .in('goal_id', goalRows.map((goal) => goal.id));
      const byGoal = new Map<string, string[]>();
      for (const link of links ?? []) {
        const list = byGoal.get(link.goal_id) ?? [];
        list.push(link.habit_id);
        byGoal.set(link.goal_id, list);
      }
      if (active) setGoals(goalRows.map((goal) => ({ ...goal, linkedHabitIds: byGoal.get(goal.id) ?? [] })));
    };
    void load();
    return () => {
      active = false;
    };
  }, [user]);

  const refresh = useCallback(async () => {
    await reload();
    await loadXP();
  }, [reload, loadXP]);

  const dueToday = useMemo(() => habits.filter((habit) => isScheduledOn(habit, today)), [habits, today]);
  const completedToday = useMemo(() => new Set(index.get(today)?.keys() ?? []), [index, today]);
  const todayStats = calculateDailyConsistency(habits, completedToday, today);

  const bestStreak = useMemo(() => {
    let best = { value: 0, unit: 'day' as 'day' | 'week', habit: '' };
    for (const habit of habits) {
      const streak = calculateStreak(habit, completedDaysFor(habit.id, index), { today });
      if (streak.currentStreak > best.value) {
        best = { value: streak.currentStreak, unit: streak.unit, habit: habit.name };
      }
    }
    return best;
  }, [habits, index, today]);

  const analytics = useMemo(
    () => computeAnalytics({ habits, completions, rangeDays: 7, today }),
    [habits, completions, today],
  );
  const insight = useMemo(() => buildInsights(analytics)[0] ?? null, [analytics]);

  const weeklyBars = useMemo(() => {
    const days = lastNDays(7, today);
    return days.map((day) => {
      const completedIds = new Set(index.get(day)?.keys() ?? []);
      const consistency = calculateDailyConsistency(habits, completedIds, day);
      return {
        day,
        label: new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`)),
        percent: consistency.consistencyPercent,
        scheduled: consistency.scheduledCount,
      };
    });
  }, [habits, index, today]);

  const perfectRun = useMemo(() => perfectDayRun(habits, index, today), [habits, index, today]);

  const goalCards = useMemo(() => {
    const from = addDays(today, -(GOAL_WINDOW_DAYS - 1));
    return goals.map((goal) => {
      const result = computeGoalProgress(habits, goal.linkedHabitIds, index, from, today);
      return { goal, ...result };
    });
  }, [goals, habits, index, today]);

  const weeklyHabits = habits.filter((habit) => isWeeklyQuota(habit) && !dueToday.includes(habit));

  const greeting = useMemo(() => {
    const hour = Number(
      new Intl.DateTimeFormat('en-US', { hour: 'numeric', hour12: false, timeZone }).format(new Date()),
    );
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  }, [timeZone]);

  const handleUnlocked = (keys: string[]) => {
    const definition = ACHIEVEMENTS.find((achievement) => achievement.key === keys[0]);
    if (definition) setUnlockedToast(`${definition.title} — ${definition.description}`);
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl">
        {unlockedToast && (
          <MilestoneToast
            title="Achievement unlocked"
            message={unlockedToast}
            onClose={() => setUnlockedToast(null)}
          />
        )}

        <div className="mb-8">
          <h1 className="mb-2 text-3xl font-extrabold tracking-tight md:text-5xl">
            {greeting}, {profile?.display_name?.split(' ')[0] ?? 'friend'}
          </h1>
          <p className="text-lg text-text-secondary">
            {dueToday.length === 0
              ? 'Nothing is scheduled today. Rest is part of the plan.'
              : `${todayStats.completedCount} of ${todayStats.scheduledCount} done today.`}
          </p>
        </div>

        <div className="mb-8">
          <XPProgress totalXP={totalXP} />
        </div>

        <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Card className="flex flex-col justify-center">
            <div className="mb-1 flex items-center gap-2 text-amber-500">
              <Flame size={18} strokeWidth={2.5} aria-hidden />
              <span className="text-xs font-bold uppercase tracking-wider text-text-tertiary">Streak</span>
            </div>
            <p className="text-2xl font-extrabold tracking-tight text-text-primary md:text-3xl">
              {bestStreak.value} {bestStreak.value === 1 ? bestStreak.unit : `${bestStreak.unit}s`}
            </p>
            <p className="truncate text-xs text-text-tertiary">{bestStreak.habit || 'No streaks yet'}</p>
          </Card>
          <Card className="flex flex-col justify-center">
            <p className="mb-1 text-xs font-bold uppercase tracking-wider text-text-tertiary">XP today</p>
            <p className="text-2xl font-extrabold tracking-tight text-text-primary md:text-3xl">{xpToday}</p>
            <p className="text-xs text-text-tertiary">{totalXP} XP total</p>
          </Card>
          <Card className="flex flex-col justify-center">
            <p className="mb-1 text-xs font-bold uppercase tracking-wider text-text-tertiary">Consistency</p>
            <p className="text-2xl font-extrabold tracking-tight text-text-primary md:text-3xl">
              {todayStats.scheduledCount > 0 ? `${todayStats.consistencyPercent}%` : '—'}
            </p>
            <p className="text-xs text-text-tertiary">
              {todayStats.isPerfect ? 'Perfect day' : `${perfectRun} perfect in a row`}
            </p>
          </Card>
          <Card className="flex flex-col justify-center">
            <p className="mb-1 text-xs font-bold uppercase tracking-wider text-text-tertiary">Last 7 days</p>
            <p className="text-2xl font-extrabold tracking-tight text-text-primary md:text-3xl">
              {analytics.completionRate}%
            </p>
            <p className="text-xs text-text-tertiary">
              {analytics.perfectDays} perfect {analytics.perfectDays === 1 ? 'day' : 'days'}
            </p>
          </Card>
        </div>

        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-extrabold tracking-tight md:text-2xl">Today's habits</h2>
          <Link to="/habits?new=1">
            <Button variant="primary" size="sm" className="gap-1.5">
              <Plus size={16} strokeWidth={2.5} aria-hidden /> New
            </Button>
          </Link>
        </div>

        {error && (
          <Card className="mb-4 border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-900/10">
            <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">
              {error}
            </p>
            <Button variant="outline" size="sm" className="mt-2" onClick={refresh}>
              Retry
            </Button>
          </Card>
        )}

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[1, 2].map((key) => (
              <div key={key} className="h-40 animate-pulse rounded-2xl border border-subtle bg-surface" />
            ))}
          </div>
        ) : habits.length === 0 ? (
          <div className="rounded-3xl border border-subtle bg-surface p-10 text-center shadow-sm md:p-14">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-900/20">
              <Sparkles size={28} className="text-emerald-600" strokeWidth={2} aria-hidden />
            </div>
            <h3 className="mb-3 text-2xl font-extrabold tracking-tight md:text-3xl">Your momentum starts here</h3>
            <p className="mx-auto mb-8 max-w-md leading-relaxed text-text-secondary">
              Create your first habit and start building consistency. Every completion earns real XP.
            </p>
            <Link to="/habits?new=1">
              <Button variant="primary" size="lg" className="gap-2">
                Create your first habit <Plus size={18} aria-hidden />
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {dueToday.map((habit) => {
              const streak = calculateStreak(habit, completedDaysFor(habit.id, index), { today });
              const quota = isWeeklyQuota(habit)
                ? weeklyProgress(habit, completedDaysFor(habit.id, index), today).completed
                : undefined;
              return (
                <HabitCard
                  key={habit.id}
                  habit={habit}
                  completion={index.get(today)?.get(habit.id)}
                  streak={streak.currentStreak}
                  streakUnit={streak.unit}
                  weeklyCompleted={quota}
                  onChanged={refresh}
                  onUnlocked={handleUnlocked}
                />
              );
            })}

            {dueToday.length === 0 && (
              <Card className="md:col-span-2">
                <p className="text-sm text-text-secondary">
                  No scheduled habits today. You can still log a weekly habit or rest — both keep momentum.
                </p>
              </Card>
            )}
          </div>
        )}

        {weeklyHabits.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wider text-text-tertiary">
              Weekly quotas
            </h2>
            <div className="grid gap-3 md:grid-cols-2">
              {weeklyHabits.map((habit) => {
                const days = completedDaysFor(habit.id, index);
                const quota = weeklyProgress(habit, days, today);
                const streak = calculateStreak(habit, days, { today });
                return (
                  <HabitCard
                    key={habit.id}
                    habit={habit}
                    completion={index.get(today)?.get(habit.id)}
                    streak={streak.currentStreak}
                    streakUnit={streak.unit}
                    weeklyCompleted={quota.completed}
                    onChanged={refresh}
                    onUnlocked={handleUnlocked}
                  />
                );
              })}
            </div>
          </section>
        )}

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold tracking-tight">Last 7 days</h3>
              <Badge variant="info">This week</Badge>
            </div>
            <div className="flex h-32 items-end gap-3" role="img" aria-label="Consistency for the last seven days">
              {weeklyBars.map((bar) => (
                <div key={bar.day} className="flex flex-1 flex-col items-center gap-2">
                  <div className="relative w-full overflow-hidden rounded-t-md bg-emerald-100 dark:bg-emerald-900/20" style={{ height: '100%' }}>
                    <div
                      className="absolute bottom-0 left-0 right-0 rounded-t-md bg-gradient-to-t from-emerald-500 to-emerald-300 dark:from-emerald-600 dark:to-emerald-400"
                      style={{ height: `${Math.max(2, bar.percent)}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-medium text-text-tertiary">{bar.label}</span>
                  <span className="sr-only">
                    {bar.scheduled} scheduled, {bar.percent}% completed
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-4 flex items-center gap-2 text-xs text-text-secondary">
              <TrendingUp size={14} className="text-emerald-500" aria-hidden />
              Percentage of scheduled habits completed each day.
            </p>
          </Card>

          <Card>
            <h3 className="mb-3 text-base font-extrabold tracking-tight">Key insight</h3>
            {insight ? (
              <p className="text-sm leading-relaxed text-text-secondary">{insight.insight}</p>
            ) : (
              <p className="text-sm text-text-secondary">Complete a few habits to unlock insights.</p>
            )}
            <Link to="/weekly-review" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:underline">
              Open weekly review <ArrowRight size={12} aria-hidden />
            </Link>
          </Card>
        </div>

        <div className="mt-4">
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-extrabold tracking-tight">
                <Target size={16} className="text-indigo-500" aria-hidden /> Goals
              </h3>
              <Link to="/goals" className="text-xs font-semibold text-emerald-600 hover:underline">
                View all
              </Link>
            </div>
            {goalCards.length === 0 ? (
              <p className="text-sm text-text-secondary">
                No goals yet. Link habits to a goal to track how daily actions add up.
              </p>
            ) : (
              <ul className="space-y-3">
                {goalCards.map(({ goal, progress, habits: linked }) => (
                  <li key={goal.id} className="rounded-xl border border-subtle bg-background p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-bold text-text-tertiary">{goal.title}</p>
                      <span className="text-sm font-extrabold text-text-primary">{progress}%</span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-subtle">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <p className="mt-1 text-xs text-text-tertiary">
                      {linked.length > 0 ? `${linked.length} linked habits · 30-day consistency` : 'No habits linked yet'}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {goals.length > 0 && goalCards.every((card) => card.habits.length === 0) && (
          <p className="mt-3 text-xs text-text-tertiary">
            Tip: open a goal and link habits to see real progress here.
          </p>
        )}

        <p className="mt-6 flex items-center gap-1.5 text-xs text-text-tertiary">
          <Zap size={12} aria-hidden /> Streaks and XP are calculated from {toDateKey(new Date(), timeZone)} in{' '}
          {timeZone}.
        </p>
      </div>
    </AppShell>
  );
}
