import { useEffect, useRef, useState } from 'react';
import { addDays, type DateKey } from '../lib/dates';
import { buildCompletionIndex, type CompletionIndex } from '../lib/completions';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import type { Habit, HabitCompletion } from '../types';

interface Options {
  /** How many days of completions to load (ending today). */
  rangeDays?: number;
  /** Only fetch active habits (dashboard/calendar/heatmap). */
  activeOnly?: boolean;
  enabled?: boolean;
}

interface HabitData {
  habits: Habit[];
  completions: HabitCompletion[];
  index: CompletionIndex;
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
}

const EMPTY_INDEX: CompletionIndex = new Map();

/**
 * Shared loader for habit + completion data.
 *
 * Replaces the per-page copies that each issued their own queries (the
 * dashboard alone ran up to 7×N sequential requests). Two requests, one index,
 * cancellable.
 */
export function useHabitData({ rangeDays = 371, activeOnly = false, enabled = true }: Options = {}): HabitData {
  const { user, today } = useAuth();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [completions, setCompletions] = useState<HabitCompletion[]>([]);
  const [index, setIndex] = useState<CompletionIndex>(EMPTY_INDEX);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const load = async () => {
    if (!user || !enabled) {
      setLoading(false);
      return;
    }
    const current = ++requestId.current;
    setLoading(true);
    setError(null);

    const from: DateKey = addDays(today, -(rangeDays - 1));

    const habitsQuery = supabase.from('habits').select('*').eq('user_id', user.id).order('sort_order');
    const [habitsResult, completionsResult] = await Promise.all([
      activeOnly ? habitsQuery.eq('is_active', true) : habitsQuery,
      supabase
        .from('habit_completions')
        .select('*')
        .eq('user_id', user.id)
        .gte('completed_on', from)
        .lte('completed_on', today)
        .order('completed_on', { ascending: true }),
    ]);

    if (current !== requestId.current) return; // superseded

    if (habitsResult.error || completionsResult.error) {
      setError(habitsResult.error?.message ?? completionsResult.error?.message ?? 'Failed to load data');
      setLoading(false);
      return;
    }

    const nextHabits = (habitsResult.data ?? []) as Habit[];
    const nextCompletions = (completionsResult.data ?? []) as HabitCompletion[];
    setHabits(nextHabits);
    setCompletions(nextCompletions);
    setIndex(buildCompletionIndex(nextCompletions));
    setLoading(false);
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, today, rangeDays, activeOnly, enabled]);

  return { habits, completions, index, loading, error, reload: load };
}
