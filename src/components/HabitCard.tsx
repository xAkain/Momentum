import { useEffect, useState } from 'react';
import { CheckCircle2, Flame, Minus, RotateCcw, Target } from 'lucide-react';
import { completeHabit, nextCompletionValue, uncompleteHabit } from '../lib/completions';
import { Button } from './ui/Button';
import { Tooltip } from './ui/Tooltip';
import { scheduleLabel, weeklyTarget } from '../lib/schedule';
import { relativeDayLabel, type DateKey } from '../lib/dates';
import { useAuth } from '../context/AuthContext';
import type { Habit, HabitCompletion } from '../types';

interface HabitCardProps {
  habit: Habit;
  /** Completion for `date`, if any. */
  completion?: HabitCompletion;
  date?: DateKey;
  streak?: number;
  streakUnit?: 'day' | 'week';
  weeklyCompleted?: number;
  onChanged: () => void | Promise<void>;
  onUnlocked?: (keys: string[]) => void;
}

/**
 * Daily action card. Target habits accumulate up to their target (the old card
 * locked itself after the first tap because "any completion" meant done), and
 * every completion can be undone.
 */
export function HabitCard({
  habit,
  completion,
  date,
  streak,
  streakUnit = 'day',
  weeklyCompleted,
  onChanged,
  onUnlocked,
}: HabitCardProps) {
  const { user, today } = useAuth();
  const targetDate = date ?? today;
  const [valueInput, setValueInput] = useState(String(completion?.value ?? habit.target_value ?? 1));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setValueInput(String(completion?.value ?? habit.target_value ?? 1));
  }, [completion?.id, completion?.value, habit.target_value]);

  const target = Math.max(1, habit.target_value || 1);
  const currentValue = completion?.value ?? 0;
  const progress = Math.min(100, Math.round((currentValue / target) * 100));
  const isTargetReached = habit.habit_type === 'target' && currentValue >= target;
  const isDone =
    Boolean(completion) && (habit.habit_type !== 'target' || isTargetReached);
  const isPastDay = targetDate < today;

  const run = async (value?: number) => {
    if (!user) return;
    setBusy(true);
    setMessage(null);
    const result = await completeHabit({ habit, userId: user.id, date: targetDate, value });
    if (result.ok) {
      const next = result.completion?.value ?? currentValue;
      setMessage({
        tone: 'success',
        text: habit.habit_type === 'target' ? `Logged ${next}/${target} · +${habit.base_xp} XP` : `Completed · +${habit.base_xp} XP`,
      });
      if (result.unlocked?.length) onUnlocked?.(result.unlocked);
      await onChanged();
    } else {
      setMessage({ tone: 'error', text: result.error ?? 'Could not save that completion' });
    }
    setBusy(false);
  };

  const undo = async () => {
    setBusy(true);
    setMessage(null);
    const result = await uncompleteHabit(habit.id, targetDate);
    if (result.ok) {
      setMessage({ tone: 'success', text: 'Completion removed' });
      await onChanged();
    } else {
      setMessage({ tone: 'error', text: result.error ?? 'Could not undo' });
    }
    setBusy(false);
  };

  const preview = nextCompletionValue(habit, completion, Number(valueInput));

  return (
    <div className="bg-surface border border-subtle rounded-2xl p-5 shadow-sm hover:shadow-md transition-all">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-base font-extrabold text-text-primary truncate">{habit.name}</h3>
            <span className="text-[11px] font-medium uppercase tracking-wide text-text-tertiary">{habit.habit_type}</span>
          </div>
          <p className="text-xs text-text-secondary">
            {scheduleLabel(habit)}
            {date && date !== today ? ` · ${relativeDayLabel(targetDate, today)}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {typeof streak === 'number' && streak > 0 && (
            <Tooltip content={`Current streak: ${streak} ${streakUnit}${streak === 1 ? '' : 's'}`}>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                <Flame size={14} aria-hidden /> {streak}
              </span>
            </Tooltip>
          )}
          {isDone && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
              <CheckCircle2 size={14} aria-hidden /> Done
            </span>
          )}
        </div>
      </div>

      {(habit.habit_type === 'numeric' || habit.habit_type === 'target') && (
        <div className="mb-4">
          <div className="flex items-center justify-between text-xs text-text-secondary mb-1">
            <span>
              {currentValue} / {target} {habit.target_unit}
            </span>
            <span>{progress}%</span>
          </div>
          <div
            className="h-2 rounded-full bg-surface-subtle overflow-hidden"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${habit.name} progress today`}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {habit.schedule_type === 'weekly' && typeof weeklyCompleted === 'number' && (
        <p className="mb-3 text-xs text-text-secondary">
          This week: {Math.min(weeklyCompleted, weeklyTarget(habit))}/{weeklyTarget(habit)} sessions
        </p>
      )}

      <div className="flex items-center gap-2">
        {isPastDay ? (
          <div className="flex-1 text-center py-2 text-sm font-semibold text-text-tertiary">
            {completion ? 'Completed' : 'Not completed'}
          </div>
        ) : isDone ? (
          <Button variant="outline" size="sm" onClick={undo} disabled={busy} className="flex-1 gap-1.5">
            <RotateCcw size={14} aria-hidden /> Undo
          </Button>
        ) : (
          <>
            {habit.habit_type === 'numeric' && (
              <div className="flex flex-1 items-center gap-2">
                <label className="sr-only" htmlFor={`habit-value-${habit.id}`}>
                  {habit.name} value({habit.target_unit})
                </label>
                <input
                  id={`habit-value-${habit.id}`}
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  value={valueInput}
                  onChange={(event) => setValueInput(event.target.value)}
                  className="w-20 rounded-md border border-subtle bg-background px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => run(preview.value)}
                  disabled={busy || Boolean(preview.error)}
                >
                  {completion ? 'Update' : 'Save'}
                </Button>
              </div>
            )}

            {habit.habit_type === 'target' && (
              <Button variant="primary" size="sm" onClick={() => run()} disabled={busy} className="flex-1 gap-1">
                <Target size={14} aria-hidden /> {completion ? `+1 (${currentValue}/${target})` : 'Log first'}
              </Button>
            )}

            {habit.habit_type === 'binary' && (
              <Button variant="primary" size="sm" onClick={() => run()} disabled={busy} className="flex-1">
                Complete
              </Button>
            )}

            {habit.habit_type === 'avoidance' && (
              <Button variant="primary" size="sm" onClick={() => run()} disabled={busy} className="flex-1">
                Stayed on track
              </Button>
            )}

            {completion && habit.habit_type !== 'numeric' && (
              <Button variant="ghost" size="sm" onClick={undo} disabled={busy} aria-label={`Undo ${habit.name}`}>
                <Minus size={14} aria-hidden />
              </Button>
            )}
          </>
        )}
      </div>

      <p
        aria-live="polite"
        className={`mt-2 min-h-[1rem] text-xs font-medium ${
          message?.tone === 'error' ? 'text-red-600 dark:text-red-400' : 'text-text-secondary'
        }`}
      >
        {message?.text ?? (preview.error ?? '')}
      </p>
    </div>
  );
}
