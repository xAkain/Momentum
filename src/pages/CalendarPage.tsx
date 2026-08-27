import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { AppShell } from '../components/layout/AppShell';
import { Card } from '../components/ui/Card';
import { Calendar } from '../components/Calendar';
import { DayDetailModal } from '../components/DayDetailModal';
import type { HabitType, HabitCompletion } from '../types';

export function CalendarPage() {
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

  const handleSelectDay = (date: Date) => {
    setSelectedDay(date);
  };

  return (
    <AppShell showHeader={false}>
      <div className="max-w-3xl mx-auto px-4 md:px-0">
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-2">Calendar</h1>
        <p className="text-text-secondary mb-6">Your yearly consistency at a glance. Click any day for details.</p>

        {loading ? (
          <div className="h-96 bg-surface border border-subtle rounded-3xl animate-pulse" />
        ) : (
          <Card className="overflow-hidden p-4 md:p-6">
            <Calendar habits={habits} completions={completions} onSelectDay={handleSelectDay} />
          </Card>
        )}

        <DayDetailModal
          open={!!selectedDay}
          onClose={() => setSelectedDay(null)}
          date={selectedDay || new Date()}
          habits={habits}
          completions={completions}
        />
      </div>
    </AppShell>
  );
}
