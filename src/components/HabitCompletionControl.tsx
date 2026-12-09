import { useEffect, useState } from 'react';
import { CheckCircle2, Minus, RotateCcw, Target } from 'lucide-react';
import { completeHabit, nextCompletionValue, uncompleteHabit } from '../lib/completions';
import { useAuth } from '../context/AuthContext';
import type { DateKey } from '../lib/dates';
import type { Habit, HabitCompletion } from '../types';
import { Button } from './ui/Button';

interface HabitCompletionControlProps {
  habit: Habit;
  /** Completion for `date`, if any. */
  completion?: HabitCompletion;
  date?: DateKey;
  onChanged: () => void | Promise<void>;
  onUnlocked?: (keys: string[]) => void;
  disabled?: boolean;
}

/**
 * Compact "mark today done" control for management views (the Habits page).
 *
 * The dashboard uses `HabitCard` for its daily action cards, but the habit
 * management cards had no way to log a completion at all. This control reuses
 * the same completion rules (`completeHabit` / `uncompleteHabit`) so XP,
 * achievements, streaks and undo behave exactly like they do elsewhere.
 */
export function HabitCompletionControl({
  habit,
  completion,
  date,
  onChanged,
  onUnlocked,
  disabled = false,
}: HabitCompletionControlProps) {
  const { user, today } = useAuth();
  const targetDate = date ?? today;
  const target = Math.max(1, habit.target_value || 1);
  const currentValue = completion?.value ?? 0;
  const targetReached = currentValue >= target;
  const isDone = Boolean(completion) && (habit.habit_type !== 'target' || targetReached);

  const [valueInput, setValueInput] = useState(String(completion?.value ?? target));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setValueInput(String(completion?.value ?? target));
  }, [completion?.id, completion?.value, target]);

  const run = async (value?: number) => {
    if (!user) return;
    setBusy(true);
    setMessage(null);
    const result = await completeHabit({ habit, userId: user.id, date: targetDate, value });
    if (result.ok) {
      const next = result.completion?.value ?? currentValue;
      setMessage({
        tone: 'success',
        text:
          habit.habit_type === 'numeric' || habit.habit_type === 'target'
            ? `Logged ${next}/${target} ${habit.target_unit} · +${habit.base_xp} XP`
            : `Completed · +${habit.base_xp} XP`,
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

  const preview =
    habit.habit_type === 'numeric'
      ? nextCompletionValue(habit, completion, Number(valueInput))
      : null;

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {isDone ? (
          <>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
              <CheckCircle2 size={14} aria-hidden /> Done
            </span>
            <Button variant="outline" size="sm" onClick={undo} disabled={busy || disabled} className="gap-1.5">
              <RotateCcw size={14} aria-hidden /> Undo
            </Button>
          </>
        ) : habit.habit_type === 'numeric' ? (
          <>
            <label className="sr-only" htmlFor={`habit-manage-value-${habit.id}`}>
              {habit.name} value ({habit.target_unit})
            </label>
            <input
              id={`habit-manage-value-${habit.id}`}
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
              onClick={() => run(preview?.value)}
              disabled={busy || disabled || Boolean(preview?.error)}
            >
              {completion ? 'Update' : 'Log'}
            </Button>
            {completion && (
              <Button
                variant="ghost"
                size="sm"
                onClick={undo}
                disabled={busy || disabled}
                aria-label={`Undo ${habit.name}`}
              >
                <Minus size={14} aria-hidden />
              </Button>
            )}
          </>
        ) : (
          <>
            <Button
              variant="primary"
              size="sm"
              onClick={() => run()}
              disabled={busy || disabled}
              className="gap-1.5"
            >
              {habit.habit_type === 'target' && <Target size={14} aria-hidden />}
              {habit.habit_type === 'binary'
                ? 'Complete'
                : habit.habit_type === 'avoidance'
                  ? 'Stayed on track'
                  : `Log +1${completion ? ` (${currentValue}/${target})` : ''}`}
            </Button>
            {completion && (
              <Button
                variant="ghost"
                size="sm"
                onClick={undo}
                disabled={busy || disabled}
                aria-label={`Undo ${habit.name}`}
              >
                <Minus size={14} aria-hidden />
              </Button>
            )}
          </>
        )}
      </div>
      <p
        aria-live="polite"
        className={`min-h-[1rem] text-right text-xs font-medium ${
          message?.tone === 'error' ? 'text-red-600 dark:text-red-400' : 'text-text-secondary'
        }`}
      >
        {message?.text ?? preview?.error ?? ''}
      </p>
    </div>
  );
}
