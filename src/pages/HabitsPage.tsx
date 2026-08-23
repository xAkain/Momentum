import { useState, useEffect } from 'react';
import { Plus, CheckCircle2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { AppShell } from '../components/layout/AppShell';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';

export function HabitsPage() {
  const [habits, setHabits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const { data: session } = await supabase.auth.getSession();
      if (session.session) {
        const { data } = await supabase.from('habits').select('*').eq('user_id', session.session.user.id);
        setHabits(data || []);
      }
      setLoading(false);
    };
    fetch();
  }, []);

  return (
    <AppShell showHeader={false}>
      <div className="max-w-3xl mx-auto px-4 md:px-0">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">Habits</h1>
            <p className="text-text-secondary mt-1">Your active habits and schedules.</p>
          </div>
          <a href="/habits/new"><Button variant="primary" size="sm" className="gap-1.5"><Plus size={16} strokeWidth={2.5} /> New</Button></a>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => <div key={i} className="h-20 bg-surface border border-subtle rounded-2xl animate-pulse" />)}
          </div>
        ) : habits.length === 0 ? (
          <Card padding="lg">
            <div className="text-center py-10">
              <h3 className="text-lg font-bold tracking-tight mb-2">No habits yet</h3>
              <p className="text-sm text-text-secondary mb-6">Create your first habit to start tracking.</p>
              <a href="/habits/new"><Button variant="primary">Create First Habit</Button></a>
            </div>
          </Card>
        ) : (
          <div className="space-y-3">
            {habits.map((h) => (
              <div key={h.id} className="bg-surface border border-subtle rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-300 shrink-0">
                  <CheckCircle2 size={20} strokeWidth={2} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <h3 className="text-base font-bold text-text-primary truncate">{h.name}</h3>
                    <Badge variant="success" className="text-[10px]">{h.habit_type}</Badge>
                  </div>
                  <p className="text-xs text-text-tertiary">{h.schedule_type} · {h.base_xp} XP · {h.target_value} {h.target_unit}</p>
                </div>
                <a href="/habits/new" className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 whitespace-nowrap">Complete</a>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
