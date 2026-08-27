import { useState, useEffect } from 'react';
import { Info } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { AppShell } from '../components/layout/AppShell';
import { Heatmap } from '../components/Heatmap';
import { DayDetailModal } from '../components/DayDetailModal';
import { Card } from '../components/ui/Card';
import type { HabitType, HabitCompletion } from '../types';

export function HeatmapPage() {
  const [habits, setHabits] = useState<HabitType[]>([]);
  const [completions, setCompletions] = useState<HabitCompletion[]>([]);
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const { data: session } = await supabase.auth.getSession();
      if (session.session) {
        const { data: habitsData } = await supabase.from('habits').select('*').eq('user_id', session.session.user.id).eq('is_active', true);
        setHabits(habitsData || []);
        const { data: completionsData } = await supabase.from('habit_completions').select('*').eq('user_id', session.session.user.id);
        setCompletions(completionsData || []);
      }
      setLoading(false);
    };
    fetch();
  }, []);

  const handleDayClick = (date: Date) => {
    setSelectedDay(date);
  };

  return (
    <AppShell showHeader={false}>
      <div className="max-w-6xl mx-auto px-4 md:px-0">
        <div className="flex items-center gap-3 mb-6">
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">Yearly Consistency</h1>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-text-tertiary bg-surface-subtle px-2.5 py-0.5 rounded-full">Real Data</span>
        </div>
        <p className="text-text-secondary mb-6 max-w-xl">Every square represents one day. Green intensity reflects your consistency from real habit completions.</p>

        {loading ? (
          <div className="h-64 bg-surface border border-subtle rounded-3xl animate-pulse" />
        ) : (
          <Card className="overflow-hidden p-4 md:p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-text-secondary tracking-wide uppercase">Consistency Heatmap</h3>
              <span className="text-xs text-text-tertiary">Last 365 days</span>
            </div>
            <Heatmap habits={habits} completions={completions} onDayClick={handleDayClick} />
            <div className="mt-4 flex items-center gap-2 text-xs text-text-tertiary">
              <Info size={14} />
              <span>Click any day to see detailed progress. Colors represent daily consistency percentage from real completions.</span>
            </div>
          </Card>
        )}
      </div>

      <DayDetailModal
        open={!!selectedDay}
        onClose={() => setSelectedDay(null)}
        date={selectedDay || new Date()}
        habits={habits}
        completions={completions}
      />
    </AppShell>
  );
}
