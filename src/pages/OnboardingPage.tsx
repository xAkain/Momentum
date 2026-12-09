import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Dumbbell, Heart, Palette, Sparkles, Target, Brain } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { detectTimeZone } from '../lib/dates';
import type { HabitKind, ScheduleKind } from '../types';

const FOCUS_AREAS = [
  { name: 'Study', icon: BookOpen, color: 'bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-300' },
  { name: 'Fitness', icon: Dumbbell, color: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-300' },
  { name: 'Health', icon: Heart, color: 'bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-300' },
  { name: 'Mindfulness', icon: Brain, color: 'bg-violet-100 text-violet-600 dark:bg-violet-900/30 dark:text-violet-300' },
  { name: 'Creative', icon: Palette, color: 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-300' },
  { name: 'Other', icon: Target, color: 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300' },
];

const DIFFICULTY_XP = { Easy: 5, Medium: 10, Hard: 15 } as const;

/**
 * Three-step first-run setup. Writes the profile timezone (previously hardcoded
 * to UTC) and surfaces errors instead of silently navigating away.
 */
export function OnboardingPage() {
  const { user, profile, updateProfile, today } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [focusArea, setFocusArea] = useState('Study');
  const [habitName, setHabitName] = useState('');
  const [habitType, setHabitType] = useState<HabitKind>('binary');
  const [targetValue, setTargetValue] = useState(1);
  const [targetUnit, setTargetUnit] = useState('times');
  const [schedule, setSchedule] = useState<ScheduleKind>('daily');
  const [difficulty, setDifficulty] = useState<keyof typeof DIFFICULTY_XP>('Medium');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const finish = async () => {
    if (!user) {
      navigate('/auth', { replace: true });
      return;
    }
    const trimmed = habitName.trim();
    if (!trimmed) {
      setError('Give your first habit a name.');
      setStep(2);
      return;
    }

    setSaving(true);
    setError(null);

    const profileResult = await updateProfile({
      timezone: detectTimeZone(),
      display_name: profile?.display_name || user.email?.split('@')[0] || 'Friend',
    });
    if (!profileResult.ok) {
      setError(profileResult.error ?? 'Could not save your profile.');
      setSaving(false);
      return;
    }

    const { data: category, error: categoryError } = await supabase
      .from('categories')
      .insert({ user_id: user.id, name: focusArea })
      .select()
      .single();
    if (categoryError) {
      // A duplicate category name is harmless; continue without it.
      if (!/duplicate/i.test(categoryError.message)) {
        setError(categoryError.message);
        setSaving(false);
        return;
      }
    }

    const { error: habitError } = await supabase.from('habits').insert({
      user_id: user.id,
      name: trimmed,
      category_id: category?.id ?? null,
      habit_type: habitType,
      schedule_type: schedule,
      days_of_week: schedule === 'weekdays' ? [1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6],
      times_per_week: schedule === 'weekly' ? 3 : 7,
      target_value: Math.max(1, targetValue),
      target_unit: targetUnit.trim() || 'times',
      base_xp: DIFFICULTY_XP[difficulty],
      is_active: true,
      rest_days: [],
      freeze_uses_remaining: 3,
      start_date: today,
      icon_name: 'circle',
      color_hex: '#10b981',
      sort_order: 0,
    });

    setSaving(false);
    if (habitError) {
      setError(habitError.message);
      return;
    }
    navigate('/dashboard', { replace: true });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12 md:py-20">
      <div className="w-full max-w-xl">
        <div className="mb-8 text-center">
          <Link to="/" className="mb-4 inline-flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-700 shadow-sm">
              <span className="text-sm font-extrabold leading-none tracking-tighter text-white">M</span>
            </div>
            <span className="text-lg font-extrabold tracking-tighter">Momentum</span>
          </Link>
          <h1 className="mb-2 text-3xl font-extrabold tracking-tight">Let's get started</h1>
          <p className="text-text-secondary">A quick setup to personalise your experience.</p>
        </div>

        <div className="rounded-3xl border border-subtle bg-surface p-6 shadow-sm md:p-8">
          <div className="mb-6 flex items-center gap-2">
            {[1, 2, 3].map((index) => (
              <div
                key={index}
                className={`h-1.5 flex-1 rounded-full ${index <= step ? 'bg-emerald-500' : 'bg-surface-subtle'}`}
              />
            ))}
            <span className="ml-2 text-xs font-semibold text-text-tertiary">{step}/3</span>
          </div>

          {error && (
            <p role="alert" className="mb-4 text-sm font-medium text-red-600 dark:text-red-400">
              {error}
            </p>
          )}

          {step === 1 && (
            <div>
              <h2 className="mb-2 text-xl font-bold tracking-tight">What do you want to improve?</h2>
              <p className="mb-6 text-sm text-text-secondary">Pick a focus area for your first habit.</p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {FOCUS_AREAS.map((area) => {
                  const Icon = area.icon;
                  const selected = focusArea === area.name;
                  return (
                    <button
                      key={area.name}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        setFocusArea(area.name);
                        setStep(2);
                      }}
                      className={`flex flex-col items-center gap-2.5 rounded-xl border p-4 transition-all ${
                        selected
                          ? 'border-emerald-300 bg-emerald-50/50 shadow-sm dark:border-emerald-700 dark:bg-emerald-900/10'
                          : 'border-subtle hover:border-emerald-200 hover:bg-surface-hover'
                      }`}
                    >
                      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${area.color}`}>
                        <Icon size={20} strokeWidth={2} aria-hidden />
                      </div>
                      <span className="text-xs font-semibold">{area.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <h2 className="mb-1 text-xl font-bold tracking-tight">Create your first habit</h2>
              <p className="mb-6 text-sm text-text-secondary">In {focusArea.toLowerCase()} — keep it small and specific.</p>
              <div className="space-y-4">
                <Input
                  id="onboarding-habit-name"
                  label="Habit name"
                  value={habitName}
                  onChange={(event) => setHabitName(event.target.value)}
                  placeholder="Study DSA for 30 minutes"
                  required
                />
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { value: 'binary', label: 'Binary', description: 'Done / not done' },
                    { value: 'numeric', label: 'Numeric', description: 'Hours, reps' },
                    { value: 'target', label: 'Target', description: 'Count up' },
                  ] as const).map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setHabitType(option.value)}
                      aria-pressed={habitType === option.value}
                      className={`rounded-lg border px-3 py-3 text-sm font-medium transition-all ${
                        habitType === option.value
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-700 shadow-sm dark:border-emerald-700 dark:bg-emerald-900/10 dark:text-emerald-300'
                          : 'border-subtle bg-background hover:border-emerald-200'
                      }`}
                    >
                      <span className="block text-xs font-bold">{option.label}</span>
                      <span className="block text-[10px] text-text-tertiary">{option.description}</span>
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    id="onboarding-target"
                    label="Target value"
                    type="number"
                    min={1}
                    value={String(targetValue)}
                    onChange={(event) => setTargetValue(Number(event.target.value))}
                  />
                  <Input
                    id="onboarding-unit"
                    label="Unit"
                    value={targetUnit}
                    onChange={(event) => setTargetUnit(event.target.value)}
                    placeholder="times"
                  />
                </div>
              </div>
              <div className="mt-6 flex gap-3">
                <Button variant="outline" onClick={() => setStep(1)}>
                  Back
                </Button>
                <Button variant="primary" onClick={() => setStep(3)} className="flex-1">
                  Next
                </Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h2 className="mb-1 text-xl font-bold tracking-tight">Schedule &amp; difficulty</h2>
              <p className="mb-6 text-sm text-text-secondary">How often, and how hard?</p>
              <div className="space-y-4">
                <fieldset>
                  <legend className="mb-2 block text-xs font-semibold text-text-secondary">Frequency</legend>
                  <div className="grid grid-cols-3 gap-2">
                    {([
                      { value: 'daily', label: 'Every day' },
                      { value: 'weekdays', label: 'Weekdays' },
                      { value: 'weekly', label: '3× / week' },
                    ] as const).map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setSchedule(option.value)}
                        aria-pressed={schedule === option.value}
                        className={`rounded-lg border px-3 py-2.5 text-sm font-medium transition-all ${
                          schedule === option.value
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-700 shadow-sm dark:border-emerald-700 dark:bg-emerald-900/10 dark:text-emerald-300'
                            : 'border-subtle bg-background hover:border-emerald-200'
                        }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <fieldset>
                  <legend className="mb-2 block text-xs font-semibold text-text-secondary">Difficulty</legend>
                  <div className="grid grid-cols-3 gap-2">
                    {(Object.keys(DIFFICULTY_XP) as (keyof typeof DIFFICULTY_XP)[]).map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setDifficulty(option)}
                        aria-pressed={difficulty === option}
                        className={`rounded-lg border px-3 py-2.5 text-sm font-medium transition-all ${
                          difficulty === option
                            ? 'border-amber-300 bg-amber-50 text-amber-700 shadow-sm dark:border-amber-700 dark:bg-amber-900/10 dark:text-amber-300'
                            : 'border-subtle bg-background hover:border-amber-200'
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </fieldset>
              </div>
              <div className="mt-6 flex gap-3">
                <Button variant="outline" onClick={() => setStep(2)}>
                  Back
                </Button>
                <Button variant="primary" onClick={finish} disabled={saving} className="flex-1 gap-2">
                  {saving ? 'Creating…' : 'Create habit'} <ArrowRight size={16} aria-hidden />
                </Button>
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 flex items-center justify-center gap-2">
          <Sparkles size={14} className="text-emerald-500" aria-hidden />
          <button
            type="button"
            onClick={() => navigate('/dashboard', { replace: true })}
            className="text-xs font-medium text-text-tertiary hover:text-text-primary"
          >
            Skip for now
          </button>
        </div>
      </div>
    </div>
  );
}
