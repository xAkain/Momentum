import { useEffect, useMemo, useState } from 'react';
import { Activity, CalendarRange, Flame, Target, TrendingUp } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Card } from '../components/ui/Card';
import { useAuth } from '../context/AuthContext';
import { getAnalyticsData, type AnalyticsData } from '../lib/analytics';
import { formatDateKey } from '../lib/dates';

const RANGE_OPTIONS = [
  { label: '7D', days: 7 },
  { label: '30D', days: 30 },
  { label: '90D', days: 90 },
  { label: '1Y', days: 365 },
];

export function AnalyticsPage() {
  const { user, today } = useAuth();
  const [rangeDays, setRangeDays] = useState(30);
  const [customRange, setCustomRange] = useState(false);
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoading(true);
    setError(null);
    getAnalyticsData(user.id, rangeDays, today).then((result) => {
      if (!active) return;
      if (result.error) setError(result.error);
      setData(result.data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [user, rangeDays, today]);

  const applyCustomRange = () => {
    if (!customStart || !customEnd) {
      setCustomRange(false);
      return;
    }
    const start = new Date(`${customStart}T00:00:00Z`);
    const end = new Date(`${customEnd}T00:00:00Z`);
    const days = Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
    if (Number.isFinite(days) && days >= 1 && days <= 730) {
      setRangeDays(days);
      setCustomRange(false);
    }
  };

  const rangeLabel = useMemo(() => {
    if (!data) return `Last ${rangeDays} days`;
    if (rangeDays === 1) return formatDateKey(data.to, { month: 'short', day: 'numeric' });
    return `${formatDateKey(data.from, { month: 'short', day: 'numeric' })} – ${formatDateKey(data.to, { month: 'short', day: 'numeric' })}`;
  }, [data, rangeDays]);

  return (
    <AppShell showHeader={false}>
      <div className="mx-auto max-w-5xl px-4 md:px-0">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">Analytics</h1>
            <p className="mt-1 text-text-secondary">
              Every number here is calculated from your own completions and schedule.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {RANGE_OPTIONS.map((option) => (
              <button
                key={option.days}
                type="button"
                onClick={() => setRangeDays(option.days)}
                aria-pressed={rangeDays === option.days}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  rangeDays === option.days
                    ? 'bg-emerald-600 text-white'
                    : 'bg-surface-subtle text-text-secondary hover:text-text-primary'
                }`}
              >
                {option.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setCustomRange(!customRange)}
              aria-expanded={customRange}
              className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                customRange ? 'bg-amber-600 text-white' : 'bg-surface-subtle text-text-secondary hover:text-text-primary'
              }`}
            >
              <CalendarRange size={12} aria-hidden /> Custom
            </button>
          </div>
        </div>

        {customRange && (
          <Card className="mb-6">
            <p className="mb-2 text-xs font-bold text-text-tertiary">Custom range</p>
            <div className="flex flex-wrap items-end gap-2">
              <div>
                <label htmlFor="range-start" className="mb-1 block text-xs text-text-secondary">
                  From
                </label>
                <input
                  id="range-start"
                  type="date"
                  value={customStart}
                  max={today}
                  onChange={(event) => setCustomStart(event.target.value)}
                  className="rounded-lg border border-subtle bg-background p-2 text-xs"
                />
              </div>
              <div>
                <label htmlFor="range-end" className="mb-1 block text-xs text-text-secondary">
                  To
                </label>
                <input
                  id="range-end"
                  type="date"
                  value={customEnd}
                  max={today}
                  onChange={(event) => setCustomEnd(event.target.value)}
                  className="rounded-lg border border-subtle bg-background p-2 text-xs"
                />
              </div>
              <button
                type="button"
                onClick={applyCustomRange}
                className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                Apply
              </button>
              <p className="text-xs text-text-tertiary">Up to 730 days</p>
            </div>
          </Card>
        )}

        {error && (
          <Card className="mb-6 border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-900/10">
            <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">
              {error}
            </p>
          </Card>
        )}

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((key) => (
              <div key={key} className="h-28 animate-pulse rounded-2xl border border-subtle bg-surface" />
            ))}
          </div>
        ) : !data ? (
          <Card className="p-10 text-center">
            <p className="text-sm text-text-secondary">No analytics available yet.</p>
          </Card>
        ) : data.scheduledOpportunities === 0 ? (
          <Card className="p-10 text-center">
            <h2 className="mb-2 text-xl font-extrabold tracking-tight">Nothing scheduled in this range</h2>
            <p className="text-sm text-text-secondary">
              Create a habit with a schedule to start seeing completion rates and trends.
            </p>
          </Card>
        ) : (
          <>
            <div className="mb-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Card>
                <p className="mb-1 text-xs font-bold uppercase tracking-wider text-text-tertiary">Completion rate</p>
                <p className="text-3xl font-extrabold text-text-primary">{data.completionRate}%</p>
                <p className="mt-1 text-xs text-text-secondary">
                  {data.scheduledOpportunities} scheduled · {rangeLabel}
                </p>
              </Card>
              <Card>
                <p className="mb-1 text-xs font-bold uppercase tracking-wider text-text-tertiary">Completions</p>
                <p className="text-3xl font-extrabold text-text-primary">{data.totalCompletions}</p>
                <p className="mt-1 text-xs text-text-secondary">
                  {data.activeDays} active {data.activeDays === 1 ? 'day' : 'days'}
                </p>
              </Card>
              <Card>
                <p className="mb-1 text-xs font-bold uppercase tracking-wider text-text-tertiary">Perfect days</p>
                <p className="text-3xl font-extrabold text-text-primary">{data.perfectDays}</p>
                <p className="mt-1 text-xs text-text-secondary">Every scheduled habit done</p>
              </Card>
              <Card>
                <p className="mb-1 text-xs font-bold uppercase tracking-wider text-text-tertiary">Best month</p>
                <p className="truncate text-xl font-extrabold text-text-primary">{data.bestMonthName ?? '—'}</p>
                <p className="mt-1 text-xs text-text-secondary">Last 12 months of history</p>
              </Card>
            </div>

            <Card className="mb-6 p-6">
              <div className="mb-4 flex items-center gap-2">
                <Activity size={20} className="text-emerald-600" aria-hidden />
                <h2 className="text-lg font-extrabold tracking-tight">Consistency by weekday</h2>
                <span className="ml-auto text-xs text-text-tertiary">{rangeLabel}</span>
              </div>
              <div className="space-y-2">
                {data.weekdayConsistency.map((day) => (
                  <div key={day.weekday} className="flex items-center gap-3">
                    <span className="w-9 text-xs font-semibold text-text-secondary">{day.label.slice(0, 3)}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-subtle">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600"
                        style={{ width: `${day.percent}%` }}
                      />
                    </div>
                    <span className="w-24 text-right text-xs text-text-tertiary">
                      {day.scheduled > 0 ? `${day.completed}/${day.scheduled} · ${day.percent}%` : 'no data'}
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs text-text-tertiary">
                Share of scheduled daily habits completed on each weekday.
              </p>
            </Card>

            <Card className="mb-6 p-6">
              <div className="mb-4 flex items-center gap-2">
                <TrendingUp size={20} className="text-emerald-600" aria-hidden />
                <h2 className="text-lg font-extrabold tracking-tight">Weekly trend</h2>
              </div>
              <div className="flex h-40 items-end gap-2 overflow-x-auto pb-2" role="img" aria-label="Weekly completion rate">
                {data.weeklyTrend.map((week) => (
                  <div key={week.weekStart} className="flex min-w-[36px] flex-1 flex-col items-center gap-1">
                    <div className="flex w-full flex-1 items-end">
                      <div
                        className="w-full rounded-t-md bg-gradient-to-t from-emerald-500 to-emerald-300 dark:from-emerald-600 dark:to-emerald-400"
                        style={{ height: `${Math.max(3, week.percent)}%` }}
                        title={`${week.label}: ${week.percent}%`}
                      />
                    </div>
                    <span className="text-[10px] text-text-tertiary">{week.label}</span>
                    <span className="text-[10px] font-bold text-text-primary">{week.percent}%</span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs text-text-tertiary">Weekly obligations met, including weekly quotas.</p>
            </Card>

            <Card className="mb-6 p-6">
              <h2 className="mb-4 flex items-center gap-2 text-lg font-extrabold tracking-tight">
                <Target size={20} className="text-indigo-500" aria-hidden /> Habit performance
              </h2>
              {data.habitPerformance.length === 0 ? (
                <p className="text-sm text-text-secondary">No active habits.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <caption className="sr-only">Completion rate and streaks per habit</caption>
                    <thead>
                      <tr className="text-xs uppercase tracking-wider text-text-tertiary">
                        <th scope="col" className="pb-2 font-bold">Habit</th>
                        <th scope="col" className="pb-2 text-right font-bold">Rate</th>
                        <th scope="col" className="pb-2 text-right font-bold">Due</th>
                        <th scope="col" className="pb-2 text-right font-bold">Done</th>
                        <th scope="col" className="pb-2 text-right font-bold">Streak</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.habitPerformance.map((habit) => (
                        <tr key={habit.habitId} className="border-t border-subtle">
                          <td className="py-2 pr-3">
                            <span className="block truncate font-semibold text-text-primary">{habit.name}</span>
                          </td>
                          <td className="py-2 text-right font-bold text-text-primary">{habit.rate}%</td>
                          <td className="py-2 text-right text-text-secondary">{habit.scheduled}</td>
                          <td className="py-2 text-right text-text-secondary">{habit.completed}</td>
                          <td className="py-2 text-right text-text-secondary">
                            <span className="inline-flex items-center gap-1">
                              <Flame size={12} className="text-amber-500" aria-hidden />
                              {habit.currentStreak}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>

            {data.categoryPerformance.length > 1 && (
              <Card className="p-6">
                <h2 className="mb-4 text-lg font-extrabold tracking-tight">By category</h2>
                <div className="space-y-2">
                  {data.categoryPerformance.map((category) => (
                    <div key={category.categoryId ?? 'none'} className="flex items-center gap-3">
                      <span className="w-32 truncate text-xs font-semibold text-text-secondary">
                        {category.categoryName}
                      </span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-subtle">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-indigo-600"
                          style={{ width: `${category.rate}%` }}
                        />
                      </div>
                      <span className="w-20 text-right text-xs text-text-tertiary">{category.rate}%</span>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
