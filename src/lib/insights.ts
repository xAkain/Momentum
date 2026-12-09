import type { AnalyticsData } from './analytics';

/**
 * Insight generation is a pure function of analytics so the Weekly Review page
 * fetches once and derives insights locally (the old version issued N+1
 * queries inside `generateInsights` *and* re-fetched analytics).
 */
export interface InsightResult {
  insight: string;
  sourceData: string;
}

export function buildInsights(data: AnalyticsData): InsightResult[] {
  const insights: InsightResult[] = [];
  const { rangeDays, completionRate, scheduledOpportunities } = data;

  if (scheduledOpportunities === 0) {
    return [
      {
        insight: 'Nothing was scheduled in this period yet. Create a habit and complete it to start collecting insights.',
        sourceData: 'analytics.scheduledOpportunities=0',
      },
    ];
  }

  if (completionRate >= 80) {
    insights.push({
      insight: `You completed ${completionRate}% of your scheduled habits over the last ${rangeDays} days. That is excellent consistency.`,
      sourceData: `completionRate=${completionRate},scheduled=${scheduledOpportunities}`,
    });
  } else if (completionRate >= 50) {
    insights.push({
      insight: `Your completion rate is ${completionRate}% over the last ${rangeDays} days. Small improvements compound.`,
      sourceData: `completionRate=${completionRate},scheduled=${scheduledOpportunities}`,
    });
  } else {
    insights.push({
      insight: `You completed ${completionRate}% of what you scheduled. Pick one habit to protect tomorrow.`,
      sourceData: `completionRate=${completionRate},scheduled=${scheduledOpportunities}`,
    });
  }

  if (data.bestHabitName) {
    const best = data.habitPerformance.find((habit) => habit.name === data.bestHabitName);
    if (best) {
      insights.push({
        insight: `Your strongest habit is “${best.name}” at ${best.rate}% (${best.completed}/${best.scheduled} due).`,
        sourceData: `habit=${best.habitId},rate=${best.rate}`,
      });
    }
  }

  if (data.weakestHabitName && data.weakestHabitName !== data.bestHabitName) {
    const weakest = data.habitPerformance.find((habit) => habit.name === data.weakestHabitName);
    if (weakest) {
      insights.push({
        insight: `“${weakest.name}” is your weakest habit at ${weakest.rate}%. Consider a smaller target or fewer days.`,
        sourceData: `habit=${weakest.habitId},rate=${weakest.rate}`,
      });
    }
  }

  const longestCurrent = [...data.habitPerformance].sort((a, b) => b.currentStreak - a.currentStreak)[0];
  if (longestCurrent && longestCurrent.currentStreak >= 3) {
    const unit = longestCurrent.streakUnit === 'week' ? 'weeks' : 'days';
    insights.push({
      insight: `“${longestCurrent.name}” is on a ${longestCurrent.currentStreak}-${unit.replace(/s$/, '')} streak.`,
      sourceData: `habit=${longestCurrent.habitId},currentStreak=${longestCurrent.currentStreak}`,
    });
  }

  const topCategory = data.categoryPerformance.find((category) => category.scheduled > 0 && category.rate > 0);
  if (topCategory && data.categoryPerformance.length > 1) {
    insights.push({
      insight: `Your strongest category is ${topCategory.categoryName} at ${topCategory.rate}%.`,
      sourceData: `category=${topCategory.categoryId ?? 'none'},rate=${topCategory.rate}`,
    });
  }

  if (data.perfectDays > 0) {
    insights.push({
      insight: `You had ${data.perfectDays} perfect ${data.perfectDays === 1 ? 'day' : 'days'} where every scheduled habit was completed.`,
      sourceData: `perfectDays=${data.perfectDays}`,
    });
  }

  return insights;
}
