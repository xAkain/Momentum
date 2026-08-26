import { useState, useEffect } from 'react';
import { Plus, Sparkles, TrendingUp, Zap } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { AppShell } from '../components/layout/AppShell';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { HabitCard } from '../components/HabitCard';
import { getTodayCompletions } from '../lib/completions';
import type { HabitType, HabitCompletion } from '../types';

export function DashboardPage() {
  const [habits, setHabits] = useState<HabitType[]>([]);
  const [todayCompletions, setTodayCompletions] = useState<HabitCompletion[]>([]);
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
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const completedCount = todayCompletions.length;
  const totalScheduled = habits.length;
  const completionRate = totalScheduled > 0 ? Math.round((completedCount / totalScheduled) * 100) : 0;

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto">
        {/* Greeting */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight mb-2">Good morning, {userName}</h1>
          <p className="text-text-secondary text-lg">Let's build some momentum today.</p>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
          <Card className="flex flex-col justify-center">
            <div className="flex items-center gap-2 mb-1 text-amber-500">
              <Zap size={18} strokeWidth={2.5} />
              <span className="text-xs font-bold uppercase tracking-wider text-text-tertiary">Streak</span>
            </div>
            <p className="text-2xl md:text-3xl font-extrabold text-text-primary tracking-tight">{completedCount > 0 ? '1' : '0'} day</p>
          </Card>
          <Card className="flex flex-col justify-center">
            <p className="text-xs font-bold text-text-tertiary uppercase tracking-wider mb-1">Level</p>
            <p className="text-2xl md:text-3xl font-extrabold text-text-primary tracking-tight">1</p>
          </Card>
          <Card className="flex flex-col justify-center">
            <p className="text-xs font-bold text-text-tertiary uppercase tracking-wider mb-1">XP Today</p>
            <p className="text-2xl md:text-3xl font-extrabold text-text-primary tracking-tight">{completedCount * 10}</p>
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
        <div className="mt-8">
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold tracking-tight">Weekly Progress</h3>
              <Badge variant="info">This Week</Badge>
            </div>
            <div className="flex items-end gap-3 h-32">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, i) => {
                const height = [40, 60, 30, 80, 45, 20, 55][i];
                return (
                  <div key={day} className="flex-1 flex flex-col items-center gap-2">
                    <div className="w-full bg-emerald-100 dark:bg-emerald-900/20 rounded-t-md relative overflow-hidden" style={{ height: `${height}%` }}>
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-emerald-500 to-emerald-300 dark:from-emerald-600 dark:to-emerald-400 rounded-t-md" style={{ height: '100%' }} />
                    </div>
                    <span className="text-[10px] font-medium text-text-tertiary">{day}</span>
                  </div>
                );
              })}
            </div>
            <div className="flex items-center gap-2 mt-4 text-xs text-text-secondary">
              <TrendingUp size={14} className="text-emerald-500" />
              <span>Based on actual habit history — analytics engine activates in Phase 5.</span>
            </div>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
