import { useState } from 'react';
import { AppShell } from '../components/layout/AppShell';
import { Card } from '../components/ui/Card';
import { Calendar } from '../components/Calendar';
import { DayDetailModal } from '../components/DayDetailModal';
import { useAuth } from '../context/AuthContext';
import { useHabitData } from '../hooks/useHabitData';
import type { DateKey } from '../lib/dates';

export function CalendarPage() {
  const { today } = useAuth();
  const { habits, completions, loading, error, reload } = useHabitData({ rangeDays: 371, activeOnly: true });
  const [selectedDay, setSelectedDay] = useState<DateKey | null>(null);

  return (
    <AppShell showHeader={false}>
      <div className="mx-auto max-w-3xl px-4 md:px-0">
        <h1 className="mb-2 text-3xl font-extrabold tracking-tight md:text-4xl">Calendar</h1>
        <p className="mb-6 text-text-secondary">Your consistency at a glance. Select any day for details.</p>

        {error && (
          <Card className="mb-4 border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-900/10">
            <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">
              {error}
            </p>
          </Card>
        )}

        {loading ? (
          <div className="h-96 animate-pulse rounded-3xl border border-subtle bg-surface" />
        ) : (
          <Card className="overflow-hidden p-4 md:p-6">
            <Calendar habits={habits} completions={completions} today={today} onSelectDay={setSelectedDay} />
          </Card>
        )}

        <DayDetailModal
          open={Boolean(selectedDay)}
          onClose={() => setSelectedDay(null)}
          date={selectedDay ?? today}
          habits={habits}
          completions={completions}
          onChanged={() => void reload()}
        />
      </div>
    </AppShell>
  );
}
