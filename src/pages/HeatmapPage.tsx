import { useState } from 'react';
import { Info } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Heatmap } from '../components/Heatmap';
import { DayDetailModal } from '../components/DayDetailModal';
import { Card } from '../components/ui/Card';
import { useAuth } from '../context/AuthContext';
import { useHabitData } from '../hooks/useHabitData';
import type { DateKey } from '../lib/dates';

export function HeatmapPage() {
  const { today } = useAuth();
  const { habits, completions, loading, error, reload } = useHabitData({ rangeDays: 371, activeOnly: true });
  const [selectedDay, setSelectedDay] = useState<DateKey | null>(null);

  return (
    <AppShell showHeader={false}>
      <div className="mx-auto max-w-6xl px-4 md:px-0">
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">Yearly consistency</h1>
          <span className="inline-flex items-center gap-1 rounded-full bg-surface-subtle px-2.5 py-0.5 text-xs font-semibold text-text-tertiary">
            From your completions
          </span>
        </div>
        <p className="mb-6 max-w-xl text-text-secondary">
          Every square is one day. Intensity reflects the share of habits you completed that were scheduled.
        </p>

        {error && (
          <Card className="mb-4 border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-900/10">
            <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">
              {error}
            </p>
          </Card>
        )}

        {loading ? (
          <div className="h-64 animate-pulse rounded-3xl border border-subtle bg-surface" />
        ) : (
          <Card className="overflow-hidden p-4 md:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wide text-text-secondary">Consistency heatmap</h2>
              <span className="text-xs text-text-tertiary">Last 53 weeks</span>
            </div>
            <Heatmap habits={habits} completions={completions} today={today} onSelectDay={setSelectedDay} />
            <div className="mt-4 flex items-center gap-2 text-xs text-text-tertiary">
              <Info size={14} aria-hidden />
              <span>Select a day for the full breakdown, including which habits were due.</span>
            </div>
          </Card>
        )}
      </div>

      <DayDetailModal
        open={Boolean(selectedDay)}
        onClose={() => setSelectedDay(null)}
        date={selectedDay ?? today}
        habits={habits}
        completions={completions}
        onChanged={() => void reload()}
      />
    </AppShell>
  );
}
