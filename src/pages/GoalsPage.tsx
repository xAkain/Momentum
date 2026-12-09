import { useCallback, useEffect, useMemo, useState } from 'react';
import { Archive, Pencil, Plus, Target, Trash2 } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../context/AuthContext';
import { useHabitData } from '../hooks/useHabitData';
import { supabase } from '../lib/supabase';
import { addDays } from '../lib/dates';
import { computeGoalProgress, GOAL_WINDOW_DAYS } from '../lib/goals';
import type { Goal } from '../types';

interface GoalFormState {
  id: string | null;
  title: string;
  description: string;
  targetDate: string;
  habitIds: string[];
}

const emptyForm: GoalFormState = { id: null, title: '', description: '', targetDate: '', habitIds: [] };

export function GoalsPage() {
  const { user, today } = useAuth();
  const { habits, index, loading: habitsLoading, error: habitsError } = useHabitData({ rangeDays: 371, activeOnly: true });

  const [goals, setGoals] = useState<Goal[]>([]);
  const [links, setLinks] = useState<Map<string, string[]>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<GoalFormState>(emptyForm);
  const [showForm, setShowForm] = useState(false);

  const loadGoals = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    const { data: goalRows, error: goalsError } = await supabase
      .from('goals')
      .select('*')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (goalsError) {
      setError(goalsError.message);
      setLoading(false);
      return;
    }

    const rows = (goalRows ?? []) as Goal[];
    let linkMap = new Map<string, string[]>();
    if (rows.length > 0) {
      const { data: linkRows, error: linkError } = await supabase
        .from('goal_habits')
        .select('goal_id, habit_id')
        .in('goal_id', rows.map((goal) => goal.id));
      if (linkError) setError(linkError.message);
      linkMap = new Map();
      for (const link of linkRows ?? []) {
        const list = linkMap.get(link.goal_id) ?? [];
        list.push(link.habit_id);
        linkMap.set(link.goal_id, list);
      }
    }

    setGoals(rows);
    setLinks(linkMap);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void loadGoals();
  }, [loadGoals]);

  const windowFrom = addDays(today, -(GOAL_WINDOW_DAYS - 1));

  const cards = useMemo(
    () =>
      goals.map((goal) => {
        const linkedIds = links.get(goal.id) ?? [];
        return { goal, linkedIds, ...computeGoalProgress(habits, linkedIds, index, windowFrom, today) };
      }),
    [goals, links, habits, index, windowFrom, today],
  );

  const openCreate = () => {
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEdit = (goal: Goal, linkedIds: string[]) => {
    setForm({
      id: goal.id,
      title: goal.title,
      description: goal.description ?? '',
      targetDate: goal.target_date ?? '',
      habitIds: linkedIds,
    });
    setShowForm(true);
  };

  const toggleHabit = (habitId: string) => {
    setForm((current) => ({
      ...current,
      habitIds: current.habitIds.includes(habitId)
        ? current.habitIds.filter((id) => id !== habitId)
        : [...current.habitIds, habitId],
    }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user) return;
    const title = form.title.trim();
    if (!title) {
      setError('Give the goal a title.');
      return;
    }

    setSaving(true);
    setError(null);

    let goalId = form.id;
    const payload = {
      title,
      description: form.description.trim() || null,
      target_date: form.targetDate || null,
    };

    if (goalId) {
      const { error: updateError } = await supabase.from('goals').update(payload).eq('id', goalId);
      if (updateError) {
        setError(updateError.message);
        setSaving(false);
        return;
      }
      const { error: clearError } = await supabase.from('goal_habits').delete().eq('goal_id', goalId);
      if (clearError) {
        setError(clearError.message);
        setSaving(false);
        return;
      }
    } else {
      const { data, error: insertError } = await supabase
        .from('goals')
        .insert({ ...payload, user_id: user.id, is_active: true })
        .select()
        .single();
      if (insertError || !data) {
        setError(insertError?.message ?? 'Could not create goal');
        setSaving(false);
        return;
      }
      goalId = (data as Goal).id;
    }

    // Linked habits are saved for both create and edit (the old flow returned
    // early on create, so new goals never had any links).
    if (form.habitIds.length > 0) {
      const { error: linkError } = await supabase
        .from('goal_habits')
        .insert(form.habitIds.map((habitId) => ({ goal_id: goalId, habit_id: habitId })));
      if (linkError) {
        setError(linkError.message);
        setSaving(false);
        return;
      }
    }

    setSaving(false);
    setShowForm(false);
    setForm(emptyForm);
    await loadGoals();
  };

  const archiveGoal = async (goalId: string) => {
    const { error: archiveError } = await supabase.from('goals').update({ is_active: false }).eq('id', goalId);
    if (archiveError) setError(archiveError.message);
    else await loadGoals();
  };

  const deleteGoal = async (goal: Goal) => {
    if (!window.confirm(`Delete “${goal.title}”? Linked habits are not deleted.`)) return;
    const { error: deleteError } = await supabase.from('goals').delete().eq('id', goal.id);
    if (deleteError) setError(deleteError.message);
    else await loadGoals();
  };

  const isLoading = loading || habitsLoading;
  const banner = error ?? habitsError;

  return (
    <AppShell showHeader={false}>
      <div className="mx-auto max-w-4xl px-4 md:px-0">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">Goals</h1>
            <p className="mt-1 text-text-secondary">
              Progress is the average 30-day consistency of the habits linked to each goal.
            </p>
          </div>
          <Button variant="primary" size="sm" className="gap-1.5" onClick={openCreate}>
            <Plus size={16} strokeWidth={2.5} aria-hidden /> New goal
          </Button>
        </div>

        {banner && (
          <Card className="mb-6 border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-900/10">
            <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">
              {banner}
            </p>
            <button type="button" onClick={() => setError(null)} className="mt-1 text-xs text-red-600 hover:underline">
              Dismiss
            </button>
          </Card>
        )}

        {showForm && (
          <Card className="mb-6 p-5">
            <h2 className="mb-4 text-lg font-extrabold tracking-tight">{form.id ? 'Edit goal' : 'New goal'}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                id="goal-title"
                label="Goal title"
                value={form.title}
                onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                placeholder="Become interview-ready in DSA"
                required
              />
              <Input
                id="goal-description"
                label="Description"
                value={form.description}
                onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                placeholder="What does success look like?"
              />
              <Input
                id="goal-target-date"
                label="Target date"
                type="date"
                value={form.targetDate}
                onChange={(event) => setForm((current) => ({ ...current, targetDate: event.target.value }))}
              />

              <fieldset>
                <legend className="mb-2 text-xs font-bold uppercase tracking-wider text-text-tertiary">
                  Linked habits
                </legend>
                {habits.length === 0 ? (
                  <p className="text-sm text-text-secondary">Create a habit first, then link it here.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {habits.map((habit) => {
                      const selected = form.habitIds.includes(habit.id);
                      return (
                        <button
                          key={habit.id}
                          type="button"
                          onClick={() => toggleHabit(habit.id)}
                          aria-pressed={selected}
                          className={`min-h-[44px] rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                            selected
                              ? 'bg-emerald-600 text-white'
                              : 'bg-surface-subtle text-text-secondary hover:text-text-primary'
                          }`}
                        >
                          {habit.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </fieldset>

              <div className="flex gap-3 pt-2">
                <Button
                  variant="outline"
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setForm(emptyForm);
                  }}
                >
                  Cancel
                </Button>
                <Button variant="primary" type="submit" disabled={saving}>
                  {saving ? 'Saving…' : form.id ? 'Update goal' : 'Create goal'}
                </Button>
              </div>
            </form>
          </Card>
        )}

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2].map((key) => (
              <div key={key} className="h-48 animate-pulse rounded-2xl border border-subtle bg-surface" />
            ))}
          </div>
        ) : cards.length === 0 ? (
          <Card className="p-10 text-center">
            <Target size={40} className="mx-auto mb-4 text-text-tertiary" aria-hidden />
            <h2 className="mb-2 text-xl font-extrabold tracking-tight">No goals yet</h2>
            <p className="mb-4 text-sm text-text-secondary">
              Create a goal and link the habits that will get you there.
            </p>
            <Button variant="primary" onClick={openCreate}>
              Create goal
            </Button>
          </Card>
        ) : (
          <div className="space-y-6">
            {cards.map(({ goal, linkedIds, progress, habits: linked }) => (
              <Card key={goal.id} className="p-6">
                <div className="mb-4 flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-500 shadow-md shadow-indigo-500/20">
                    <Target size={22} className="text-white" strokeWidth={2.5} aria-hidden />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="truncate text-xl font-extrabold tracking-tight">{goal.title}</h2>
                      <div className="flex shrink-0 gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(goal, linkedIds)}
                          className="rounded-xl p-2 text-text-secondary hover:bg-surface-subtle"
                          aria-label={`Edit ${goal.title}`}
                        >
                          <Pencil size={16} aria-hidden />
                        </button>
                        <button
                          type="button"
                          onClick={() => archiveGoal(goal.id)}
                          className="rounded-xl p-2 text-text-secondary hover:bg-surface-subtle"
                          aria-label={`Archive ${goal.title}`}
                        >
                          <Archive size={16} aria-hidden />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteGoal(goal)}
                          className="rounded-xl p-2 text-text-secondary hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
                          aria-label={`Delete ${goal.title}`}
                        >
                          <Trash2 size={16} aria-hidden />
                        </button>
                      </div>
                    </div>
                    <p className="mt-1 text-sm text-text-secondary">{goal.description || 'No description'}</p>
                    {goal.target_date && (
                      <p className="mt-1 text-xs text-text-tertiary">
                        Target: {new Date(`${goal.target_date}T00:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC' })}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mb-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-text-tertiary">Progress</span>
                    <span className="text-2xl font-extrabold text-text-primary">{progress}%</span>
                  </div>
                  <div
                    className="h-3 overflow-hidden rounded-full bg-surface-subtle"
                    role="progressbar"
                    aria-valuenow={progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${goal.title} progress`}
                  >
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600
                      "
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-text-tertiary">Average consistency of linked habits, last 30 days.</p>
                </div>

                <div className="border-t border-subtle pt-4">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-text-tertiary">Linked habits</p>
                  {linked.length === 0 ? (
                    <p className="text-xs text-text-tertiary">
                      No habits linked yet — use Edit to connect them.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {linked.map((entry) => (
                        <li key={entry.habitId} className="flex items-center gap-3">
                          <span className="max-w-[45%] truncate text-sm font-medium text-text-primary">
                            {entry.name}
                          </span>
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-subtle">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600"
                              style={{ width: `${entry.rate}%` }}
                            />
                          </div>
                          <span className="w-10 text-right text-xs font-bold text-text-tertiary">{entry.rate}%</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
