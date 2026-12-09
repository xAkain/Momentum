import { useCallback, useMemo, useRef, useState } from 'react';
import { addDays, enumerateDays, formatDateKey, formatLongDate, startOfWeek, type DateKey } from '../lib/dates';
import { calculateDailyConsistency } from '../lib/streaks';
import { buildCompletionIndex, type CompletionIndex } from '../lib/completions';
import type { Habit, HabitCompletion } from '../types';

interface HeatmapProps {
  habits: Habit[];
  completions: HabitCompletion[];
  today: DateKey;
  onSelectDay?: (date: DateKey) => void;
  habitId?: string;
}

const WEEK_COUNT = 53;
const TOTAL_DAYS = WEEK_COUNT * 7;

const LEVEL_CLASSES = [
  'bg-stone-200 dark:bg-stone-800',
  'bg-emerald-200 dark:bg-emerald-900',
  'bg-emerald-300 dark:bg-emerald-800',
  'bg-emerald-400 dark:bg-emerald-700',
  'bg-emerald-500 dark:bg-emerald-600',
  'bg-emerald-600 dark:bg-emerald-400',
];

function levelForPercent(percent: number): number {
  if (percent <= 0) return 0;
  if (percent <= 25) return 1;
  if (percent <= 50) return 2;
  if (percent <= 75) return 3;
  if (percent < 100) return 4;
  return 5;
}

/**
 * Yearly consistency grid.
 *
 * Performance: one pass over the year builds a per-day summary map, instead of
 * rebuilding a Set of every completion inside each of 371 cells (and again on
 * every hover). Accessibility: a single roving tab stop with arrow-key
 * navigation rather than 371 tab stops.
 */
