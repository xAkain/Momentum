import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { addDays, formatDateKey, formatMonthLabel, startOfWeek, weekdayOf, type DateKey } from '../lib/dates';
import { calculateDailyConsistency } from '../lib/streaks';
import { buildCompletionIndex } from '../lib/completions';
import { isRestDay, isScheduledOn } from '../lib/schedule';
import type { Habit, HabitCompletion } from '../types';

interface CalendarProps {
  habits: Habit[];
  completions: HabitCompletion[];
  today: DateKey;
  onSelectDay?: (date: DateKey) => void;
}

const LEVEL_CLASSES = [
  'bg-stone-200 dark:bg-stone-700 text-text-secondary',
  'bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200',
  'bg-emerald-200 dark:bg-emerald-800 text-emerald-800 dark:text-emerald-100',
  'bg-emerald-300 dark:bg-emerald-700 text-emerald-900 dark:text-emerald-50',
  'bg-emerald-400 dark:bg-emerald-600 text-text-primary dark:text-white',
  'bg-emerald-600 dark:bg-emerald-400 text-white dark:text-emerald-950',
];

const REST_CLASS =
  'bg-amber-50 dark:bg-amber-900/10 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800';

const WEEKDAY_HEADERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/** Month grid driven by the same schedule/consistency rules as the heatmap. */
export function Calendar({ habits, completions, today, onSelectDay }: CalendarProps) {
  const [monthKey, setMonthKey] = useState<DateKey>(`${today.slice(0, 7)}-01`);

  const index = useMemo(() => buildCompletionIndex(completions), [completions]);

  const days = useMemo(() => {
    const firstOfMonth = new Date(`${monthKey}T00:00:00Z`);
    const year = firstOfMonth.getUTCFullYear();
    const month = firstOfMonth.getUTCMonth();
    const firstKey = `${year}-${String(month + 1).padStart(2, '0')}-01`;
    const nextMonthKey = `${month === 11 ? year + 1 : year}-${String(((month + 1) % 12) + 1).padStart(2, '0')}-01`;
    const lastKey = addDays(nextMonthKey, -1);
    const gridStart = startOfWeek(firstKey);
    const gridEnd = addDays(startOfWeek(lastKey), 6);

    const cells: { key: DateKey; inMonth: boolean }[] = [];
    for (let cursor = gridStart; cursor <= gridEnd; cursor = addDays(cursor, 1)) {
      cells.push({ key: cursor, inMonth: cursor.slice(0, 7) === firstKey.slice(0, 7) });
    }
    return { cells, firstKey };
  }, [monthKey]);

  const shiftMonth = (delta: number) => {
    const first = new Date(`${days.firstKey}T00:00:00Z`);
    first.setUTCMonth(first.getUTCMonth() + delta);
    setMonthKey(`${first.toISOString().slice(0, 7)}-01`);
  };

  return (
    <div className="w-full">
      <div className="mb-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => shiftMonth(-1)}
          className="rounded-xl p-2 text-text-secondary transition-colors hover:bg-surface-subtle"
          aria-label="Previous month"
        >
          <ChevronLeft size={18} aria-hidden />
        </button>
        <h2 className="text-lg font-extrabold tracking-tight">{formatMonthLabel(days.firstKey)}</h2>
        <button
          type="button"
          onClick={() => shiftMonth(1)}
          className="rounded-xl p-2 text-text-secondary transition-colors hover:bg-surface-subtle"
          aria-label="Next month"
        >
          <ChevronRight size={18} aria-hidden />
        </button>
      </div>

      <div className="mb-1 grid grid-cols-7 gap-1" aria-hidden>
        {WEEKDAY_HEADERS.map((day, i) => (
          <div key={`${day}-${i}`} className="text-center text-[10px] font-bold tracking-wider text-text-tertiary">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {days.cells.map(({ key, inMonth }) => {
          const completedIds = new Set(index.get(key)?.keys() ?? []);
          const consistency = calculateDailyConsistency(habits, completedIds, key);
          const scheduled = habits.filter((habit) => isScheduledOn(habit, key));
          const rest = scheduled.length === 0 && habits.some((habit) => isRestDay(habit, key));
          const isToday = key === today;
          const isFuture = key > today;

          const percent = consistency.consistencyPercent;
          const level = percent === 100 ? 5 : percent === 0 ? 0 : percent <= 25 ? 1 : percent <= 50 ? 2 : percent <= 75 ? 3 : 4;
          const baseClass = !inMonth
            ? 'bg-surface-subtle text-text-tertiary opacity-40'
            : rest
              ? REST_CLASS
              : isFuture
                ? 'bg-surface-subtle text-text-tertiary'
                : LEVEL_CLASSES[level];

          const description = !inMonth
            ? formatDateKey(key, { month: 'long', day: 'numeric' })
            : rest
              ? `${formatDateKey(key, { month: 'long', day: 'numeric' })} — rest day`
              : `${formatDateKey(key, { month: 'long', day: 'numeric' })} — ${consistency.completedCount}/${consistency.scheduledCount} habits (${percent}%)`;

          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectDay?.(key)}
              aria-label={description}
              aria-current={isToday ? 'date' : undefined}
              className={`relative aspect-square rounded-lg text-xs font-semibold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                isToday ? 'ring-2 ring-emerald-500 ring-offset-1 ring-offset-background' : ''
              } ${baseClass} ${isFuture ? 'cursor-default' : ''}`}
            >
              <span className="absolute left-1 top-1 text-[9px] font-medium opacity-70">{weekdayOf(key) === 0 ? key.slice(8) : key.slice(8).replace(/^0/, '')}</span>
              {inMonth && !rest && consistency.scheduledCount > 0 && (
                <span
                  className={`absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full ${
                    consistency.completedCount === consistency.scheduledCount
                      ? 'bg-emerald-300 dark:bg-emerald-200'
                      : consistency.completedCount > 0
                        ? 'bg-emerald-600 dark:bg-emerald-500'
                        : 'bg-amber-400'
                  }`}
                  aria-hidden
                />
              )}
              {rest && inMonth && (
                <span className="absolute bottom-1 right-1 text-[7px] font-bold opacity-60" aria-hidden>
                  —
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] text-text-tertiary">
        <span>Less</span>
        {LEVEL_CLASSES.map((className) => (
          <span key={className} className={`h-3 w-3 rounded-md ${className}`} aria-hidden />
        ))}
        <span>More</span>
        <span className="mx-1 text-subtle">|</span>
        <span className={`h-3 w-3 rounded-md ${REST_CLASS}`} aria-hidden />
        <span>Rest day</span>
      </div>
    </div>
  );
}
