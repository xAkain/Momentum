import { useState, useEffect, useMemo } from 'react';
import { Sparkles, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { getAnalyticsData } from '../lib/analytics';
import { generateInsights } from '../lib/insights';
import { calculateStreak } from '../lib/streaks';
import { AppShell } from '../components/layout/AppShell';
import { Card } from '../components/ui/Card';

export function WeeklyReviewPage() {
  const [insights, setInsights] = useState<{ insight: string; sourceData: string }[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [prevAnalytics, setPrevAnalytics] = useState<any>(null);
  const [weeklyXP, setWeeklyXP] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      const { data: session } = await supabase.auth.getSession();
      if (!session.session) {
        setLoading(false);
        return;
      }

      // Current week analytics (last 7 days)
      const current = await getAnalyticsData(session.session.user.id, 7);
      setAnalytics(current);

      // Previous week analytics (8-14 days ago)
      const now = new Date();
      const prevEnd = new Date(now);
      prevEnd.setDate(now.getDate() - 7);
      const prevStart = new Date(prevEnd);
      prevStart.setDate(prevEnd.getDate() - 7);
      const { data: prevHabits } = await supabase.from('habits').select('*').eq('user_id', session.session.user.id).eq('is_active', true);
      const { data: prevCompletions } = await supabase.from('habit_completions').select('*').eq('user_id', session.session.user.id).gte('completed_at', prevStart.toISOString()).lte('completed_at', prevEnd.toISOString());

      const prevData = {
        totalCompletions: prevCompletions?.length || 0,
        scheduledCount: prevHabits?.length || 0,
        completionRate: prevHabits?.length ? Math.round(((prevCompletions?.length || 0) / (prevHabits.length * 7)) * 100) : 0,
        bestHabitName: '--',
        bestWeekdayName: '--',
      };
      setPrevAnalytics(prevData);

      // Weekly XP (last 7 days aggregated)
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      const { data: xpTransactions } = await supabase.from('xp_transactions').select('amount').eq('user_id', session.session.user.id).gte('created_at', sevenDaysAgo.toISOString());
      const totalWeekly = xpTransactions ? xpTransactions.reduce((sum: number, tx: any) => sum + (tx.amount || 0), 0) : 0;
      setWeeklyXP(totalWeekly);

      // Current streak from habits
      const { data: habitsData } = await supabase.from('habits').select('*').eq('user_id', session.session.user.id).eq('is_active', true);
      const habitsList = habitsData || [];
      let maxCurrentStreak = 0;
      for (const h of habitsList) {
        const { data: comps } = await supabase.from('habit_completions').select('*').eq('habit_id', h.id).gte('completed_at', new Date(new Date().setDate(new Date().getDate() - 30)).toISOString());
        if (h) {
          const streakResult = calculateStreak(h, comps || []);
          if (streakResult.currentStreak > maxCurrentStreak) maxCurrentStreak = streakResult.currentStreak;
        }
      }
      setCurrentStreak(maxCurrentStreak);

      const insightsData = await generateInsights(session.session.user.id);
      setInsights(insightsData);
      setLoading(false);
    };
    fetch();
  }, []);

  const comparisonChange = useMemo(() => {
    if (!analytics || !prevAnalytics) return 0;
    return analytics.completionRate - prevAnalytics.completionRate;
  }, [analytics, prevAnalytics]);

  const needsAttention = analytics?.weakestHabitName && analytics.weakestHabitName !== '--' ? analytics.weakestHabitName : analytics?.bestHabitName && analytics.bestHabitName !== '--' ? analytics.bestHabitName : '--';
  const attentionRate = analytics?.habitPerformance?.sort((a: any, b: any) => a.rate - b.rate)[0]?.rate ?? 0;

  return (
    <AppShell showHeader={false}>
      <div className="max-w-3xl mx-auto px-4 md:px-0">
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-2">Weekly Review</h1>
        <p className="text-text-secondary mb-6">A summary of your real progress. Updated from your actual habit history.</p>

        {loading ? (
          <div className="h-64 bg-surface border border-subtle rounded-3xl animate-pulse" />
        ) : (
          <>
            <Card className="p-6 mb-6">
              <h2 className="text-xl font-extrabold tracking-tight mb-4">Your Week</h2>
              <div className="grid md:grid-cols-4 gap-4 mb-6">
                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-900">
                  <p className="text-xs font-bold text-text-tertiary uppercase tracking-wider">Completion</p>
                  <p className="text-2xl font-extrabold text-text-primary">{analytics?.completionRate ?? 0}%</p>
                  <p className="text-xs text-text-secondary mt-1">Scheduled habits completed</p>
                </div>
                <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-900/20">
                  <p className="text-xs font-bold text-text-tertiary uppercase tracking-wider">XP Earned</p>
                  <p className="text-2xl font-extrabold text-text-primary">{weeklyXP}</p>
                  <p className="text-xs text-text-secondary mt-1">Real transactions</p>
                </div>
                <div className="p-4 rounded-xl bg-indigo-50 dark:bg-indigo-900/10 border border-indigo-100 dark:border-indigo-900/20">
                  <p className="text-xs font-bold text-text-tertiary uppercase tracking-wider">Current Streak</p>
                  <p className="text-2xl font-extrabold text-text-primary">{currentStreak} days</p>
                  <p className="text-xs text-text-secondary mt-1">Across active habits</p>
                </div>
                <div className="p-4 rounded-xl bg-violet-50 dark:bg-violet-900/10 border border-violet-100 dark:border-violet-900/20">
                  <p className="text-xs font-bold text-text-tertiary uppercase tracking-wider">Best Habit</p>
                  <p className="text-lg font-extrabold text-text-primary truncate" title={analytics?.bestHabitName}>{analytics?.bestHabitName || '--'}</p>
                  <p className="text-xs text-text-secondary mt-1">Most completed sessions</p>
                </div>
              </div>

              {/* Comparison */}
              <div className="mb-6 p-4 rounded-2xl bg-background border border-subtle">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-text-tertiary uppercase tracking-wider">Compared to Last Week</p>
                    <p className="text-sm text-text-secondary mt-1">Completion rate change based on historical data</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {comparisonChange > 0 ? (
                      <TrendingUp size={20} className="text-emerald-600" />
                    ) : comparisonChange < 0 ? (
                      <TrendingDown size={20} className="text-red-500" />
                    ) : (
                      <Minus size={20} className="text-text-tertiary" />
                    )}
                    <span className={`text-2xl font-extrabold ${comparisonChange > 0 ? 'text-emerald-600' : comparisonChange < 0 ? 'text-red-500' : 'text-text-secondary'}`}>
                      {comparisonChange > 0 ? '+' : ''}{comparisonChange}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Needs Attention */}
              <div className="mb-6 p-4 rounded-2xl bg-amber-50/30 dark:bg-amber-900/5 border border-amber-100 dark:border-amber-900">
                <p className="text-xs font-bold text-amber-600 uppercase tracking-wider mb-2">Needs Attention</p>
                <div className="flex items-center justify-between">
                  <span className="text-base font-extrabold text-text-primary">{needsAttention}</span>
                  <span className="text-sm font-bold text-amber-600">{attentionRate}% rate</span>
                </div>
                <p className="text-xs text-text-secondary mt-1">Based on the weakest performing active habit this week.</p>
              </div>

              {/* Insights */}
              <div className="border-t border-subtle pt-5">
                <h3 className="text-sm font-bold tracking-tight mb-3">Insights</h3>
                <div className="space-y-2">
                  {insights.map((ins, i) => (
                    <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-background border border-subtle">
                      <Sparkles size={16} className="text-emerald-500 shrink-0 mt-0.5" />
                      <p className="text-sm text-text-secondary leading-relaxed">{ins.insight}</p>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}