export function Heatmap({ habits, completions, today, onSelectDay, habitId }: HeatmapProps) {
  const [focusIndex, setFocusIndex] = useState<number>(() => TOTAL_DAYS - 1);
  const [activeDay, setActiveDay] = useState<DateKey | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);

  const visibleHabits = useMemo(
    () => (habitId ? habits.filter((habit) => habit.id === habitId) : habits),
    [habits, habitId],
  );

  const index: CompletionIndex = useMemo(() => {
    const source = habitId ? completions.filter((completion) => completion.habit_id === habitId) : completions;
    return buildCompletionIndex(source);
  }, [completions, habitId]);

  const dayStats = useMemo(() => {
    const start = addDays(startOfWeek(today), -7 * (WEEK_COUNT - 1));
    const stats = new Map<DateKey, { percent: number; completed: number; scheduled: number }>();
    for (const day of enumerateDays(start, today)) {
      const completedIds = new Set(index.get(day)?.keys() ?? []);
      const consistency = calculateDailyConsistency(visibleHabits, completedIds, day);
      stats.set(day, {
        percent: consistency.consistencyPercent,
        completed: consistency.completedCount,
        scheduled: consistency.scheduledCount,
      });
    }
    return { start, stats };
  }, [visibleHabits, index, today]);

  const days = useMemo(
    () => enumerateDays(dayStats.start, addDays(dayStats.start, TOTAL_DAYS - 1)),
    [dayStats.start],
  );

  const monthLabels = useMemo(() => {
    const labels: { column: number; label: string }[] = [];
    for (let week = 0; week < WEEK_COUNT; week += 1) {
      for (let weekday = 0; weekday < 7; weekday += 1) {
        const key = addDays(dayStats.start, week * 7 + weekday);
        if (key.endsWith('-01')) {
          labels.push({ column: week + 1, label: formatDateKey(key, { month: 'short' }) });
          break;
        }
      }
    }
    return labels;
  }, [dayStats.start]);

  const moveFocus = useCallback(
    (delta: number) => {
      setFocusIndex((current) => {
        const next = Math.min(days.length - 1, Math.max(0, current + delta));
        const button = gridRef.current?.querySelector<HTMLButtonElement>(`[data-day-index="${next}"]`);
        button?.focus();
        return next;
      });
    },
    [days.length],
  );

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault();
        moveFocus(-7);
        break;
      case 'ArrowRight':
        event.preventDefault();
        moveFocus(7);
        break;
      case 'ArrowUp':
        event.preventDefault();
        moveFocus(-1);
        break;
      case 'ArrowDown':
        event.preventDefault();
        moveFocus(1);
        break;
      case 'Home':
        event.preventDefault();
        moveFocus(-focusIndex);
        break;
      case 'End':
        event.preventDefault();
        moveFocus(days.length - 1 - focusIndex);
        break;
      default:
        break;
    }
  };

  const active = activeDay ? dayStats.stats.get(activeDay) : undefined;

  return (
    <div className="w-full">
      <div className="w-full overflow-x-auto pb-2" style={{ scrollbarWidth: 'thin' }}>
        <div className="min-w-[720px]">
          {/* Month labels aligned to week columns */}
          <div className="mb-1 flex pl-6 text-[10px] font-bold tracking-wider text-text-tertiary">
            <div
              className="grid flex-1 gap-[3px]"
              style={{ gridTemplateColumns: `repeat(${WEEK_COUNT}, minmax(0, 1fr))` }}
              aria-hidden
            >
              {Array.from({ length: WEEK_COUNT }, (_, week) => {
                const label = monthLabels.find((entry) => entry.column === week + 1);
                return (
                  <div key={week} className="w-3 text-left">
                    {label ? label.label : ''}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex gap-1">
            <div className="flex flex-col justify-between py-0.5 text-[10px] font-medium leading-tight text-text-tertiary" aria-hidden>
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
                <div key={`${day}-${i}`} className="flex h-[14px] w-4 items-center justify-center">
                  {day}
                </div>
              ))}
            </div>

            <div
              ref={gridRef}
              role="grid"
              aria-label="Yearly habit consistency"
              onKeyDown={handleKeyDown}
              className="grid flex-1 gap-[3px]"
              style={{
                gridTemplateColumns: `repeat(${WEEK_COUNT}, minmax(0, 1fr))`,
                gridTemplateRows: 'repeat(7, 14px)',
                gridAutoFlow: 'column',
              }}
            >
              {days.map((day, dayIndex) => {
                const stats = dayStats.stats.get(day);
                const isFuture = day > today;
                const level = isFuture ? -1 : levelForPercent(stats?.percent ?? 0);
                const isFocused = dayIndex === focusIndex;
                const label = `${formatLongDate(day)} — ${
                  isFuture
                    ? 'upcoming'
                    : stats && stats.scheduled > 0
                      ? `${stats.completed}/${stats.scheduled} habits, ${Math.round(stats.percent)}% consistency`
                      : 'nothing scheduled'
                }`;

                return (
                  <button
                    key={day}
                    type="button"
                    role="gridcell"
                    data-day-index={dayIndex}
                    tabIndex={isFocused ? 0 : -1}
                    aria-label={label}
                    title={formatDateKey(day, { month: 'short', day: 'numeric' })}
                    onFocus={() => {
                      setFocusIndex(dayIndex);
                      setActiveDay(day);
                    }}
                    onMouseEnter={() => setActiveDay(day)}
                    onMouseLeave={() => setActiveDay(null)}
                    onClick={() => {
                      setActiveDay(day);
                      onSelectDay?.(day);
                    }}
                    className={`h-3.5 w-full rounded-[2px] transition-all duration-200 hover:ring-2 hover:ring-emerald-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                      isFuture ? 'bg-stone-100 dark:bg-stone-900' : LEVEL_CLASSES[level]
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-text-tertiary">
        <div className="flex items-center gap-2">
          <span>Less</span>
          {LEVEL_CLASSES.map((className) => (
            <span key={className} className={`h-3 w-3 rounded-[2px] ${className}`} aria-hidden />
          ))}
          <span>More</span>
        </div>
        <p aria-live="polite" className="min-h-[1.25rem]">
          {activeDay
            ? `${formatDateKey(activeDay, { weekday: 'short', month: 'short', day: 'numeric' })}: ${
                active ? `${active.completed}/${active.scheduled} completed · ${Math.round(active.percent)}%` : 'no data'
              }`
            : 'Use arrow keys to move between days.'}
        </p>
      </div>
    </div>
  );
}
