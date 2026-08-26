import { useState, useMemo } from 'react';
import { calculateDailyConsistency } from '../lib/streaks';
import type { HabitType, HabitCompletion } from '../types';

interface HeatmapProps {
  habits: HabitType[];
  completions: HabitCompletion[];
  onDayClick?: (date: Date, consistency: any) => void;
  habitId?: string;
  height?: number;
}

const LEVEL_COLORS = [
  'bg-stone-200 dark:bg-stone-800',  // 0
  'bg-emerald-200 dark:bg-emerald-900', // 1-25%
  'bg-emerald-300 dark:bg-emerald-800', // 26-50%
  'bg-emerald-400 dark:bg-emerald-700', // 51-75%
  'bg-emerald-500 dark:bg-emerald-600', // 76-99%
  'bg-emerald-600 dark:bg-emerald-400', // 100%
];

export function Heatmap({ habits, completions, onDayClick, habitId, height = 160 }: HeatmapProps) {
  const [hoveredDay, setHoveredDay] = useState<Date | null>(null);
  const [hoveredConsistency, setHoveredConsistency] = useState<any>(null);

  // Generate ~53 weeks of days (371 days)
  const days = useMemo(() => {
    const result: { date: Date; display: string }[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    // Start from 371 days ago
    const start = new Date(today);
    start.setDate(today.getDate() - 371);
    for (let i = 0; i < 371; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      result.push({
        date: new Date(d),
        display: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      });
    }
    return result;
  }, []);

  const getLevel = (date: Date) => {
    const consistency = calculateDailyConsistency(
      habitId ? habits.filter((h) => h.id === habitId) : habits,
      habitId ? completions.filter((c) => c.habit_id === habitId) : completions,
      date
    );
    const pct = consistency.consistencyPercent;
    if (pct === 0) return 0;
    if (pct <= 25) return 1;
    if (pct <= 50) return 2;
    if (pct <= 75) return 3;
    if (pct < 100) return 4;
    return 5;
  };

  const handleDayClick = (date: Date) => {
    const consistency = calculateDailyConsistency(
      habitId ? habits.filter((h) => h.id === habitId) : habits,
      habitId ? completions.filter((c) => c.habit_id === habitId) : completions,
      date
    );
    if (onDayClick) onDayClick(date, consistency);
  };

  // Month labels for top row
  const monthLabels = useMemo(() => {
    const labels = new Map<string, string>();
    for (const day of days) {
      const month = day.date.toLocaleDateString('en-US', { month: 'short' });
      const weekOfYear = Math.floor(day.date.getTime() / (1000 * 60 * 60 * 24 * 7));
      const key = weekOfYear.toString();
      if (!labels.has(key)) labels.set(key, month);
    }
    return Array.from(labels.entries()).map(([k, v]) => ({ week: Number(k), label: v }));
  }, [days]);

  return (
    <div className="w-full overflow-x-auto pb-2" style={{ scrollbarWidth: 'thin' }}>
      <div className="relative" style={{ minWidth: '700px', height }}>
        {/* Month labels */}
        <div className="flex pl-8 mb-1 text-[10px] font-bold text-text-tertiary tracking-wider">
          {monthLabels.map((m) => (
            <div key={m.week} className="flex-shrink-0 w-3 mx-[1px] text-center">{m.label}</div>
          ))}
        </div>

        {/* Main grid */}
        <div className="flex gap-1">
          {/* Weekday labels */}
          <div className="flex flex-col justify-between text-[10px] text-text-tertiary font-medium py-0.5 mr-1 leading-tight">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d) => (
              <div key={d} className="h-[14px] flex items-center justify-center">{d}</div>
            ))}
          </div>

          {/* Heatmap grid */}
          <div className="grid grid-cols-[repeat(53,minmax(0,1fr))] gap-[3px]">
            {days.map((day, i) => {
              const level = getLevel(day.date);
              const colorClass = LEVEL_COLORS[level];
              return (
                <button
                  key={i}
                  className={`w-3 h-3 rounded-[2px] ${colorClass} transition-all duration-200 hover:ring-2 hover:ring-offset-1 hover:ring-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500`}
                  onMouseEnter={() => {
                    setHoveredDay(day.date);
                    setHoveredConsistency(calculateDailyConsistency(
                      habitId ? habits.filter((h) => h.id === habitId) : habits,
                      habitId ? completions.filter((c) => c.habit_id === habitId) : completions,
                      day.date
                    ));
                  }}
                  onMouseLeave={() => { setHoveredDay(null); setHoveredConsistency(null); }}
                  onClick={() => handleDayClick(day.date)}
                  aria-label={`${day.display} — ${level > 0 ? Math.round(level * 20) : 0}% consistency`}
                  title={`${day.display}`}
                />
              );
            })}
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-2 mt-3 text-[10px] text-text-tertiary pl-8">
          <span>Less</span>
          {LEVEL_COLORS.map((cls, i) => (
            <span key={i} className={`w-3 h-3 rounded-[2px] ${cls}`} />
          ))}
          <span>More</span>
        </div>
      </div>

      {/* Tooltip */}
      {hoveredDay && hoveredConsistency && (
        <div className="fixed z-50 bg-text-primary text-white text-xs rounded-lg px-3 py-2 shadow-xl pointer-events-none" style={{ left: '50%', bottom: '10%' }}>
          <p className="font-bold mb-0.5">{hoveredDay.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
          <p className="text-[10px] opacity-90">{hoveredConsistency.completedCount} / {hoveredConsistency.scheduledCount} habits</p>
          <p className="text-[10px] opacity-90">{Math.round(hoveredConsistency.consistencyPercent)}% consistency</p>
          <p className="text-[10px] opacity-90">+{hoveredConsistency.xpEarned} XP</p>
        </div>
      )}
    </div>
  );
}
