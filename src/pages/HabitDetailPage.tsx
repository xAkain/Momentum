import { useState, useEffect } from 'react';
import { ArrowLeft, TrendingUp, CheckCircle2 } from 'lucide-react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { AppShell } from '../components/layout/AppShell';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { getHabitHistory } from '../lib/completions';
import type { HabitType, HabitCompletion } from '../types';

export function HabitDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [habit, setHabit] = useState<HabitType | null>(null);
  const [history, setHistory] = useState<HabitCompletion[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      if (!id) return;
      const { data } = await supabase.from('habits').select('*').eq('id', id).single();
      setHabit(data);
      const hist = await getHabitHistory(id);
      setHistory(hist);
      setLoading(false);
    };
    fetch();
  }, [id]);

  if (loading) return <AppShell><div className="max-w-2xl mx-auto px-4 md:px-0"><div className="h-96 bg-surface border border-subtle rounded-3xl animate-pulse" /></div></AppShell>;
  if (!habit) return <AppShell><div className="max-w-2xl mx-auto px-4 md:px-0"><h1 className="text-2xl font-extrabold">Not found</h1></div></AppShell>;

  const totalCompletions = history.length;

  return (
    <AppShell showHeader={false}>
      <div className="max-w-3xl mx-auto px-4 md:px-0">
        <Link to="/habits" className="inline-flex items-center gap-1.5 text-sm font-medium text-text-secondary hover:text-text-primary mb-4"><ArrowLeft size={14} /> Back</Link>
        <div className="flex items-start gap-4 mb-6">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center shadow-lg shadow-emerald-600/20 shrink-0">
            <span className="text-white text-xl font-extrabold">{habit.name.charAt(0)}</span>
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight mb-1">{habit.name}</h1>
            <p className="text-sm text-text-secondary">{habit.habit_type} · {habit.schedule_type} · {habit.base_xp} XP</p>
          </div>
          <Badge variant={habit.is_paused ? 'warning' : 'success'}>{habit.is_paused ? 'Paused' : 'Active'}</Badge>
        </div>

        <div className="grid md:grid-cols-3 gap-4 mb-6">
          <Card className="text-center">
            <p className="text-xs font-bold text-text-tertiary uppercase tracking-wider mb-1">Current Streak</p>
            <p className="text-3xl font-extrabold text-text-primary">--</p>
            <p className="text-xs text-text-tertiary">Calculated from history</p>
          </Card>
          <Card className="text-center">
            <p className="text-xs font-bold text-text-tertiary uppercase tracking-wider mb-1">Longest Streak</p>
            <p className="text-3xl font-extrabold text-text-primary">--</p>
            <p className="text-xs text-text-tertiary">Calculated from history</p>
          </Card>
          <Card className="text-center">
            <p className="text-xs font-bold text-text-tertiary uppercase tracking-wider mb-1">Total Completions</p>
            <p className="text-3xl font-extrabold text-text-primary">{totalCompletions}</p>
            <p className="text-xs text-text-tertiary">Real data</p>
          </Card>
        </div>

        <Card className="mb-6">
          <h3 className="text-base font-bold tracking-tight mb-4">Recent Activity</h3>
          {history.length === 0 ? (
            <p className="text-sm text-text-secondary">No completions yet. Start tracking today.</p>
          ) : (
            <div className="space-y-2">
              {history.slice(0, 10).map((item) => (
                <div key={item.id} className="flex items-center gap-3 p-3 rounded-xl bg-background border border-subtle">
                  <CheckCircle2 size={18} className="text-emerald-500 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-text-primary truncate">Completed {item.value} {habit.target_unit}</p>
                    <p className="text-xs text-text-tertiary">{new Date(item.completed_at).toLocaleDateString()} · {new Date(item.completed_at).toLocaleTimeString()}</p>
                  </div>
                  <Badge variant="success">{item.source}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="flex items-center gap-3 p-4 rounded-xl bg-amber-50 border border-amber-100 dark:bg-amber-900/10 dark:border-amber-900/20">
          <TrendingUp size={18} className="text-amber-600 shrink-0" strokeWidth={2} />
          <div>
            <p className="text-sm font-medium text-text-primary">Streak statistics will be calculated automatically</p>
            <p className="text-xs text-text-secondary">Based on real completion records and schedule. Engine activates in Phase 4.</p>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
