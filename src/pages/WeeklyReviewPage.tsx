import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Sparkles, TrendingDown, TrendingUp } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { useHabitData } from '../hooks/useHabitData';
import { addDays } from '../lib/dates';
import { computeAnalytics } from '../lib/analytics';
import { buildInsights } from '../lib/insights';
import { getXPForRange } from '../lib/xp';
import { useEffect, useState } from 'react';

export function WeeklyReviewPage() {
  const { user, today } = useAuth();
  const { habits, completions, index, loading, error } = useHabitData({ rangeDays: 371 });
  const [weeklyXP, setWeeklyXP] = useState<number | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    getXPForRange(user.id, addDays(today, -6), today).then((xp) => {
      if (active) setWeeklyXP(xp);
    });
    return () => {
      active = false;
    };
  }, [user, today]);

  // Both windows are computed from the same in-memory data: no extra queries.
  const current = useMemo(
    () => computeAnalytics({ habits, completions, rangeDays: 7, today }),
    [habits, completions, today],
  );
  const previous = useMemo(
    () => computeAnalytics({ habits, completions, rangeDays: 7, today: addDays(today, -7) }),
    [habits, completions, today],
  );
  const insights = useMemo(() => buildInsights(current), [current]);

  const change = current.completionRate - previous.completionRate;
  const attention =
    [...current.habitPerformance].filter((habit) => habit.scheduled > 0).sort((a, b) => a.rate - b.rate)[0] ?? null;

  return (
    <AppShell showHeader={false}>
      <div className="mx-auto max-w-3xl px-4 md:px-0">
        <h1 className="mb-2 text-3xl font-extrabold tracking-tight md:text-4xl">Weekly review</h1>
        <p className="mb-6 text-text-secondary">
          Last 7 days compared with the 7 days before — calculated from your own history.
        </p>

        {error && (
          <Card className="mb-4 border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-900/10">
            <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">
              {error}
            </p>
          </Card>
        )}

        {loading ? (
          <div className="h-64 animate-pulse rounded-3xl border border-subtle bg-surface" />
        ) : (
          <Card className="p-6">
            <h2 className="mb-4 text-xl font-extrabold tracking-tight">Your week</h2>

            <div className="mb-6 grid gap-4 md:grid-cols-4">
              <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-900/20">
                <p className="text-xs font-bold uppercase tracking-wider text-text-tertiary">Completion</p>
                <p className="text-2xl font-extrabold text-text-primary">{current.completionRate}%</p>
                <p className="mt-1 text-xs text-text-secondary">{current.scheduledOpportunities} scheduled</p>
              </div>
              <div className="rounded-xl border border-amber-100 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-900/10">
                <p className="text-xs font-bold uppercase tracking-wider text-text-tertiary">XP earned</p>
                <p className="text-2xl font-extrabold text-text-primary">{weeklyXP ?? '—'}</p>
                <p className="mt-1 text-xs text-text-secondary">Recorded transactions</p>
              </div>
              <div className="rounded-xl border border-indigo-100 bg-indigo-50 p-4 dark:border-indigo-900 dark:bg-indigo-900/10">
                <p className="text-xs font-bold uppercase tracking-wider text-text-tertiary">Perfect days</p>
                <p className="text-2xl font-extrabold text-text-primary">{current.perfectDays}</p>
                <p className="mt-1 text-xs text-text-secondary">All due habits done</p>
              </div>
              <div className="rounded-xl border border-violet-100 bg-violet-50 p-4 dark:border-violet-900 dark:bg-violet-900/10">
                <p className="text-xs font-bold uppercase tracking-wider text-text-tertiary">Best habit</p>
                <p className="truncate text-lg font-extrabold text-text-primary" title={current.bestHabitName ?? undefined}>
                  {current.bestHabitName ?? '—'}
                </p>
                <p className="mt-1 text-xs text-text-secondary">Highest completion rate</p>
              </div>
            </div>

            <div className="mb-6 rounded-2xl border border-subtle bg-background p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-text-tertiary">vs. previous week</p>
                  <p className="mt-1 text-sm text-text-secondary">
                    {previous.scheduledOpportunities > 0
                      ? `${previous.completionRate}% → ${current.completionRate}%`
                      : 'No scheduled habits last week'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {change > 0 ? (
                    <TrendingUp size={20} className="text-emerald-600" aria-hidden />
                  ) : change < 0 ? (
                    <TrendingDown size={20} className="text-red-500" aria-hidden />
                  ) : (
                    <Minus size={20} className="text-text-tertiary" aria-hidden />
                  )}
                  <span
                    className={`text-2xl font-extrabold ${
                      change > 0 ? 'text-emerald-600' : change < 0 ? 'text-red-500' : 'text-text-secondary'
                    }`}
                  >
                    {change > 0 ? '+' : ''}
                    {change}%
                  </span>
                </div>
              </div>
            </div>

            {attention ? (
              <div className="mb-6 rounded-2xl border border-amber-100 bg-amber-50/40 p-4 dark:border-amber-900 dark:bg-amber-900/5">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-amber-600">Needs attention</p>
                <div className="flex items-center justify-between">
                  <Link to={`/habits/${attention.habitId}`} className="text-base font-extrabold text-text-primary hover:underline">
                    {attention.name}
                  </Link>
                  <span className="text-sm font-bold text-amber-600">{attention.rate}% this week</span>
                </div>
                <p className="mt-1 text-xs text-text-secondary">
                  {attention.completed} of {attention.scheduled} scheduled sessions completed.
                </p>
              </div>
            ) : (
              <div className="mb-6 rounded-2xl border border-subtle bg-background p-4 text-sm text-text-secondary">
                Nothing was scheduled this week.{' '}
                <Link to="/habits?new=1" className="font-semibold text-emerald-600 hover:underline">
                  Create a habit
                </Link>{' '}
                to start a review.
              </div>
            )}

            <div className="border-t border-subtle pt-5">
              <h3 className="mb-3 text-sm font-bold tracking-tight">Insights</h3>
              <ul className="space-y-2">
                {insights.map((insight) => (
                  <li
                    key={insight.sourceData}
                    className="flex items-start gap-3 rounded-xl border border-subtle bg-background p-3"
                  >
                    <Sparkles size={16} className="mt-0.5 shrink-0 text-emerald-500" aria-hidden />
                    <p className="text-sm leading-relaxed text-text-secondary">{insight.insight}</p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <Link to="/analytics">
                <Button variant="outline" size="sm">
                  Open analytics
                </Button>
              </Link>
              <Link to="/dashboard">
                <Button variant="ghost" size="sm">
                  Back to dashboard
                </Button>
              </Link>
            </div>
            <p className="mt-3 text-xs text-text-tertiary">
              Based on {index.size} tracked {index.size === 1 ? 'day' : 'days'} of history.
            </p>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
