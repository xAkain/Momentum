import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Archive, ArrowLeft, CheckCircle2, Pencil, RotateCcw, Trash2 } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { HabitForm } from '../components/HabitForm';
import { Heatmap } from '../components/Heatmap';
import { DayDetailModal } from '../components/DayDetailModal';
import { useAuth } from '../context/AuthContext';
import { useHabitData } from '../hooks/useHabitData';
import { supabase } from '../lib/supabase';
import { addDays, formatDateKey, type DateKey } from '../lib/dates';
import { calculateStreak, habitConsistency } from '../lib/streaks';
import { completedDaysFor, uncompleteHabit } from '../lib/completions';
import { scheduleLabel } from '../lib/schedule';

export function HabitDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { today } = useAuth();
  const { habits, completions, index, loading, error, reload } = useHabitData({ rangeDays: 371 });

  const [formOpen, setFormOpen] = useState(false);
  const [selectedDay, setSelectedDay] = useState<DateKey | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const habit = habits.find((item) => item.id === id);

  const stats = useMemo(() => {
    if (!habit) return null;
    const days = completedDaysFor(habit.id, index);
    const streak = calculateStreak(habit, days, { today });
    const last30 = habitConsistency(habit, days, addDays(today, -29), today);
    return { streak, last30, total: days.size };
  }, [habit, index, today]);

  const history = useMemo(
    () => completions.filter((completion) => completion.habit_id === id).slice(-10).reverse(),
    [completions, id],
  );

  if (loading) {
    return (
      <AppShell>
        <div className="mx-auto max-w-2xl px-4 md:px-0">
          <div className="h-96 animate-pulse rounded-3xl border border-subtle bg-surface" />
        </div>
      </AppShell>
    );
  }

  if (error) {
    return (
      <AppShell>
        <div className="mx-auto max-w-2xl px-4 md:px-0">
          <Card className="border-red-200 bg-red-50 p-5 dark:border-red-900 dark:bg-red-900/10">
            <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">
              {error}
            </p>
          </Card>
        </div>
      </AppShell>
    );
  }

  if (!habit || !stats) {
    return (
      <AppShell>
        <div className="mx-auto max-w-2xl px-4 md:px-0">
          <h1 className="mb-2 text-2xl font-extrabold">Habit not found</h1>
          <p className="mb-4 text-sm text-text-secondary">
            It may have been deleted, or it belongs to another account.
          </p>
          <Link to="/habits">
            <Button variant="outline">Back to habits</Button>
          </Link>
        </div>
      </AppShell>
    );
  }

  const archive = async () => {
    setBusy(true);
    setActionError(null);
    const { error: updateError } = await supabase
      .from('habits')
      .update({ is_active: !habit.is_active })
      .eq('id', habit.id);
    if (updateError) setActionError(updateError.message);
    else await reload();
    setBusy(false);
  };

  const remove = async () => {
    if (!window.confirm(`Delete “${habit.name}” and all of its completions? This cannot be undone.`)) return;
    setBusy(true);
    setActionError(null);
    const { error: deleteError } = await supabase.from('habits').delete().eq('id', habit.id);
    if (deleteError) {
      setActionError(deleteError.message);
      setBusy(false);
      return;
    }
    navigate('/habits', { replace: true });
  };

  const undo = async (date: DateKey) => {
    setBusy(true);
    const result = await uncompleteHabit(habit.id, date);
    if (!result.ok) setActionError(result.error ?? 'Could not undo');
    else await reload();
    setBusy(false);
  };

  return (
    <AppShell showHeader={false}>
      <div className="mx-auto max-w-3xl px-4 md:px-0">
        <Link to="/habits" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-text-secondary hover:text-text-primary">
          <ArrowLeft size={14} aria-hidden /> Back to habits
        </Link>

        <div className="mb-6 flex flex-wrap items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 shadow-lg shadow-emerald-600/20">
            <span className="text-xl font-extrabold text-white">{habit.name.charAt(0).toUpperCase()}</span>
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="mb-1 text-2xl font-extrabold tracking-tight md:text-3xl">{habit.name}</h1>
            <p className="text-sm text-text-secondary">
              {habit.habit_type} · {scheduleLabel(habit)} · {habit.base_xp} XP per completion
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={!habit.is_active ? 'default' : habit.is_paused ? 'warning' : 'success'}>
              {!habit.is_active ? 'Archived' : habit.is_paused ? 'Paused' : 'Active'}
            </Badge>
            <Button variant="outline" size="sm" onClick={() => setFormOpen(true)} className="gap-1.5">
              <Pencil size={14} aria-hidden /> Edit
            </Button>
          </div>
        </div>

        {actionError && (
          <p role="alert" className="mb-4 text-sm font-medium text-red-600 dark:text-red-400">
            {actionError}
          </p>
        )}

        <div className="mb-6 grid gap-4 md:grid-cols-4">
          <Card className="text-center">
            <p className="mb-1 text-xs font-bold uppercase tracking-wider text-text-tertiary">Current streak</p>
            <p className="text-3xl font-extrabold text-text-primary">
              {stats.streak.currentStreak}
              <span className="ml-1 text-sm font-semibold text-text-tertiary">{stats.streak.unit}s</span>
            </p>
          </Card>
          <Card className="text-center">
            <p className="mb-1 text-xs font-bold uppercase tracking-wider text-text-tertiary">Longest streak</p>
            <p className="text-3xl font-extrabold text-text-primary">
              {stats.streak.longestStreak}
              <span className="ml-1 text-sm font-semibold text-text-tertiary">{stats.streak.unit}s</span>
            </p>
          </Card>
          <Card className="text-center">
            <p className="mb-1 text-xs font-bold uppercase tracking-wider text-text-tertiary">Last 30 days</p>
            <p className="text-3xl font-extrabold text-text-primary">{stats.last30.rate}%</p>
            <p className="text-xs text-text-tertiary">
              {stats.last30.completed}/{stats.last30.scheduled} due
            </p>
          </Card>
          <Card className="text-center">
            <p className="mb-1 text-xs font-bold uppercase tracking-wider text-text-tertiary">Completions</p>
            <p className="text-3xl font-extrabold text-text-primary">{stats.total}</p>
            <p className="text-xs text-text-tertiary">Last 12 months</p>
          </Card>
        </div>

        <Card className="mb-6 p-4 md:p-6">
          <h3 className="mb-4 text-base font-bold tracking-tight">Last 12 months</h3>
          <Heatmap
            habits={habits}
            completions={completions}
            today={today}
            habitId={habit.id}
            onSelectDay={(date) => setSelectedDay(date)}
          />
        </Card>

        <Card className="mb-6">
          <h3 className="mb-4 text-base font-bold tracking-tight">Recent activity</h3>
          {history.length === 0 ? (
            <p className="text-sm text-text-secondary">No completions yet. Start tracking today.</p>
          ) : (
            <ul className="space-y-2">
              {history.map((completion) => (
                <li
                  key={completion.id}
                  className="flex items-center gap-3 rounded-xl border border-subtle bg-background p-3"
                >
                  <CheckCircle2 size={18} className="shrink-0 text-emerald-500" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-text-primary">
                      {formatDateKey(completion.completed_on, { weekday: 'short', month: 'short', day: 'numeric' })}
                      {habit.habit_type === 'numeric' || habit.habit_type === 'target'
                        ? ` · ${completion.value} ${habit.target_unit}`
                        : ''}
                    </p>
                    {completion.notes && <p className="truncate text-xs text-text-tertiary">“{completion.notes}”</p>}
                  </div>
                  <Badge variant="success">{completion.source}</Badge>
                  <button
                    type="button"
                    onClick={() => undo(completion.completed_on)}
                    disabled={busy}
                    className="rounded-lg p-1.5 text-text-tertiary hover:text-emerald-700 disabled:opacity-40"
                    aria-label={`Undo completion on ${completion.completed_on}`}
                  >
                    <RotateCcw size={14} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={archive} disabled={busy} className="gap-2">
            <Archive size={14} aria-hidden /> {habit.is_active ? 'Archive habit' : 'Restore habit'}
          </Button>
          <Button variant="danger" onClick={remove} disabled={busy} className="gap-2">
            <Trash2 size={14} aria-hidden /> Delete habit
          </Button>
        </div>
      </div>

      <HabitForm
        open={formOpen}
        habit={habit}
        onClose={() => setFormOpen(false)}
        onSuccess={() => void reload()}
      />

      <DayDetailModal
        open={Boolean(selectedDay)}
        onClose={() => setSelectedDay(null)}
        date={selectedDay ?? today}
        habits={habits}
        completions={completions}
        habitId={habit.id}
        onChanged={() => void reload()}
      />
    </AppShell>
  );
}
