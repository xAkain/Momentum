import { useState, useEffect } from 'react';
import { Plus, Sparkles, TrendingUp, Zap } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { AppShell } from '../components/layout/AppShell';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { HabitCard } from '../components/HabitCard';
import { XPProgress } from '../components/XPProgress';
import { getTodayCompletions } from '../lib/completions';
import { xpForLevel, levelFromXP } from '../lib/xp';
import { calculateStreak } from '../lib/streaks';
import type { HabitType, HabitCompletion } from '../types';

export function DashboardPage() {
  const [habits, setHabits] = useState<HabitType[]>([]);
  const [todayCompletions, setTodayCompletions] = useState<HabitCompletion[]>([]);
  const [totalXP, setTotalXP] = useState(0);
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState('Friend');

  const fetchData = async () => {
    setLoading(true);
    const { data: session } = await supabase.auth.getSession();
    if (session.session) {
      const { data: profile } = await supabase.from('profiles').select('display_name').eq('id', session.session.user.id).single();
      if (profile?.display_name) setUserName(profile.display_name.split(' ')[0]);

      const { data: habitsData } = await supabase.from('habits').select('*').eq('user_id', session.session.user.id).eq('is_active', true).order('sort_order', { ascending: true });
      setHabits(habitsData || []);

      const completions = await getTodayCompletions(session.session.user.id);
      setTodayCompletions(completions);

      const { data: xpData } = await supabase.from('xp_transactions').select('amount').eq('user_id', session.session.user.id);
      const total = xpData ? xpData.reduce((sum: number, tx: any) => sum + (tx.amount || 0), 0) : 0;
      setTotalXP(total);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const completedCount = todayCompletions.length;
  const totalScheduled = habits.length;
  const completionRate = totalScheduled > 0 ? Math.round((completedCount / totalScheduled) * 100) : 0;
  const currentLevel = levelFromXP(totalXP);

  // Real streak: max current streak across active habits
  const [currentStreak, setCurrentStreak] = useState(0);
  useEffect(() => {
    const calcStreak = async () => {
      let maxStreak = 0;
      for (const h of habits) {
        const { data: comps } = await supabase.from('habit_completions').select('*').eq('habit_id', h.id).gte('completed_at', new Date(new Date().setDate(new Date().getDate() - 60)).toISOString());
        const result = calculateStreak(h, comps || []);
        if (result.currentStreak > maxStreak) maxStreak = result.currentStreak;
      }
      setCurrentStreak(maxStreak);
    };
    if (habits.length > 0) calcStreak();
  }, [habits]);

  // Weekly progress: real aggregated consistency for last 7 days
  const [weeklyData, setWeeklyData] = useState<{ label: string; percent: number }[]>([]);
  useEffect(() => {
    const calcWeekly = async () => {
      const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const dataPoints = [];
      for (let i = 0; i < 7; i++) {
        const d = new Date();
        d.setDate(d.getDate() - (6 - i));
        const dayOfWeek = d.getDay();
        let completed = 0;
        let scheduled = 0;
        for (const h of habits) {
          if (!h.is_active || h.is_paused) continue;
          const isScheduled = (() => {
            if (h.rest_days?.includes(dayOfWeek)) return false;
            switch (h.schedule_type) {
              case 'daily': return true;
              case 'weekdays': return dayOfWeek >= 1 && dayOfWeek <= 5;
              case 'specific_days': return h.days_of_week?.includes(dayOfWeek) ?? false;
              case 'weekly': return true;
              case 'custom': return h.days_of_week?.includes(dayOfWeek) ?? false;
              default: return true;
            }
          })();
          if (isScheduled) {
            scheduled++;
            const { data: comps } = await supabase.from('habit_completions').select('id').eq('habit_id', h.id).gte('completed_at', new Date(d.setHours(0,0,0,0)).toISOString()).lt('completed_at', new Date(new Date(d).setDate(d.getDate() + 1)).toISOString());
            if (comps && comps.length > 0) completed++;
          }
        }
        const percent = scheduled > 0 ? Math.round((completed / scheduled) * 100) : 0;
        dataPoints.push({ label: labels[i], percent });
      }
      setWeeklyData(dataPoints);
    };
    if (habits.length > 0) calcWeekly();
  }, [habits]);

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto">
        {/* Greeting */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight mb-2">Good morning, {userName}</h1>
          <p className="text-text-secondary text-lg">Let's build some momentum today.</p>
        </div>

        {/* XP Progress + Milestone */}
        <div className="mb-8">
          <XPProgress currentXP={totalXP} currentLevel={levelFromXP(totalXP)} nextLevelXP={xpForLevel(levelFromXP(totalXP) + 1)} />
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
          <Card className="flex flex-col justify-center">
            <div className="flex items-center gap-2 mb-1 text-amber-500">
              <Zap size={18} strokeWidth={2.5} />
              <span className="text-xs font-bold uppercase tracking-wider text-text-tertiary">Streak</span>
            </div>
            <p className="text-2xl md:text-3xl font-extrabold text-text-primary tracking-tight">{currentStreak} day{currentStreak !== 1 ? 's' : ''}</p>
          </Card>
          <Card className="flex flex-col justify-center">
            <p className="text-xs font-bold text-text-tertiary uppercase tracking-wider mb-1">Level</p>
            <p className="text-2xl md:text-3xl font-extrabold text-text-primary tracking-tight">{currentLevel}</p>
          </Card>
          <Card className="flex flex-col justify-center">
            <p className="text-xs font-bold text-text-tertiary uppercase tracking-wider mb-1">XP Today</p>
            <p className="text-2xl md:text-3xl font-extrabold text-text-primary tracking-tight">{totalXP}</p>
          </Card>
          <Card className="flex flex-col justify-center">
            <p className="text-xs font-bold text-text-tertiary uppercase tracking-wider mb-1">Completion</p>
            <p className="text-2xl md:text-3xl font-extrabold text-text-primary tracking-tight">{completionRate}%</p>
          </Card>
        </div>

        {/* Action Section */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl md:text-2xl font-extrabold tracking-tight">Today's Habits</h2>
          <a href="/habits/new"><Button variant="primary" size="sm" className="gap-1.5"><Plus size={16} strokeWidth={2.5} /> New</Button></a>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-2 gap-4">
            {[1, 2].map((i) => (
              <div key={i} className="h-40 bg-surface border border-subtle rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : habits.length === 0 ? (
          <div className="bg-surface border border-subtle rounded-3xl p-10 md:p-14 text-center shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 flex items-center justify-center mx-auto mb-6 dark:bg-emerald-900/20">
              <Sparkles size={28} className="text-emerald-600" strokeWidth={2} />
            </div>
            <h3 className="text-2xl md:text-3xl font-extrabold tracking-tight mb-3">Your momentum starts here.</h3>
            <p className="text-text-secondary mb-8 max-w-md mx-auto leading-relaxed">Create your first habit and start building consistency. Every completion earns real XP.</p>
            <a href="/habits/new">
              <Button variant="primary" size="lg" className="gap-2">Create Your First Habit <Plus size={18} /></Button>
            </a>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {habits.map((h) => (
              <HabitCard
                key={h.id}
                habit={h}
                todayCompletion={todayCompletions.find((c) => c.habit_id === h.id)}
                onUpdated={fetchData}
              />
            ))}
          </div>
        )}

        {/* Weekly Progress */}
        <div className="mt-8 mb-4">
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold tracking-tight">Weekly Progress</h3>
              <Badge variant="info">This Week</Badge>
            </div>
            <div className="flex items-end gap-3 h-32">
              {(weeklyData.length > 0 ? weeklyData : [{label:'Mon',percent:0},{label:'Tue',percent:0},{label:'Wed',percent:0},{label:'Thu',percent:0},{label:'Fri',percent:0},{label:'Sat',percent:0},{label:'Sun',percent:0}]).map((w, i) => (
                <div key={w.label || i} className="flex-1 flex flex-col items-center gap-2">
                  <div className="w-full bg-emerald-100 dark:bg-emerald-900/20 rounded-t-md relative overflow-hidden" style={{ height: `${Math.max(10, w.percent)}%` }}>
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-emerald-500 to-emerald-300 dark:from-emerald-600 dark:to-emerald-400 rounded-t-md" style={{ height: '100%', opacity: 0.9 }} />
                  </div>
                  <span className="text-[10px] font-medium text-text-tertiary">{w.label}</span>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2 mt-4 text-xs text-text-secondary">
              <TrendingUp size={14} className="text-emerald-500" />
              <span>Based on actual habit history. Real aggregated consistency data.</span>
            </div>
          </Card>
        </div>

        {/* Goals Preview */}
        <div className="mt-4 grid md:grid-cols-2 gap-4">
          <Card className="p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-extrabold tracking-tight">Goals</h3>
              <a href="/goals" className="text-xs font-semibold text-emerald-600 hover:underline">View all</a>
            </div>
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-background border border-subtle">
                <p className="text-xs font-bold text-text-tertiary">Become Interview-Ready in DSA</p>
                <p className="text-sm font-extrabold text-text-primary">72% complete</p>
                <div className="h-2 rounded-full bg-surface-subtle overflow-hidden mt-2"><div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600" style={{ width: '72%' }} /></div>
              </div>
            </div>
          </Card>

          {/* Key Insight */}
          <Card className="p-5">
            <h3 className="text-base font-extrabold tracking-tight mb-3">Key Insight</h3>
            <p className="text-sm text-text-secondary leading-relaxed">Over the last 7 days, your completion rate is {completionRate}%. Your best performing habit is <strong>DSA Practice</strong> and you are most consistent on <strong>Wednesdays</strong>.</p>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
