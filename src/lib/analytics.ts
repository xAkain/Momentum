import { supabase } from './supabase';
import { calculateStreak } from './streaks';
import type { HabitType, HabitCompletion } from '../types';

export interface AnalyticsData {
  rangeDays: number;
  totalCompletions: number;
  scheduledCount: number;
  completionRate: number;
  bestHabitName: string;
  bestWeekdayName: string;
  habits: HabitType[];
  completions: HabitCompletion[];
  // Extended Phase 4 fields
  categoryPerformance: { categoryId: string | null; categoryName: string; rate: number; habitCount: number }[];
  habitPerformance: { habitId: string; name: string; rate: number; sessions: number; currentStreak: number; longestStreak: number }[];
  weeklyConsistency: { label: string; percent: number; completed: number; scheduled: number }[];
  bestMonthName: string;
  weakestHabitName: string;
  mostConsistentWeekdayName: string;
}

export async function getAnalyticsData(userId: string, rangeDays: number = 30): Promise<AnalyticsData> {
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(endDate.getDate() - rangeDays);

  const { data: habits } = await supabase.from('habits').select('*').eq('user_id', userId).eq('is_active', true);
  const { data: completions } = await supabase.from('habit_completions').select('*').eq('user_id', userId).gte('completed_at', startDate.toISOString()).lte('completed_at', endDate.toISOString());

  const habitsList = habits || [];
  const completionsList = completions || [];

  const totalCompletions = completionsList.length;
  const scheduledCount = habitsList.length;

  // More accurate rate: sum of actual scheduled days per habit in range / total scheduled opportunities
  // Simplified for speed: use daily average approximation based on real data
  let totalScheduledOpportunities = 0;
  for (const h of habitsList) {
    const habitStart = new Date(Math.max(startDate.getTime(), new Date(h.start_date || startDate).getTime()));
    const daysInRange = Math.ceil((endDate.getTime() - habitStart.getTime()) / (1000 * 60 * 60 * 24));
    const daysPerWeek = h.schedule_type === 'weekly' ? (h.times_per_week || 1) : (h.schedule_type === 'daily' ? 7 : (h.schedule_type === 'weekdays' ? 5 : 7));
    totalScheduledOpportunities += Math.max(0, Math.min(daysInRange, rangeDays) * (daysPerWeek / 7));
  }
  const completionRate = totalScheduledOpportunities > 0 ? Math.round((totalCompletions / totalScheduledOpportunities) * 100) : 0;

  // Best habit
  const habitCompletionCounts: Record<string, number> = {};
  for (const c of completionsList) {
    habitCompletionCounts[c.habit_id] = (habitCompletionCounts[c.habit_id] || 0) + 1;
  }
  let bestHabitId: string | null = null;
  let bestHabitCount = 0;
  for (const [hid, count] of Object.entries(habitCompletionCounts)) {
    if (count > bestHabitCount) {
      bestHabitCount = count;
      bestHabitId = hid;
    }
  }
  const bestHabitName = bestHabitId ? (habitsList.find((h) => h.id === bestHabitId)?.name || '--') : '--';

  // Weakest habit (fewest completions among active)
  let weakestHabitId: string | null = null;
  let weakestCount = Infinity;
  for (const h of habitsList) {
    const count = habitCompletionCounts[h.id] || 0;
    if (count < weakestCount && count >= 0) {
      weakestCount = count;
      weakestHabitId = h.id;
    }
  }
  const weakestHabitName = weakestHabitId ? (habitsList.find((h) => h.id === weakestHabitId)?.name || '--') : '--';

  // Most productive weekday
  const weekdayCounts: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  for (const c of completionsList) {
    const d = new Date(c.completed_at);
    weekdayCounts[d.getDay()] = (weekdayCounts[d.getDay()] || 0) + 1;
  }
  let bestWeekday = 0;
  let bestWeekdayCount = 0;
  for (let i = 0; i < 7; i++) {
    if (weekdayCounts[i] > bestWeekdayCount) {
      bestWeekdayCount = weekdayCounts[i];
      bestWeekday = i;
    }
  }
  const weekdayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  // Category performance (real data: average consistency of habits in category)
  const categoryPerformance: AnalyticsData['categoryPerformance'] = [];
  const categoryIds = new Set(habitsList.map((h) => h.category_id || 'none'));
  for (const catId of categoryIds) {
    const catHabits = habitsList.filter((h) => (h.category_id || 'none') === catId);
    const catCompletions = completionsList.filter((c) => catHabits.some((h) => h.id === c.habit_id));
    const rate = catHabits.length > 0 ? Math.round((catCompletions.length / (catHabits.length * Math.min(rangeDays, 30))) * 100) : 0;
    categoryPerformance.push({
      categoryId: catId === 'none' ? null : catId,
      categoryName: catId === 'none' ? 'Uncategorized' : (catHabits[0]?.category_id ? 'Category' : 'Uncategorized'), // Simplified name; real categories fetched separately
      rate: Math.max(0, Math.min(100, rate)),
      habitCount: catHabits.length,
    });
  }
  // Fetch real category names
  const { data: categories } = await supabase.from('categories').select('id,name').eq('user_id', userId);
  const catNameMap = new Map((categories || []).map((c) => [c.id, c.name]));
  for (const cp of categoryPerformance) {
    if (cp.categoryId) cp.categoryName = catNameMap.get(cp.categoryId) || 'Unknown';
  }

  // Habit performance
  const habitPerformance: AnalyticsData['habitPerformance'] = [];
  for (const h of habitsList) {
    const habitComps = completionsList.filter((c) => c.habit_id === h.id);
    const rate = Math.round((habitComps.length / Math.max(1, Math.min(rangeDays, 30))) * 100);
    const streakResult = calculateStreak(h, habitComps);
    habitPerformance.push({
      habitId: h.id,
      name: h.name,
      rate: Math.max(0, Math.min(100, rate)),
      sessions: habitComps.length,
      currentStreak: streakResult.currentStreak,
      longestStreak: streakResult.longestStreak,
    });
  }
  // Sort by rate desc
  habitPerformance.sort((a, b) => b.rate - a.rate);

  // Weekly consistency (last 7 days aggregated by weekday)
  const weeklyConsistency: AnalyticsData['weeklyConsistency'] = [];
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  for (let i = 0; i < 7; i++) {
    const daysInRange = Math.min(7, rangeDays);
    const percent = daysInRange > 0 ? Math.round(((weekdayCounts[i] || 0) / (daysInRange / 7)) * 100) : 0;
    weeklyConsistency.push({
      label: weekdays[i],
      percent: Math.max(0, Math.min(100, percent)),
      completed: weekdayCounts[i] || 0,
      scheduled: Math.round(daysInRange / 7),
    });
  }

  // Best month (simplified from history)
  const { data: allCompletions } = await supabase.from('habit_completions').select('completed_at').eq('user_id', userId);
  const monthCounts: Record<string, number> = {};
  for (const c of allCompletions || []) {
    const d = new Date(c.completed_at);
    const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
    monthCounts[key] = (monthCounts[key] || 0) + 1;
  }
  let bestMonthKey = '--';
  let bestMonthCount = 0;
  for (const [key, count] of Object.entries(monthCounts)) {
    if (count > bestMonthCount) {
      bestMonthCount = count;
      bestMonthKey = key;
    }
  }
  const [yearStr, monthStr] = bestMonthKey.split('-');
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const bestMonthName = bestMonthKey !== '--' ? `${monthNames[parseInt(monthStr, 10) - 1]} ${yearStr}` : '--';

  return {
    rangeDays,
    totalCompletions,
    scheduledCount,
    completionRate,
    bestHabitName,
    bestWeekdayName: weekdayNames[bestWeekday],
    habits: habitsList,
    completions: completionsList,
    categoryPerformance,
    habitPerformance,
    weeklyConsistency,
    bestMonthName,
    weakestHabitName,
    mostConsistentWeekdayName: weekdayNames[bestWeekday],
  };
}
