import { X, CheckCircle2, XCircle } from 'lucide-react';
import { useState, useEffect } from 'react';
import { calculateDailyConsistency } from '../lib/streaks';
import type { HabitType, HabitCompletion } from '../types';

interface DayDetailModalProps {
  open: boolean;
  onClose: () => void;
  date: Date;
  habits: HabitType[];
  completions: HabitCompletion[];
  habitId?: string;
}

export function DayDetailModal({ open, onClose, date, habits, completions, habitId }: DayDetailModalProps) {
  const [history, setHistory] = useState<Record<string, any>>({});

  useEffect(() => {
    if (!open) return;
    const fetchHistory = async () => {
      const consistency = calculateDailyConsistency(
        habitId ? habits.filter((h) => h.id === habitId) : habits,
        habitId ? completions.filter((c) => c.habit_id === habitId) : completions,
        date
      );
      setHistory({ consistency });
    };
    fetchHistory();
  }, [open, date, habits, completions, habitId]);

  if (!open || !history.consistency) return null;

  const c = history.consistency;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" role="dialog" aria-modal="true">
      <div className="bg-surface border border-subtle rounded-3xl shadow-2xl w-full max-w-md p-6 md:p-8 relative">
        <button onClick={onClose} className="absolute top-4 right-4 p-1.5 rounded-xl hover:bg-surface-subtle text-text-secondary" aria-label="Close"><X size={18} /></button>
        <h2 className="text-lg font-extrabold tracking-tight mb-1">{date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</h2>
        <p className="text-sm text-text-secondary mb-5">{c.completedCount} / {c.scheduledCount} scheduled habits completed · {Math.round(c.consistencyPercent)}% consistency</p>

        <div className="space-y-2 mb-5">
          {c.completedHabitIds.length > 0 && (
            <div>
              <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider mb-2">Completed</p>
              {c.completedHabitIds.map((id: string) => {
                const h = habits.find((h2) => h2.id === id);
                if (!h) return null;
                return <div key={id} className="flex items-center gap-2 text-sm text-text-primary"><CheckCircle2 size={14} className="text-emerald-500" /> {h.name}</div>;
              })}
            </div>
          )}
          {c.missedHabitIds.length > 0 && (
            <div>
              <p className="text-xs font-bold text-amber-600 uppercase tracking-wider mb-2">Missed</p>
              {c.missedHabitIds.map((id: string) => {
                const h = habits.find((h2) => h2.id === id);
                if (!h) return null;
                return <div key={id} className="flex items-center gap-2 text-sm text-text-secondary"><XCircle size={14} className="text-amber-500" /> {h.name}</div>;
              })}
            </div>
          )}
        </div>

        <div className="p-3 rounded-xl bg-background border border-subtle">
          <div className="flex items-center justify-between text-sm font-medium">
            <span>Daily Consistency</span>
            <span className="font-extrabold text-text-primary">{Math.round(c.consistencyPercent)}%</span>
          </div>
          <div className="h-2 rounded-full bg-surface-subtle overflow-hidden mt-2">
            <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600" style={{ width: `${c.consistencyPercent}%` }} />
          </div>
        </div>

        <div className="mt-4 text-xs text-text-tertiary">
          <p>XP Earned: {c.xpEarned}</p>
          <p>Streak Status: Calculated from full history</p>
        </div>
      </div>
    </div>
  );
}
