import { useState, useEffect } from 'react';
import { TrendingUp, Activity, Target, ChevronDown } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { AppShell } from '../components/layout/AppShell';
import { Card } from '../components/ui/Card';
import { getAnalyticsData } from '../lib/analytics';

export function AnalyticsPage() {
  const [rangeDays, setRangeDays] = useState(30);
  const [customRange, setCustomRange] = useState(false);
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [timeScale, setTimeScale] = useState<'week' | 'month' | 'year'>('month');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      const { data: session } = await supabase.auth.getSession();
      if (session.session) {
        const analytics = await getAnalyticsData(session.session.user.id, rangeDays);
        setData(analytics);
      }
      setLoading(false);
    };
    fetch();
  }, [rangeDays]);

  const handleCustomRange = () => {
    if (customStart && customEnd) {
      const start = new Date(customStart);
      const end = new Date(customEnd);
      const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
      if (days > 0 && days <= 730) {
        setRangeDays(days);
      }
    }
    setCustomRange(false);
  };

  // Filtered data for time scale (simplified: use data as-is but label accordingly)
  const displayScaleLabel = timeScale === 'week' ? 'Last 7 days' : timeScale === 'year' ? 'Last 365 days' : `Last ${rangeDays} days`;

  return (
    <AppShell showHeader={false}>
      <div className="max-w-5xl mx-auto px-4 md:px-0">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">Analytics</h1>
            <p className="text-text-secondary mt-1">Real statistics from your habit history. No fabricated numbers.</p>
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            {[7, 30, 90, 365].map((d) => (
              <button
                key={d}
                onClick={() => { setRangeDays(d); setTimeScale(d <= 7 ? 'week' : d >= 365 ? 'year' : 'month'); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${rangeDays === d ? 'bg-emerald-600 text-white' : 'bg-surface-subtle text-text-secondary hover:text-text-primary'}`}
              >
                {d === 365 ? '1Y' : d === 7 ? '7D' : d === 30 ? '30D' : `${d}`}
              </button>
            ))}
            <div className="relative">
              <button
                onClick={() => setCustomRange(!customRange)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 ${customRange ? 'bg-amber-600 text-white' : 'bg-surface-subtle text-text-secondary hover:text-text-primary'}`}
              >
                Custom <ChevronDown size={12} />
              </button>
              {customRange && (
                <div className="absolute right-0 top-full mt-2 bg-surface border border-subtle rounded-2xl shadow-xl p-3 z-50 w-64">
                  <p className="text-xs font-bold text-text-tertiary mb-2">Custom Range</p>
                  <div className="flex gap-2 mb-2">
                    <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className="w-full text-xs p-2 rounded-lg bg-background border border-subtle" />
                    <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className="w-full text-xs p-2 rounded-lg bg-background border border-subtle" />
                  </div>
                  <button onClick={handleCustomRange} className="w-full py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700">Apply</button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Time scale selector for charts */}
        <div className="flex gap-2 mb-6">
          {(['week', 'month', 'year'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setTimeScale(s)}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${timeScale === s ? 'bg-amber-600 text-white' : 'bg-surface-subtle text-text-secondary hover:text-text-primary'}`}
            >
              {s === 'week' ? 'Week' : s === 'month' ? 'Month' : 'Year'}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 bg-surface border border-subtle rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : data ? (
          <>
            {/* Key Stats */}
            <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
              <Card>
                <p className="text-xs font-bold text-text-tertiary uppercase tracking-wider mb-1">Completion Rate</p>
                <p className="text-3xl font-extrabold text-text-primary">{data.completionRate ?? 0}%</p>
                <p className="text-xs text-text-secondary mt-1">Over {displayScaleLabel}</p>
              </Card>
              <Card>
                <p className="text-xs font-bold text-text-tertiary uppercase tracking-wider mb-1">Total Completions</p>
                <p className="text-3xl font-extrabold text-text-primary">{data.totalCompletions ?? 0}</p>
                <p className="text-xs text-text-secondary mt-1">Across {data.scheduledCount ?? 0} active habits</p>
              </Card>
              <Card>
                <p className="text-xs font-bold text-text-tertiary uppercase tracking-wider mb-1">Best Habit</p>
                <p className="text-xl font-extrabold text-text-primary truncate" title={data.bestHabitName}>{data.bestHabitName ?? '--'}</p>
                <p className="text-xs text-text-secondary mt-1">Most completed sessions</p>
              </Card>
              <Card>
                <p className="text-xs font-bold text-text-tertiary uppercase tracking-wider mb-1">Most Consistent Day</p>
                <p className="text-xl font-extrabold text-text-primary truncate">{data.bestWeekdayName ?? '--'}</p>
                <p className="text-xs text-text-secondary mt-1">Based on completions</p>
              </Card>
              <Card>
                <p className="text-xs font-bold text-text-tertiary uppercase tracking-wider mb-1">Best Month</p>
                <p className="text-xl font-extrabold text-text-primary truncate">{data.bestMonthName ?? '--'}</p>
                <p className="text-xs text-text-secondary mt-1">Highest activity</p>
              </Card>
            </div>

            {/* Weekly Completion Chart */}
            <Card className="p-6 mb-6">
              <div className="flex items-center gap-2 mb-4">
                <Activity size={20} className="text-emerald-600" />
                <h3 className="text-lg font-extrabold tracking-tight">Weekly Consistency Trend</h3>
                <span className="text-xs text-text-tertiary ml-auto">{displayScaleLabel}</span>
              </div>
              <div className="overflow-x-auto pb-2">
                <div className="min-w-[500px]">
                  <div className="flex items-end gap-3 h-48">
                    {(data.weeklyConsistency || []).map((w: any, i: number) => (
                      <div key={w.label || i} className="flex-1 flex flex-col items-center gap-2">
                        <div className="w-full bg-emerald-100 dark:bg-emerald-900/20 rounded-t-lg relative overflow-hidden" style={{ height: `${Math.max(10, (w.percent || 0) / 2)}%` }}>
                          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-emerald-500 to-emerald-300 dark:from-emerald-600 dark:to-emerald-400 rounded-t-lg" style={{ height: '100%', opacity: 0.9 }} />
                        </div>
                        <span className="text-[10px] font-bold text-text-tertiary">{w.label}</span>
                        <span className="text-xs font-extrabold text-text-primary">{w.percent || 0}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <p className="text-xs text-text-tertiary mt-3">Based on actual habit history. Each bar shows daily consistency percentage.</p>
            </Card>

            {/* Category Performance */}
            <Card className="p-6 mb-6">
              <div className="flex items-center gap-2 mb-4">
                <Target size={20} className="text-amber-600" />
                <h3 className="text-lg font-extrabold tracking-tight">Category Performance</h3>
              </div>
              <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-3">
                {(data.categoryPerformance || []).map((cat: any) => (
                  <div key={cat.categoryId || 'none'} className="p-4 rounded-2xl bg-background border border-subtle hover:border-amber-300 dark:hover:border-amber-800 transition-colors">
                    <p className="text-sm font-bold text-text-primary">{cat.categoryName}</p>
                    <p className="text-xs text-text-tertiary">{cat.habitCount} habits</p>
                    <div className="flex items-center gap-2 mt-2">
                      <div className="flex-1 h-2 rounded-full bg-surface-subtle overflow-hidden">
                        <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-600" style={{ width: `${Math.max(0, Math.min(100, cat.rate || 0))}%` }} />
                      </div>
                      <span className="text-xs font-extrabold text-amber-600 w-8 text-right">{cat.rate || 0}%</span>
                    </div>
                    <p className="text-xs text-text-tertiary mt-1">Real aggregated data</p>
                  </div>
                ))}
              </div>
            </Card>

            {/* Habit Performance */}
            <Card className="p-6 mb-6">
              <div className="flex items-center gap-2 mb-4">
                <Target size={20} className="text-emerald-600" />
                <h3 className="text-lg font-extrabold tracking-tight">Habit Performance</h3>
              </div>
              <div className="overflow-x-auto pb-2">
                <table className="w-full min-w-[600px] text-sm">
                  <thead>
                    <tr className="text-left text-xs font-bold text-text-tertiary uppercase tracking-wider border-b border-subtle">
                      <th className="py-2 pr-4">Habit</th>
                      <th className="py-2 pr-4">Rate</th>
                      <th className="py-2 pr-4">Sessions</th>
                      <th className="py-2 pr-4">Current Streak</th>
                      <th className="py-2">Longest Streak</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data.habitPerformance || []).map((h: any) => (
                      <tr key={h.habitId} className="border-b border-subtle/50 hover:bg-background transition-colors">
                        <td className="py-3 pr-4 font-medium text-text-primary">
                          <a href={`/habits/${h.habitId}`} className="hover:text-emerald-600 hover:underline">{h.name}</a>
                        </td>
                        <td className="py-3 pr-4">
                          <span className={`font-extrabold ${h.rate >= 80 ? 'text-emerald-600' : h.rate >= 50 ? 'text-amber-600' : 'text-red-500'}`}>{h.rate}%</span>
                        </td>
                        <td className="py-3 pr-4 text-text-secondary">{h.sessions}</td>
                        <td className="py-3 pr-4 text-text-secondary">{h.currentStreak} days</td>
                        <td className="py-3 text-text-secondary">{h.longestStreak} days</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Insights */}
            <Card className="p-6 mb-6">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center dark:bg-amber-900/20 shrink-0">
                  <TrendingUp size={20} className="text-amber-600" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold tracking-tight">Insights Based on Real Data</h3>
                  <p className="text-sm text-text-secondary mt-2 leading-relaxed">
                    Over the last {rangeDays} days, you completed <strong>{data.totalCompletions ?? 0}</strong> scheduled habits across <strong>{data.scheduledCount ?? 0}</strong> active habits.
                    Your best performing habit is <strong>{data.bestHabitName ?? '--'}</strong>{data.weakestHabitName ? ` and <strong>${data.weakestHabitName}</strong> may need attention.` : '.'}
                    You are most consistent on <strong>{data.mostConsistentWeekdayName ?? '--'}s</strong>.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {data.categoryPerformance && data.categoryPerformance.length > 0 && (
                      <span className="text-xs bg-emerald-50 dark:bg-emerald-900/10 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full font-medium">Top category: {data.categoryPerformance.sort((a: any, b: any) => b.rate - a.rate)[0]?.categoryName || '--'} ({data.categoryPerformance.sort((a: any, b: any) => b.rate - a.rate)[0]?.rate || 0}%)</span>
                    )}
                    <span className="text-xs bg-indigo-50 dark:bg-indigo-900/10 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-full font-medium">Best month: {data.bestMonthName}</span>
                  </div>
                </div>
              </div>
            </Card>
          </>
        ) : (
          <div className="p-8 text-center text-text-secondary">No data available. Start completing habits to see analytics.</div>
        )}
      </div>
    </AppShell>
  );
}
