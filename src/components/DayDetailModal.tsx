import { X, CheckCircle2, XCircle, ArrowUpRight } from 'lucide-react';
import { useState, useEffect, useMemo } from 'react';
import { calculateDailyConsistency, calculateStreak } from '../lib/streaks';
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
  const [consistency, setConsistency] = useState<any>(null);

  useEffect(() => {
    if (!open) return;
    const filteredHabits = habitId ? habits.filter((h) => h.id === habitId) : habits;
    const filteredCompletions = habitId ? completions.filter((c) => c.habit_id === habitId) : completions;
    const c = calculateDailyConsistency(filteredHabits, filteredCompletions, date);
    setConsistency(c);
  }, [open, date, habits, completions, habitId]);

  // Calculate streak at this specific day for the first habit (overall)
  const streakInfo = useMemo(() => {
    if (!consistency || habits.length === 0) return null;
    // Simplified overall streak based on the active habits for that day
    const activeHabits = habitId ? habits.filter((h) => h.id === habitId) : habits.filter((h) => h.is_active);
    if (activeHabits.length === 0) return null;
    // We'll calculate for the first active habit to show a representative streak
    const firstHabit = activeHabits[0];
    const habitComps = completions.filter((c) => c.habit_id === firstHabit.id);
    return calculateStreak(firstHabit, habitComps);
  }, [consistency, habits, completions, habitId]);

  if (!open || !consistency) return null;

  const c = consistency;
  const filteredHabits = habitId ? habits.filter((h) => h.id === habitId) : habits;

  // Filter completions for this specific date
  const dayCompletions = completions.filter((comp) => {
    const compDate = new Date(comp.completed_at);
    return (
      compDate.getFullYear() === date.getFullYear() &&
      compDate.getMonth() === date.getMonth() &&
      compDate.getDate() === date.getDate()
    );
  });

  const completedHabitIds = new Set(dayCompletions.map((c) => c.habit_id));
  const scheduledIds = new Set(
    filteredHabits.filter((h) => {
      if (!h.is_active || h.is_paused) return false;
      const d = new Date(date);
      const dayOfWeek = d.getDay();
      if (h.rest_days?.includes(dayOfWeek)) return false;
      switch (h.schedule_type) {
        case 'daily': return true;
        case 'weekdays': return dayOfWeek >= 1 && dayOfWeek <= 5;
        case 'specific_days': return h.days_of_week?.includes(dayOfWeek) ?? false;
        case 'weekly': return true;
        case 'custom': return h.days_of_week?.includes(dayOfWeek) ?? false;
        default: return true;
      }
    }).map((h) => h.id)
  );

  const missedHabitIds = [...scheduledIds].filter((id) => !completedHabitIds.has(id)) as string[];
  const completedIds = [...completedHabitIds].filter((id) => scheduledIds.has(id) || filteredHabits.find((h) => h.id === id));

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-surface border border-subtle rounded-3xl shadow-2xl w-full max-w-lg p-6 md:p-8 relative max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-xl hover:bg-surface-subtle text-text-secondary transition-colors"
          aria-label="Close"
        >
          <X size={18} />
        </button>

        <h2 className="text-xl font-extrabold tracking-tight mb-1">
          {date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
        </h2>
        <p className="text-sm text-text-secondary mb-6">
          {c.completedCount} / {c.scheduledCount} scheduled habits completed · {Math.round(c.consistencyPercent)}% consistency
        </p>

        {/* Completed */}
        {completedIds.length > 0 && (
          <div className="mb-5">
            <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider mb-3">Completed</p>
            <div className="space-y-3">
              {completedIds.map((id: string) => {
                const h = habits.find((h2) => h2.id === id);
                const comp = dayCompletions.find((c) => c.habit_id === id);
                if (!h) return null;
                return (
                  <a
                    key={id}
                    href={`/habits/${id}`}
                    className="flex items-start gap-3 p-3 rounded-xl bg-emerald-50/50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-900 hover:border-emerald-300 dark:hover:border-emerald-800 transition-colors group"
                  >
                    <CheckCircle2 size={18} className="text-emerald-500 shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-text-primary group-hover:text-emerald-700 dark:group-hover:text-emerald-300 transition-colors">{h.name}</span>
                        <ArrowUpRight size={12} className="text-text-tertiary opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        {h.habit_type === 'numeric' || h.habit_type === 'target' ? (
                          <span className="text-xs text-text-secondary">{comp?.value ?? 1} {h.target_unit || 'units'}</span>
                        ) : (
                          <span className="text-xs text-text-secondary">Completed</span>
                        )}
                        {comp?.notes && (
                          <span className="text-xs text-text-tertiary truncate">— "{comp.notes}"</span>
                        )}
                      </div>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        )}

        {/* Missed */}
        {missedHabitIds.length > 0 && (
          <div className="mb-5">
            <p className="text-xs font-bold text-amber-600 uppercase tracking-wider mb-3">Missed</p>
            <div className="space-y-2">
              {missedHabitIds.map((id: string) => {
                const h = habits.find((h2) => h2.id === id);
                if (!h) return null;
                return (
                  <a
                    key={id}
                    href={`/habits/${id}`}
                    className="flex items-center gap-3 p-3 rounded-xl bg-amber-50/30 dark:bg-amber-900/5 border border-amber-100 dark:border-amber-900 hover:border-amber-200 dark:hover:border-amber-800 transition-colors group"
                  >
                    <XCircle size={18} className="text-amber-500 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <span className="text-sm font-medium text-text-secondary group-hover:text-amber-700 dark:group-hover:text-amber-300 transition-colors">{h.name}</span>
                    </div>
                    <ArrowUpRight size={12} className="text-text-tertiary opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                  </a>
                );
              })}
            </div>
          </div>
        )}

        {/* No scheduled */}
        {c.scheduledCount === 0 && (
          <div className="mb-5">
            <div className="p-4 rounded-xl bg-background border border-subtle">
              <p className="text-sm text-text-secondary">No habits scheduled for this day. Rest and recovery are important.</p>
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 mb-5">
          <div className="p-4 rounded-2xl bg-background border border-subtle">
            <p className="text-xs font-bold text-text-tertiary uppercase tracking-wider mb-1">Consistency</p>
            <p className="text-2xl font-extrabold text-text-primary">{Math.round(c.consistencyPercent)}%</p>
            <div className="h-1.5 rounded-full bg-surface-subtle overflow-hidden mt-2">
              <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600" style={{ width: `${c.consistencyPercent}%` }} />
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-background border border-subtle">
            <p className="text-xs font-bold text-text-tertiary uppercase tracking-wider mb-1">XP Earned</p>
            <p className="text-2xl font-extrabold text-text-primary">{c.xpEarned}</p>
            <p className="text-xs text-text-tertiary mt-1">From completions</p>
          </div>
        </div>

        {/* Streak */}
        {streakInfo && (
          <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-900/10 border border-indigo-100 dark:border-indigo-900 mb-5">
            <p className="text-xs font-bold text-indigo-600 dark:text-indigo-300 uppercase tracking-wider mb-1">Streak (First Active Habit)</p>
            <p className="text-xl font-extrabold text-text-primary">{streakInfo.currentStreak} days</p>
            <p className="text-xs text-text-secondary">Longest: {streakInfo.longestStreak} days</p>
          </div>
        )}

        {/* Notes */}
        {dayCompletions.length > 0 && (
          <div className="mb-2">
            <p className="text-xs font-bold text-text-tertiary uppercase tracking-wider mb-2">Notes</p>
            <div className="space-y-2">
              {dayCompletions.map((comp) => {
                const h = habits.find((h2) => h2.id === comp.habit_id);
                if (!h || !comp.notes) return null;
                return (
                  <div key={comp.id} className="p-3 rounded-xl bg-background border border-subtle">
                    <p className="text-xs font-bold text-text-secondary mb-1">{h.name}</p>
                    <p className="text-sm text-text-primary leading-relaxed">{comp.notes}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
