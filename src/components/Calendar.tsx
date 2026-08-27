import { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { calculateDailyConsistency } from '../lib/streaks';
import type { HabitType, HabitCompletion } from '../types';

interface CalendarProps {
  habits: HabitType[];
  completions: HabitCompletion[];
  onSelectDay?: (date: Date, consistency: any) => void;
}

export function Calendar({ habits, completions, onSelectDay }: CalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const monthDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startDayOfWeek = firstDay.getDay();

    const days: { date: Date; inMonth: boolean; label: string }[] = [];
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      const d = new Date(year, month, -i);
      days.push({ date: d, inMonth: false, label: d.getDate().toString() });
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push({ date: new Date(year, month, i), inMonth: true, label: i.toString() });
    }
    const remaining = (7 - (days.length % 7)) % 7;
    for (let i = 1; i <= remaining; i++) {
      const d = new Date(year, month + 1, i);
      days.push({ date: d, inMonth: false, label: i.toString() });
    }
    return days;
  }, [currentMonth]);

  const getDayInfo = (date: Date) => {
    const consistency = calculateDailyConsistency(habits, completions, date);
    const pct = consistency.consistencyPercent;
    const scheduled = consistency.scheduledCount;
    const completed = consistency.completedCount;

    let level = 0;
    if (scheduled === 0) {
      level = -1; // No scheduled / rest
    } else if (pct === 100) {
      level = 5;
    } else if (pct === 0) {
      level = 0;
    } else if (pct <= 25) {
      level = 1;
    } else if (pct <= 50) {
      level = 2;
    } else if (pct <= 75) {
      level = 3;
    } else {
      level = 4;
    }

    return { consistency, level, scheduled, completed, pct };
  };

  const LEVEL_COLORS = [
    'bg-stone-200 dark:bg-stone-700 text-text-secondary',
    'bg-emerald-100 dark:bg-emerald-900 text-emerald-700',
    'bg-emerald-200 dark:bg-emerald-800 text-emerald-600',
    'bg-emerald-300 dark:bg-emerald-700 text-emerald-800',
    'bg-emerald-400 dark:bg-emerald-600 text-text-primary',
    'bg-emerald-600 dark:bg-emerald-400 text-white',
  ];

  const REST_COLOR = 'bg-amber-50 dark:bg-amber-900/10 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800';

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={() => {
            const m = new Date(currentMonth);
            m.setMonth(m.getMonth() - 1);
            setCurrentMonth(m);
          }}
          className="p-2 rounded-xl hover:bg-surface-subtle text-text-secondary transition-colors"
          aria-label="Previous month"
        >
          <ChevronLeft size={18} />
        </button>
        <h2 className="text-lg font-extrabold tracking-tight">
          {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        </h2>
        <button
          onClick={() => {
            const m = new Date(currentMonth);
            m.setMonth(m.getMonth() + 1);
            setCurrentMonth(m);
          }}
          className="p-2 rounded-xl hover:bg-surface-subtle text-text-secondary transition-colors"
          aria-label="Next month"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-1">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d) => (
          <div key={d} className="text-center text-[10px] font-bold text-text-tertiary tracking-wider">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {monthDays.map((day, i) => {
          const info = getDayInfo(day.date);
          const isToday = new Date().toDateString() === day.date.toDateString();
          const isRestOrNone = info.level === -1;
          const isPerfect = info.level === 5;


          const baseClass = isRestOrNone
            ? REST_COLOR
            : day.inMonth
              ? LEVEL_COLORS[info.level] || LEVEL_COLORS[0]
              : 'bg-surface-subtle text-text-tertiary opacity-40';

          return (
            <button
              key={i}
              className={`relative aspect-square rounded-lg text-xs font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-emerald-400 ${isToday ? 'ring-2 ring-emerald-500 ring-offset-1' : ''} ${baseClass}`}
              onClick={() => {
                if (onSelectDay) onSelectDay(day.date, info.consistency);
              }}
              aria-label={`${day.date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} — ${isRestOrNone ? 'rest/no scheduled' : info.scheduled > 0 ? `${Math.round(info.pct)}% consistency` : '0% consistency'} (${info.completed}/${info.scheduled})`}
            >
              <span className="absolute top-1 left-1 text-[8px] opacity-70 font-medium">{day.label}</span>

              {/* Status indicators */}
              {!isRestOrNone && info.scheduled > 0 && (
                <div className="absolute bottom-1 right-1 flex gap-[2px]">
                  {isPerfect && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 dark:bg-emerald-200" title="Perfect" />
                  )}
                  {!isPerfect && info.completed > 0 && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" title="Completed" />
                  )}
                  {info.completed === 0 && (
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400" title="Missed" />
                  )}
                </div>
              )}

              {isRestOrNone && (
                <span className="absolute bottom-1 right-1 text-[7px] font-bold opacity-60">—</span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2 mt-3 text-[10px] text-text-tertiary">
        <span>Less</span>
        {LEVEL_COLORS.map((cls, i) => (
          <span key={i} className={`w-3 h-3 rounded-md ${cls}`} />
        ))}
        <span>More</span>
        <span className="mx-1 text-subtle">|</span>
        <span className={`w-3 h-3 rounded-md ${REST_COLOR.split(' ')[0]}`} title="Rest / No scheduled" />
        <span>Rest</span>
      </div>
    </div>
  );
}
