import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Archive, Filter, Flame, Pause, Play, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { HabitForm } from '../components/HabitForm';
import { HabitCompletionControl } from '../components/HabitCompletionControl';
import { MilestoneToast } from '../components/MilestoneToast';
import { useAuth } from '../context/AuthContext';
import { useHabitData } from '../hooks/useHabitData';
import { supabase } from '../lib/supabase';
import { calculateStreak } from '../lib/streaks';
import { completedDaysFor } from '../lib/completions';
import {
  isHabitRunningOn,
  isScheduledOn,
  isWeeklyQuota,
  scheduleLabel,
  weeklyProgress,
  weeklyTarget,
} from '../lib/schedule';
import { ACHIEVEMENTS } from '../lib/achievements';
import type { Category, Habit } from '../types';

type StatusFilter = 'all' | 'active' | 'paused' | 'archived';

export function HabitsPage() {
  const { user, today } = useAuth();
  const { habits, index, loading, error, reload } = useHabitData({ rangeDays: 371 });
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [editingHabit, setEditingHabit] = useState<Habit | undefined>(undefined);
  const [formOpen, setFormOpen] = useState(searchParams.get('new') === '1');
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [unlockedToast, setUnlockedToast] = useState<string | null>(null);

  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    supabase
      .from('categories')
      .select('*')
      .eq('user_id', user.id)
      .order('name')
      .then(({ data }) => {
        if (active) setCategories((data ?? []) as Category[]);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return habits.filter((habit) => {
      const matchesSearch =
        !term || habit.name.toLowerCase().includes(term) || (habit.description ?? '').toLowerCase().includes(term);
      const matchesStatus =
        status === 'all' ||
        (status === 'active' && habit.is_active && !habit.is_paused) ||
        (status === 'paused' && habit.is_paused) ||
        (status === 'archived' && !habit.is_active);
      const matchesCategory = !categoryFilter || habit.category_id === categoryFilter;
      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [habits, search, status, categoryFilter]);

  const openCreate = () => {
    setEditingHabit(undefined);
    setFormOpen(true);
    if (searchParams.get('new')) {
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
  };

  const updateHabit = async (habit: Habit, patch: Partial<Habit>, errorPrefix: string) => {
    setBusyId(habit.id);
    setActionError(null);
    const { error: updateError } = await supabase.from('habits').update(patch).eq('id', habit.id);
    if (updateError) setActionError(`${errorPrefix}: ${updateError.message}`);
    else await reload();
    setBusyId(null);
  };

  const removeHabit = async (habit: Habit) => {
    if (!window.confirm(`Delete “${habit.name}” and all of its completions? This cannot be undone.`)) return;
    setBusyId(habit.id);
    setActionError(null);
    const { error: deleteError } = await supabase.from('habits').delete().eq('id', habit.id);
    if (deleteError) setActionError(`Could not delete habit: ${deleteError.message}`);
    else await reload();
    setBusyId(null);
  };

  const handleUnlocked = (keys: string[]) => {
    const definition = ACHIEVEMENTS.find((achievement) => achievement.key === keys[0]);
    if (definition) setUnlockedToast(`${definition.title} — ${definition.description}`);
  };

  return (
    <AppShell showHeader={false}>
      <div className="mx-auto max-w-4xl px-4 md:px-0">
        {unlockedToast && (
          <MilestoneToast
            title="Achievement unlocked"
            message={unlockedToast}
            onClose={() => setUnlockedToast(null)}
          />
        )}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">Habits</h1>
            <p className="mt-1 text-text-secondary">Create, manage and track your consistency.</p>
          </div>
          <Button variant="primary" size="sm" className="gap-1.5" onClick={openCreate}>
            <Plus size={16} strokeWidth={2.5} aria-hidden /> New
          </Button>
        </div>

        {(error || actionError) && (
          <Card className="mb-6 border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-900/10">
            <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">
              {actionError ?? error}
            </p>
          </Card>
        )}

        <div className="mb-6 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary" aria-hidden />
            <label className="sr-only" htmlFor="habit-search">
              Search habits
            </label>
            <input
              id="habit-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search habits…"
              className="w-full rounded-xl border border-subtle bg-background py-2.5 pl-9 pr-3 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-text-tertiary" aria-hidden />
            <div className="flex gap-1" role="group" aria-label="Filter by status">
              {(['all', 'active', 'paused', 'archived'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setStatus(option)}
                  aria-pressed={status === option}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                    status === option
                      ? 'bg-emerald-600 text-white'
                      : 'bg-surface-subtle text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
          {categories.length > 0 && (
            <>
              <label className="sr-only" htmlFor="habit-category-filter">
                Filter by category
              </label>
              <select
                id="habit-category-filter"
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
                className="rounded-xl border border-subtle bg-background px-3 py-2.5 text-xs font-medium text-text-secondary focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="">All categories</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[1, 2, 3].map((key) => (
              <div key={key} className="h-32 animate-pulse rounded-2xl border border-subtle bg-surface" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <Card padding="lg">
            <div className="py-10 text-center">
              <h3 className="mb-2 text-lg font-bold tracking-tight">No habits found</h3>
              <p className="mb-6 text-sm text-text-secondary">Adjust the filters or create a new habit.</p>
              <Button variant="primary" onClick={openCreate}>
                Create habit
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {filtered.map((habit) => {
              const days = completedDaysFor(habit.id, index);
              const streak = calculateStreak(habit, days, { today });
              const canLogToday =
                isHabitRunningOn(habit, today) && (isWeeklyQuota(habit) || isScheduledOn(habit, today));
              return (
                <div key={habit.id} className="rounded-2xl border border-subtle bg-surface p-5 shadow-sm transition-all hover:shadow-md">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/habits/${habit.id}`}
                        className="block truncate text-base font-bold text-text-primary transition-colors hover:text-emerald-600"
                      >
                        {habit.name}
                      </Link>
                      <p className="mt-0.5 text-xs text-text-secondary">
                        {habit.habit_type} · {scheduleLabel(habit)} · {habit.target_value} {habit.target_unit} ·{' '}
                        {habit.base_xp} XP
                      </p>
                      <p className="mt-2 flex items-center gap-1 text-xs font-semibold text-amber-600">
                        <Flame size={12} aria-hidden />
                        {streak.currentStreak} {streak.unit}
                        {streak.currentStreak === 1 ? '' : 's'} current · {streak.longestStreak} best
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingHabit(habit);
                            setFormOpen(true);
                          }}
                          className="text-xs font-semibold text-indigo-500 hover:text-indigo-600"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateHabit(habit, { is_paused: !habit.is_paused }, 'Could not update habit')
                          }
                          disabled={busyId === habit.id}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 hover:text-amber-700 disabled:opacity-40"
                        >
                          {habit.is_paused ? <Play size={12} aria-hidden /> : <Pause size={12} aria-hidden />}
                          {habit.is_paused ? 'Resume' : 'Pause'}
                        </button>
                        {habit.is_active ? (
                          <button
                            type="button"
                            onClick={() => updateHabit(habit, { is_active: false }, 'Could not archive habit')}
                            disabled={busyId === habit.id}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-text-tertiary hover:text-red-500 disabled:opacity-40"
                          >
                            <Archive size={12} aria-hidden /> Archive
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => updateHabit(habit, { is_active: true }, 'Could not restore habit')}
                            disabled={busyId === habit.id}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700 disabled:opacity-40"
                          >
                            <RotateCcw size={12} aria-hidden /> Restore
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeHabit(habit)}
                          disabled={busyId === habit.id}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-text-tertiary hover:text-red-600 disabled:opacity-40"
                        >
                          <Trash2 size={12} aria-hidden /> Delete
                        </button>
                      </div>
                    </div>
                    <Badge variant={!habit.is_active ? 'default' : habit.is_paused ? 'warning' : 'success'}>
                      {!habit.is_active ? 'Archived' : habit.is_paused ? 'Paused' : 'Active'}
                    </Badge>
                  </div>

                  {habit.is_active && !habit.is_paused && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-subtle pt-3">
                      <span className="text-xs font-semibold text-text-tertiary">
                        {isWeeklyQuota(habit)
                          ? `This week · ${Math.min(weeklyProgress(habit, days, today).completed, weeklyTarget(habit))}/${weeklyTarget(habit)} sessions`
                          : canLogToday
                            ? 'Today'
                            : 'Not scheduled today'}
                      </span>
                      {canLogToday && (
                        <HabitCompletionControl
                          habit={habit}
                          completion={index.get(today)?.get(habit.id)}
                          onChanged={() => void reload()}
                          onUnlocked={handleUnlocked}
                        />
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <HabitForm
        open={formOpen}
        habit={editingHabit}
        onClose={() => {
          setFormOpen(false);
          setEditingHabit(undefined);
        }}
        onSuccess={() => {
          void reload();
          setFormOpen(false);
          setEditingHabit(undefined);
        }}
      />
    </AppShell>
  );
}
