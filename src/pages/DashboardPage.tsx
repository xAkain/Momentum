import { useState, useEffect } from 'react';
import { Plus, Sparkles, TrendingUp } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { AppShell } from '../components/layout/AppShell';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';

export function DashboardPage() {
  const [habits, setHabits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHabits = async () => {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session) return;
      const { data } = await supabase.from('habits').select('*').eq('user_id', session.session.user.id).eq('is_active', true);
      setHabits(data || []);
      setLoading(false);
    };
    fetchHabits();
  }, []);

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-1">Good morning</h1>
            <p className="text-text-secondary">Your momentum starts here.</p>
          </div>
          <a href="/habits/new">
            <Button variant="primary" className="gap-2 shadow-md shadow-emerald-600/10"><Plus size={18} strokeWidth={2.5} /> Add Habit</Button>
          </a>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-surface border border-subtle rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : habits.length === 0 ? (
          <div className="bg-surface border border-subtle rounded-3xl p-10 md:p-14 text-center shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 flex items-center justify-center mx-auto mb-6 dark:bg-emerald-900/20">
              <Sparkles size={28} className="text-emerald-600" strokeWidth={2} />
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight mb-3">Your momentum starts here.</h2>
            <p className="text-text-secondary mb-8 max-w-md mx-auto leading-relaxed">Create your first habit and start building consistency. The yearly heatmap, streaks, and achievements will grow from real progress.</p>
            <a href="/habits/new">
              <Button variant="primary" size="lg" className="gap-2">Create Your First Habit <Plus size={18} /></Button>
            </a>
          </div>
        ) : (
          <>
            <div className="grid md:grid-cols-3 gap-4 mb-6">
              <Card>
                <p className="text-xs font-bold text-text-tertiary uppercase tracking-wider mb-1">Current Streak</p>
                <p className="text-3xl font-extrabold text-text-primary">{habits.length > 0 ? '0 days' : '--'}</p>
                <p className="text-xs text-text-tertiary mt-1">No completions yet</p>
              </Card>
              <Card>
                <p className="text-xs font-bold text-text-tertiary uppercase tracking-wider mb-1">XP Today</p>
                <p className="text-3xl font-extrabold text-text-primary">0</p>
                <p className="text-xs text-text-tertiary mt-1">Complete a habit to earn XP</p>
              </Card>
              <Card>
                <p className="text-xs font-bold text-text-tertiary uppercase tracking-wider mb-1">Today's Habits</p>
                <p className="text-3xl font-extrabold text-text-primary">{habits.length}</p>
                <p className="text-xs text-text-tertiary mt-1">Scheduled today</p>
              </Card>
            </div>
            <div className="grid lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <Card className="h-full">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-base font-bold tracking-tight">Today's Habits</h3>
                    <Badge variant="success">Active</Badge>
                  </div>
                  <div className="space-y-3">
                    {habits.map((h) => (
                      <div key={h.id} className="flex items-center justify-between p-3 rounded-xl bg-background border border-subtle hover:border-emerald-200 transition-colors">
                        <div>
                          <p className="text-sm font-bold text-text-primary">{h.name}</p>
                          <p className="text-xs text-text-tertiary">{h.habit_type} · {h.schedule_type}</p>
                        </div>
                        <a href="/habits/new" className="text-xs font-semibold text-emerald-600 hover:text-emerald-700">Complete</a>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
              <div>
                <Card>
                  <h3 className="text-base font-bold tracking-tight mb-4">Quick Insights</h3>
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-amber-50 border border-amber-100 dark:bg-amber-900/10 dark:border-amber-900/20">
                    <TrendingUp size={18} className="text-amber-600 shrink-0 mt-0.5" strokeWidth={2} />
                    <div>
                      <p className="text-sm font-medium text-text-primary">You're just getting started</p>
                      <p className="text-xs text-text-secondary mt-0.5">Complete habits to unlock insights based on real data.</p>
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
