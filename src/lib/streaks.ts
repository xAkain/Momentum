import type { HabitType, HabitCompletion } from '../types';

export interface StreakResult {
  currentStreak: number;
  longestStreak: number;
  streakBreaks: Date[];
  lastCompletedDate: string | null;
  freezeUsesRemaining: number;
  freezeUsedToday: boolean;
}

export interface DailyConsistency {
  date: string;
  scheduledCount: number;
  completedCount: number;
  consistencyPercent: number;
  completedHabitIds: string[];
  missedHabitIds: string[];
  restDay: boolean;
  xpEarned: number;
  streakAtDay: number;
}

function getScheduledDaysForHabit(habit: HabitType, date: Date): boolean {
  const dayOfWeek = date.getDay(); // 0 = Sun, 6 = Sat
  
  if (habit.is_paused) return false;
  
  // Check rest days
  if (habit.rest_days?.includes(dayOfWeek)) return false;
  
  switch (habit.schedule_type) {
    case 'daily': return true;
    case 'weekdays': return dayOfWeek >= 1 && dayOfWeek <= 5;
    case 'specific_days': return habit.days_of_week?.includes(dayOfWeek) ?? false;
    case 'weekly':
      // Simplified: assume the start of the week (Sunday) counts
      const startOfWeek = new Date(date);
      startOfWeek.setDate(date.getDate() - dayOfWeek);
      return Math.floor((date.getTime() - startOfWeek.getTime()) / (1000 * 60 * 60 * 24 * 7)) < habit.times_per_week;
    case 'custom': return habit.days_of_week?.includes(dayOfWeek) ?? false;
    default: return true;
  }
}

export function calculateStreak(
  habit: HabitType,
  completions: HabitCompletion[],
  freezesUsed?: Date[]
): StreakResult {
  if (!completions || completions.length === 0) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      streakBreaks: [],
      lastCompletedDate: null,
      freezeUsesRemaining: habit.freeze_uses_remaining || 3,
      freezeUsedToday: false,
    };
  }

  // Sort completions by date (ascending)
  const sortedCompletions = [...completions].sort((a, b) => new Date(a.completed_at).getTime() - new Date(b.completed_at).getTime());
  
  // Extract unique completion dates
  const completedDates = new Set<string>();
  for (const c of sortedCompletions) {
    const d = new Date(c.completed_at);
    completedDates.add(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`);
  }

  // Build a timeline of scheduled days from the earliest completion back to 365 days ago
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const earliestCompletion = new Date(sortedCompletions[0].completed_at);
  earliestCompletion.setHours(0, 0, 0, 0);
  
  const startDate = new Date(earliestCompletion);
  
  // Walk backward from today
  let currentStreak = 0;
  let streakBreaks: Date[] = [];
  
  const checks: Date[] = [];
  for (let d = new Date(today); d >= startDate; d.setDate(d.getDate() - 1)) {
    checks.push(new Date(d));
  }
  
  // Calculate current streak by walking backward from today
  let streakCount = 0;
  const freezeSet = new Set(freezesUsed?.map((f) => `${f.getFullYear()}-${f.getMonth()}-${f.getDate()}`) || []);
  
  for (const checkDate of checks) {
    const isScheduled = getScheduledDaysForHabit(habit, checkDate);
    const dateKey = `${checkDate.getFullYear()}-${checkDate.getMonth()}-${checkDate.getDate()}`;
    const completed = completedDates.has(dateKey);
    const frozen = freezeSet.has(dateKey);
    
    if (!isScheduled) {
      // Non-scheduled day - don't break streak
      if (completed) streakCount++;
      continue;
    }
    
    if (completed || frozen) {
      streakCount++;
    } else {
      // Missed scheduled day without freeze - streak breaks
      if (streakCount > 0) {
        streakBreaks.push(new Date(checkDate));
      }
      streakCount = 0;
    }
  }
  
  currentStreak = streakCount;
  
  // Calculate longest streak from the full timeline
  let maxStreak = 0;
  let tempStreak = 0;
  
  for (const checkDate of checks) {
    const isScheduled = getScheduledDaysForHabit(habit, checkDate);
    const dateKey = `${checkDate.getFullYear()}-${checkDate.getMonth()}-${checkDate.getDate()}`;
    const completed = completedDates.has(dateKey);
    const frozen = freezeSet.has(dateKey);
    
    if (!isScheduled) {
      if (completed) tempStreak++;
      continue;
    }
    
    if (completed || frozen) {
      tempStreak++;
      if (tempStreak > maxStreak) maxStreak = tempStreak;
    } else {
      tempStreak = 0;
    }
  }
  
  return {
    currentStreak,
    longestStreak: maxStreak,
    streakBreaks,
    lastCompletedDate: sortedCompletions.length > 0 ? sortedCompletions[sortedCompletions.length - 1].completed_at : null,
    freezeUsesRemaining: Math.max(0, (habit.freeze_uses_remaining || 3) - (freezeSet?.size || 0)),
    freezeUsedToday: false,
  };
}

export function calculateDailyConsistency(
  habits: HabitType[],
  completions: HabitCompletion[],
  date?: Date
): DailyConsistency {
  const d = date ? new Date(date) : new Date();
  d.setHours(0, 0, 0, 0);
  
  let scheduledCount = 0;
  let completedCount = 0;
  const completedHabitIds: string[] = [];
  const missedHabitIds: string[] = [];
  const restDays: string[] = [];
  
  const completedIds = new Set(completions.map((c) => c.habit_id));
  
  for (const habit of habits) {
    if (!habit.is_active || habit.is_paused) continue;
    
    const isScheduled = getScheduledDaysForHabit(habit, d);
    
    if (!isScheduled) {
      // Check if it's a rest day
      const dayOfWeek = d.getDay();
      if (habit.rest_days?.includes(dayOfWeek)) {
        restDays.push(habit.id);
      }
      continue;
    }
    
    scheduledCount++;
    
    const completed = completedIds.has(habit.id);
    if (completed) {
      completedCount++;
      completedHabitIds.push(habit.id);
    } else {
      missedHabitIds.push(habit.id);
    }
  }
  
  const consistencyPercent = scheduledCount > 0 ? (completedCount / scheduledCount) * 100 : 0;
  
  return {
    date: d.toISOString().split('T')[0],
    scheduledCount,
    completedCount,
    consistencyPercent,
    completedHabitIds,
    missedHabitIds,
    restDay: scheduledCount === 0 && restDays.length > 0,
    xpEarned: completedCount * 10,
    streakAtDay: 0, // Will be calculated separately
  };
}
