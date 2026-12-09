import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { Dialog } from './ui/Dialog';
import { formatLongDate, type DateKey } from '../lib/dates';
import { buildCompletionIndex, completedDaysFor, uncompleteHabit } from '../lib/completions';
import { calculateDailyConsistency, calculateStreak } from '../lib/streaks';
import type { Habit, HabitCompletion } from '../types';

interface DayDetailModalProps {
  open: boolean;
  onClose: () => void;
  date: DateKey;
  habits: Habit[];
  completions: HabitCompletion[];
  /** When set, focuses the view on one habit. */
  habitId?: string;
  onChanged?: () => void | Promise<void>;
}

/**
 * Day breakdown. Uses `completed_on` keys (not local-midnight timestamps), and
 * streak info is labelled with the habit it belongs to instead of silently
 * showing "the first active habit".
 */
export function DayDetailModal({ open, onClose, date, habits, completions, habitId, onChanged }: DayDetailModalProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const scopedHabits = useMemo(
    () => (habitId ? habits.filter((habit) => habit.id === habitId) : habits),
    [habits, habitId],
  );
  const index = useMemo(() => buildCompletionIndex(completions), [completions]);
  const completedToday = index.get(date) ?? new Map<string, HabitCompletion>();
  const completedIds = new Set(completedToday.keys());
  const consistency = calculateDailyConsistency(scopedHabits, completedIds, date);

  const focusHabit = habitId ? scopedHabits[0] : undefined;
  const focusStreak = useMemo(() => {
    if (!focusHabit) return null;
    return calculateStreak(focusHabit, completedDaysFor(focusHabit.id, index), { today: date });
  }, [focusHabit, index, date]);

  const undo = async (habit: Habit) => {
    setBusyId(habit.id);
    setError(null);
    const result = await uncompleteHabit(habit.id, date);
    if (!result.ok) setError(result.error ?? 'Could not undo');
    else await onChanged?.();
    setBusyId(null);
  };

  return (
    <Dialog open={open} onClose={onClose} title={formatLongDate(date)} maxWidth="lg">
      <div className="space-y-5">
        <p className="text-sm text-text-secondary">
          {consistency.scheduledCount === 0
            ? 'Nothing was scheduled for this day.'
            : `${consistency.completedCount} of ${consistency.scheduledCount} scheduled habits completed (${consistency.consistencyPercent}%).`}
        </p>

        {consistency.completedHabitIds.length > 0 && (
          <section>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-emerald-600">Completed</h3>
            <ul className="space-y-2">
              {consistency.completedHabitIds.map((id) => {
                const habit = scopedHabits.find((item) => item.id === id);
                const completion = completedToday.get(id);
                if (!habit) return null;
                return (
                  <li
                    key={id}
                    className="flex items-start gap-3 rounded-xl border border-emerald-100 bg-emerald-50/50 p-3 dark:border-emerald-900 dark:bg-emerald-900/10"
                  >
                    <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-500" aria-hidden />
                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/habits/${habit.id}`}
                        className="inline-flex items-center gap-1 text-sm font-bold text-text-primary hover:text-emerald-700"
                      >
                        {habit.name}
                        <ArrowUpRight size={12} aria-hidden />
                      </Link>
                      <p className="mt-0.5 text-xs text-text-secondary">
                        {(habit.habit_type === 'numeric' || habit.habit_type === 'target') && completion
                          ? `${completion.value} ${habit.target_unit}`
                          : 'Completed'}
                        {completion?.notes ? ` · “${completion.notes}”` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => undo(habit)}
                      disabled={busyId === habit.id}
                      className="rounded-lg p-1.5 text-text-tertiary hover:text-emerald-700 disabled:opacity-40"
                      aria-label={`Undo ${habit.name} on this day`}
                    >
                      <RotateCcw size={14} aria-hidden />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {consistency.missedHabitIds.length > 0 && (
          <section>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-amber-600">Missed</h3>
            <ul className="space-y-2">
              {consistency.missedHabitIds.map((id) => {
                const habit = scopedHabits.find((item) => item.id === id);
                if (!habit) return null;
                return (
                  <li
                    key={id}
                    className="flex items-center gap-3 rounded-xl border border-amber-100 bg-amber-50/30 p-3 dark:border-amber-900 dark:bg-amber-900/5"
                  >
                    <XCircle size={18} className="shrink-0 text-amber-500" aria-hidden />
                    <Link to={`/habits/${habit.id}`} className="flex-1 truncate text-sm font-medium text-text-secondary hover:text-amber-700">
                      {habit.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <section className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-subtle bg-background p-4">
            <p className="mb-1 text-xs font-bold uppercase tracking-wider text-text-tertiary">Consistency</p>
            <p className="text-2xl font-extrabold text-text-primary">{consistency.consistencyPercent}%</p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-subtle">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600"
                style={{ width: `${consistency.consistencyPercent}%` }}
              />
            </div>
          </div>
          <div className="rounded-2xl border border-subtle bg-background p-4">
            <p className="mb-1 text-xs font-bold uppercase tracking-wider text-text-tertiary">XP earned</p>
            <p className="text-2xl font-extrabold text-text-primary">{consistency.xpEarned}</p>
            <p className="mt-1 text-xs text-text-tertiary">From completed habits</p>
          </div>
        </section>

        {focusHabit && focusStreak && (
          <section className="rounded-2xl border border-indigo-100 bg-indigo-50 p-4 dark:border-indigo-900 dark:bg-indigo-900/10">
            <p className="mb-1 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
              {focusHabit.name} streak
            </p>
            <p className="text-xl font-extrabold text-text-primary">
              {focusStreak.currentStreak} {focusStreak.unit}
              {focusStreak.currentStreak === 1 ? '' : 's'}
            </p>
            <p className="text-xs text-text-secondary">
              Longest: {focusStreak.longestStreak} · Freezes left: {focusStreak.freezeUsesRemaining}
            </p>
          </section>
        )}

        {error && (
          <p role="alert" className="text-sm font-medium text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
      </div>
    </Dialog>
  );
}
