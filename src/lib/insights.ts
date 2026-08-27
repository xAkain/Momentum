import { getAnalyticsData } from './analytics';
import { calculateStreak } from './streaks';
import { supabase } from './supabase';

export interface InsightResult {
  insight: string;
  sourceData: string;
}

export async function generateInsights(userId: string): Promise<InsightResult[]> {
  const insights: InsightResult[] = [];

  try {
    const analytics = await getAnalyticsData(userId, 7);

    // Completion rate insight (always real)
    if (analytics.completionRate >= 80) {
      insights.push({
        insight: `You completed ${analytics.completionRate}% of your scheduled habits this week. That's excellent consistency.`,
        sourceData: `analytics.completionRate=${analytics.completionRate}`,
      });
    } else if (analytics.completionRate >= 50) {
      insights.push({
        insight: `Your completion rate is ${analytics.completionRate}% this week. Small improvements compound over time.`,
        sourceData: `analytics.completionRate=${analytics.completionRate}`,
      });
    } else {
      insights.push({
        insight: `This week shows ${analytics.completionRate}% completion. Focus on just one habit tomorrow.`,
        sourceData: `analytics.completionRate=${analytics.completionRate}`,
      });
    }

    // Best habit insight
    if (analytics.bestHabitName && analytics.bestHabitName !== '--') {
      insights.push({
        insight: `Your strongest habit this period is "${analytics.bestHabitName}".`,
        sourceData: `analytics.bestHabitName=${analytics.bestHabitName}`,
      });
    }

    // Most productive day insight
    if (analytics.bestWeekdayName && analytics.bestWeekdayName !== '--') {
      insights.push({
        insight: `You are most consistent on ${analytics.bestWeekdayName}s.`,
        sourceData: `analytics.bestWeekdayName=${analytics.bestWeekdayName}`,
      });
    }

    // Real streak insight using calculateStreak for the first active habit
    let maxCurrentStreak = 0;
    try {
      const { data: habitsData } = await supabase.from('habits').select('*').eq('user_id', userId).eq('is_active', true);
      const habitsList = habitsData || [];
      for (const h of habitsList) {
        const { data: comps } = await supabase.from('habit_completions').select('*').eq('habit_id', h.id).gte('completed_at', new Date(new Date().setDate(new Date().getDate() - 60)).toISOString());
        const streakResult = calculateStreak(h, comps || []);
        if (streakResult.currentStreak > maxCurrentStreak) maxCurrentStreak = streakResult.currentStreak;
      }
    } catch {
      // Ignore streak fetch errors
    }

    if (maxCurrentStreak >= 3) {
      insights.push({
        insight: `You have maintained a ${maxCurrentStreak}-day streak on at least one habit.`,
        sourceData: `streak.currentStreak=${maxCurrentStreak}`,
      });
    }

    // Category performance insight
    if (analytics.categoryPerformance && analytics.categoryPerformance.length > 0) {
      const topCategory = analytics.categoryPerformance.sort((a: any, b: any) => b.rate - a.rate)[0];
      if (topCategory && topCategory.categoryName !== '--' && topCategory.rate > 0) {
        insights.push({
          insight: `Your strongest category is ${topCategory.categoryName} (${topCategory.rate}%).`,
          sourceData: `analytics.categoryPerformance.top=${topCategory.categoryName}:${topCategory.rate}`,
        });
      }
    }

    // Weakest habit insight
    if (analytics.weakestHabitName && analytics.weakestHabitName !== '--') {
      insights.push({
        insight: `Your habit "${analytics.weakestHabitName}" may need attention this week.`,
        sourceData: `analytics.weakestHabitName=${analytics.weakestHabitName}`,
      });
    }

    // If no insights generated (shouldn't happen with the above, but safeguard)
    if (insights.length === 0) {
      insights.push({
        insight: 'Keep tracking for a little longer to unlock personalized insights.',
        sourceData: 'insufficient_data',
      });
    }

  } catch (e) {
    insights.push({ insight: 'Keep tracking for a little longer to unlock insights.', sourceData: 'error' });
  }

  return insights;
}
