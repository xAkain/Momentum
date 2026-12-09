import { useEffect, useId, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { useAuth } from '../context/AuthContext';
import { XP_CONFIG } from '../lib/xp';
import type { Category, Habit, HabitKind, ScheduleKind } from '../types';

interface HabitFormProps {
  habit?: Habit;
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

const DIFFICULTIES = [
  { label: 'Easy', xp: XP_CONFIG.EASY },
  { label: 'Medium', xp: XP_CONFIG.MEDIUM },
  { label: 'Hard', xp: XP_CONFIG.HARD },
] as const;

function difficultyFromXP(baseXP: number): string {
  const match = DIFFICULTIES.find((option) => option.xp === baseXP);
  return match?.label ?? 'Medium';
}

/**
 * Create/edit dialog.
 *
 * Fixes the old behaviour where editing silently reset `rest_days`,
 * `is_active`, `days_of_week` and difficulty (clobbering `base_xp`), and where
 * Supabase errors were swallowed by a `try/catch` that could never catch them.
 */
export function HabitForm({ habit, open, onClose, onSuccess }: HabitFormProps) {
  const { user, today } = useAuth();
  const titleId = useId();
  const containerRef = useDialogA11y(open, onClose);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [habitType, setHabitType] = useState<HabitKind>('binary');
  const [scheduleType, setScheduleType] = useState<ScheduleKind>('daily');
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>(ALL_DAYS);
  const [restDays, setRestDays] = useState<number[]>([]);
  const [timesPerWeek, setTimesPerWeek] = useState(3);
  const [targetValue, setTargetValue] = useState(1);
  const [targetUnit, setTargetUnit] = useState('units');
  const [difficulty, setDifficulty] = useState<string>('Medium');
  const [iconName, setIconName] = useState('circle');
  const [notes, setNotes] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderHour, setReminderHour] = useState(8);
  const [isPaused, setIsPaused] = useState(false);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [newCategory, setNewCategory] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Reset the form whenever the dialog opens for a different habit.
  useEffect(() => {
    if (!open) return;
    setFormError(null);
    setNewCategory('');

    if (habit) {
      setName(habit.name);
      setDescription(habit.description ?? '');
      setHabitType(habit.habit_type);
      setScheduleType(habit.schedule_type);
      setDaysOfWeek(habit.days_of_week ?? ALL_DAYS);
      setRestDays(habit.rest_days ?? []);
      setTimesPerWeek(habit.times_per_week ?? 3);
      setTargetValue(habit.target_value ?? 1);
      setTargetUnit(habit.target_unit ?? 'units');
      setDifficulty(difficultyFromXP(habit.base_xp));
      setIconName(habit.icon_name ?? 'circle');
      setNotes(habit.notes ?? '');
      setReminderEnabled(habit.reminder_enabled ?? false);
      setReminderHour(habit.reminder_hour ?? 8);
      setIsPaused(habit.is_paused ?? false);
      setCategoryId(habit.category_id);
    } else {
      setName('');
      setDescription('');
      setHabitType('binary');
      setScheduleType('daily');
      setDaysOfWeek(ALL_DAYS);
      setRestDays([]);
      setTimesPerWeek(3);
      setTargetValue(1);
      setTargetUnit('units');
      setDifficulty('Medium');
      setIconName('circle');
      setNotes('');
      setReminderEnabled(false);
      setReminderHour(8);
      setIsPaused(false);
      setCategoryId(null);
    }
  }, [open, habit]);

  // Load categories when the dialog opens.
  useEffect(() => {
    if (!open || !user) return;
    let active = true;
    supabase
      .from('categories')
      .select('*')
      .eq('user_id', user.id)
      .order('name')
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setFormError(`Could not load categories: ${error.message}`);
          return;
        }
        const list = (data ?? []) as Category[];
        setCategories(list);
        setCategoryId((current) => current ?? list[0]?.id ?? null);
      });
    return () => {
      active = false;
    };
  }, [open, user]);

  const toggleDay = (day: number) => {
    setDaysOfWeek((current) =>
      current.includes(day) ? current.filter((value) => value !== day) : [...current, day].sort((a, b) => a - b),
    );
  };

  const toggleRestDay = (day: number) => {
    setRestDays((current) =>
      current.includes(day) ? current.filter((value) => value !== day) : [...current, day].sort((a, b) => a - b),
    );
  };

  const createCategory = async () => {
    const trimmed = newCategory.trim();
    if (!trimmed || !user) return;
    const { data, error } = await supabase
      .from('categories')
      .insert({ user_id: user.id, name: trimmed })
      .select()
      .single();
    if (error || !data) {
      setFormError(`Could not create category: ${error?.message ?? 'unknown error'}`);
      return;
    }
    setCategories((current) => [...current, data as Category]);
    setCategoryId((data as Category).id);
    setNewCategory('');
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user) {
      setFormError('You need to be signed in to save a habit.');
      return;
    }
    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError('Give the habit a name.');
      return;
    }
    if (targetValue <= 0 || !Number.isFinite(targetValue)) {
      setFormError('Target value must be greater than zero.');
      return;
    }
    if (scheduleType === 'specific_days' && daysOfWeek.length === 0) {
      setFormError('Pick at least one day of the week.');
      return;
    }

    const baseXP = DIFFICULTIES.find((option) => option.label === difficulty)?.xp ?? XP_CONFIG.MEDIUM;

    const payload = {
      name: trimmedName,
      description: description.trim() || null,
      category_id: categoryId,
      habit_type: habitType,
      schedule_type: scheduleType,
      days_of_week:
        scheduleType === 'weekdays'
          ? [1, 2, 3, 4, 5]
          : scheduleType === 'daily' || scheduleType === 'weekly'
            ? ALL_DAYS
            : daysOfWeek,
      times_per_week: scheduleType === 'weekly' ? timesPerWeek : 7,
      target_value: Math.round(targetValue),
      target_unit: targetUnit.trim() || 'units',
      base_xp: baseXP,
      rest_days: restDays,
      icon_name: iconName.trim() || 'circle',
      notes: notes.trim() || null,
      reminder_enabled: reminderEnabled,
      reminder_hour: reminderHour,
      is_paused: isPaused,
      is_active: habit?.is_active ?? true, // never un-archive by accident
    };

    setSaving(true);
    setFormError(null);

    const result = habit
      ? await supabase.from('habits').update(payload).eq('id', habit.id)
      : await supabase.from('habits').insert({
          ...payload,
          user_id: user.id,
          start_date: today,
          freeze_uses_remaining: 3,
          sort_order: 0,
          color_hex: '#10b981',
        });

    setSaving(false);

    if (result.error) {
      setFormError(result.error.message);
      return;
    }
    onSuccess();
    onClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm">
      <div
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative bg-surface border border-subtle rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 md:p-8 focus:outline-none"
      >
        <div className="flex items-center justify-between mb-5">
          <h2 id={titleId} className="text-xl font-extrabold tracking-tight">
            {habit ? 'Edit habit' : 'New habit'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-surface-subtle text-text-secondary"
            aria-label="Close dialog"
          >
            <X size={18} aria-hidden />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            id="habit-name"
            label="Name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Study DSA"
            required
            data-autofocus
          />
          <Input
            id="habit-description"
            label="Description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Optional context"
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1.5" htmlFor="habit-type">
                Habit type
              </label>
              <select
                id="habit-type"
                value={habitType}
                onChange={(event) => setHabitType(event.target.value as HabitKind)}
                className="w-full rounded-lg border border-subtle bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="binary">Binary (done / not done)</option>
                <option value="numeric">Numeric (hours, reps)</option>
                <option value="target">Target (count up)</option>
                <option value="avoidance">Avoidance (stay on track)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1.5" htmlFor="habit-category">
                Category
              </label>
              <select
                id="habit-category"
                value={categoryId ?? ''}
                onChange={(event) => setCategoryId(event.target.value || null)}
                className="w-full rounded-lg border border-subtle bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="">Uncategorized</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-end gap-2">
            <div className="flex-1">
              <Input
                id="new-category"
                label="New category"
                value={newCategory}
                onChange={(event) => setNewCategory(event.target.value)}
                placeholder="e.g. Health"
              />
            </div>
            <Button type="button" variant="outline" onClick={createCategory} disabled={!newCategory.trim()}>
              Add
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1.5" htmlFor="habit-schedule">
                Schedule
              </label>
              <select
                id="habit-schedule"
                value={scheduleType}
                onChange={(event) => setScheduleType(event.target.value as ScheduleKind)}
                className="w-full rounded-lg border border-subtle bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="daily">Every day</option>
                <option value="weekdays">Weekdays</option>
                <option value="specific_days">Specific days</option>
                <option value="weekly">Times per week</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1.5" htmlFor="habit-difficulty">
                Difficulty
              </label>
              <select
                id="habit-difficulty"
                value={difficulty}
                onChange={(event) => setDifficulty(event.target.value)}
                className="w-full rounded-lg border border-subtle bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                {DIFFICULTIES.map((option) => (
                  <option key={option.label} value={option.label}>
                    {option.label} · {option.xp} XP
                  </option>
                ))}
              </select>
            </div>
          </div>

          {(scheduleType === 'specific_days' || scheduleType === 'custom') && (
            <fieldset>
              <legend className="block text-xs font-semibold text-text-secondary mb-2">Days of the week</legend>
              <div className="flex flex-wrap gap-1.5">
                {DAY_LABELS.map((label, day) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => toggleDay(day)}
                    aria-pressed={daysOfWeek.includes(day)}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                      daysOfWeek.includes(day)
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300'
                        : 'border-subtle bg-background text-text-secondary'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {scheduleType === 'weekly' && (
            <Input
              id="habit-times-per-week"
              label="Sessions per week"
              type="number"
              min={1}
              max={7}
              value={String(timesPerWeek)}
              onChange={(event) => setTimesPerWeek(Math.min(7, Math.max(1, Number(event.target.value) || 1)))}
            />
          )}

          {scheduleType !== 'weekly' && (
            <fieldset>
              <legend className="block text-xs font-semibold text-text-secondary mb-2">
                Rest days <span className="font-normal">(never break the streak)</span>
              </legend>
              <div className="flex flex-wrap gap-1.5">
                {DAY_LABELS.map((label, day) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => toggleRestDay(day)}
                    aria-pressed={restDays.includes(day)}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                      restDays.includes(day)
                        ? 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700 dark:bg-amber-900/20 dark:text-amber-300'
                        : 'border-subtle bg-background text-text-secondary'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Input
              id="habit-target"
              label="Target value"
              type="number"
              min={1}
              value={String(targetValue)}
              onChange={(event) => setTargetValue(Number(event.target.value))}
            />
            <Input
              id="habit-unit"
              label="Unit"
              value={targetUnit}
              onChange={(event) => setTargetUnit(event.target.value)}
              placeholder="hours"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              id="habit-icon"
              label="Icon name"
              value={iconName}
              onChange={(event) => setIconName(event.target.value)}
              placeholder="circle"
            />
            <Input
              id="habit-reminder"
              label="Reminder hour"
              type="number"
              min={0}
              max={23}
              value={String(reminderHour)}
              onChange={(event) => setReminderHour(Math.min(23, Math.max(0, Number(event.target.value) || 0)))}
            />
          </div>

          <Input
            id="habit-notes"
            label="Notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Optional notes"
          />

          <div className="flex flex-wrap gap-4 pt-1">
            <label className="flex items-center gap-2 text-sm text-text-secondary">
              <input
                type="checkbox"
                checked={reminderEnabled}
                onChange={(event) => setReminderEnabled(event.target.checked)}
                className="h-4 w-4 rounded border-subtle text-emerald-600 focus:ring-emerald-500"
              />
              Reminder
            </label>
            <label className="flex items-center gap-2 text-sm text-text-secondary">
              <input
                type="checkbox"
                checked={isPaused}
                onChange={(event) => setIsPaused(event.target.checked)}
                className="h-4 w-4 rounded border-subtle text-emerald-600 focus:ring-emerald-500"
              />
              Pause this habit
            </label>
          </div>

          {formError && (
            <p role="alert" className="text-sm font-medium text-red-600 dark:text-red-400">
              {formError}
            </p>
          )}

          <div className="flex gap-3 pt-2">
            <Button variant="outline" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" className="flex-1 gap-2" disabled={saving}>
              {saving ? 'Saving…' : habit ? 'Update habit' : 'Create habit'} <Plus size={16} aria-hidden />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
