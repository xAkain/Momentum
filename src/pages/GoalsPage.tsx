import { useState, useEffect } from 'react';
import { Target, Plus, Trash2, Archive, Pencil } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { AppShell } from '../components/layout/AppShell';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

import type { HabitType, Goal } from '../types';

export function GoalsPage() {
  const [goals, setGoals] = useState<(Goal & { linkedHabits?: HabitType[]; progress?: number })[]>([]);
  const [habits, setHabits] = useState<HabitType[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [linkedHabitIds, setLinkedHabitIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const loadGoals = async () => {
    const { data: session } = await supabase.auth.getSession();
    if (!session.session) return;
    const userId = session.session.user.id;

    const { data: goalsData } = await supabase.from('goals').select('*').eq('user_id', userId).eq('is_active', true).order('created_at', { ascending: false });
    const { data: habitsData } = await supabase.from('habits').select('*').eq('user_id', userId).eq('is_active', true);
    setHabits(habitsData || []);

    const goalsWithData = [];
    for (const g of goalsData || []) {
      const { data: goalHabitsData } = await supabase.from('goal_habits').select('habit_id').eq('goal_id', g.id);
      const linkedIds = goalHabitsData?.map((gh) => gh.habit_id) || [];
      const linkedHabits = (habitsData || []).filter((h) => linkedIds.includes(h.id));
      goalsWithData.push({ ...g, linkedHabits, progress: 0, linkedHabitIds: linkedIds });
    }
    setGoals(goalsWithData);
    setLoading(false);
  };

  useEffect(() => {
    loadGoals();
  }, []);

  // Calculate progress transparently: average consistency rate of linked habits over last 30 days
  const calculateProgress = async (_goal: any, linkedHabits: HabitType[]) => {
    const { data: session } = await supabase.auth.getSession();
    if (!session.session || linkedHabits.length === 0) return 0;
    const userId = session.session.user.id;
    const now = new Date();
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(now.getDate() - 30);
    const { data: completions } = await supabase.from('habit_completions').select('habit_id, completed_at').eq('user_id', userId).gte('completed_at', thirtyDaysAgo.toISOString());
    const comps = completions || [];

    let totalConsistency = 0;
    let count = 0;
    for (const h of linkedHabits) {
      const habitComps = comps.filter((c) => c.habit_id === h.id);
      // Consistency = completed scheduled days / total scheduled days in period
      const daysInRange = 30;
      const daysPerWeek = h.schedule_type === 'weekly' ? (h.times_per_week || 1) : (h.schedule_type === 'daily' ? 7 : (h.schedule_type === 'weekdays' ? 5 : 7));
      const scheduledDays = Math.round(daysInRange * (daysPerWeek / 7));
      const completedDays = habitComps.length;
      const rate = scheduledDays > 0 ? Math.round((completedDays / scheduledDays) * 100) : 0;
      totalConsistency += Math.max(0, Math.min(100, rate));
      count++;
    }
    return count > 0 ? Math.round(totalConsistency / count) : 0;
  };

  useEffect(() => {
    const updateProgress = async () => {
      for (const g of goals) {
        if (g.linkedHabits && g.linkedHabits.length > 0) {
          const prog = await calculateProgress(g, g.linkedHabits || []);
          setGoals((prev) => prev.map((goalItem) => goalItem.id === g.id ? { ...goalItem, progress: prog } : goalItem));
        }
      }
    };
    if (goals.length > 0) updateProgress();
  }, [goals.length]);

  const handleCreateOrEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data: session } = await supabase.auth.getSession();
    if (!session.session) return;
    const userId = session.session.user.id;

    if (editingGoalId) {
      await supabase.from('goals').update({ title, description, target_date: targetDate || null }).eq('id', editingGoalId);
      await supabase.from('goal_habits').delete().eq('goal_id', editingGoalId);
    } else {
      const { data: newGoal } = await supabase.from('goals').insert({ user_id: userId, title, description, target_date: targetDate || null, is_active: true }).select().single();
      if (newGoal) {
        // Refresh to get new goal id properly
        await loadGoals();
        setShowForm(false);
        setTitle('');
        setDescription('');
        setTargetDate('');
        return;
      }
    }

    // Insert linked habits
    if (editingGoalId) {
      for (const hid of linkedHabitIds) {
        await supabase.from('goal_habits').insert({ goal_id: editingGoalId, habit_id: hid });
      }
    }

    await loadGoals();
    setTitle('');
    setDescription('');
    setTargetDate('');
    setLinkedHabitIds([]);
    setEditingGoalId(null);
    setShowForm(false);
  };

  const handleDelete = async (id: string) => {
    await supabase.from('goals').update({ is_active: false }).eq('id', id);
    await loadGoals();
  };

  const handleArchive = async (id: string) => {
    await supabase.from('goals').update({ is_active: false }).eq('id', id);
    await loadGoals();
  };

  const openEdit = (goal: any) => {
    setEditingGoalId(goal.id);
    setTitle(goal.title);
    setDescription(goal.description || '');
    setTargetDate(goal.target_date || '');
    setLinkedHabitIds(goal.linkedHabits?.map((h: HabitType) => h.id) || []);
    setShowForm(true);
  };

  const toggleLinkedHabit = (habitId: string) => {
    setLinkedHabitIds((prev) => (prev.includes(habitId) ? prev.filter((id) => id !== habitId) : [...prev, habitId]));
  };

  return (
    <AppShell showHeader={false}>
      <div className="max-w-4xl mx-auto px-4 md:px-0">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">Goals</h1>
          <Button variant="primary" size="sm" className="gap-1.5" onClick={() => { setShowForm(true); setEditingGoalId(null); setTitle(''); setDescription(''); setTargetDate(''); setLinkedHabitIds([]); }}>
            <Plus size={16} strokeWidth={2.5} /> New Goal
          </Button>
        </div>

        {errorMsg && (
          <Card className="mb-6 p-5 bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-900">
            <p className="text-sm font-semibold text-red-600 dark:text-red-300">{errorMsg}</p>
            <button onClick={() => setErrorMsg('')} className="text-xs text-red-500 hover:underline mt-1">Dismiss</button>
          </Card>
        )}

        {showForm && (
          <Card className="mb-6 p-5">
            <h3 className="text-lg font-extrabold tracking-tight mb-4">{editingGoalId ? 'Edit Goal' : 'New Goal'}</h3>
            <form onSubmit={handleCreateOrEdit} className="space-y-4">
              <Input label="Goal Title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Become interview-ready in DSA" required />
              <Input label="Description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What does success look like?" />
              <Input label="Target Date" type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />

              <div className="space-y-2">
                <p className="text-xs font-bold text-text-tertiary uppercase tracking-wider">Linked Habits (progress calculated from these)</p>
                <div className="flex flex-wrap gap-2">
                  {habits.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => toggleLinkedHabit(h.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors min-h-[44px] ${linkedHabitIds.includes(h.id) ? 'bg-emerald-600 text-white' : 'bg-surface-subtle text-text-secondary hover:text-text-primary'}`}
                    >
                      {h.name}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-text-tertiary">Progress = average consistency rate of linked habits over the last 30 days.</p>
              </div>

              <div className="flex gap-3 pt-2">
                <Button variant="outline" onClick={() => { setShowForm(false); setEditingGoalId(null); }} type="button">Cancel</Button>
                <Button variant="primary" type="submit">{editingGoalId ? 'Update' : 'Create'} Goal</Button>
              </div>
            </form>
          </Card>
        )}

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => <div key={i} className="h-48 bg-surface border border-subtle rounded-2xl animate-pulse" />)}
          </div>
        ) : (
          <div className="space-y-6">
            {goals.length === 0 && (
              <Card className="p-10 text-center">
                <Target size={40} className="mx-auto text-text-tertiary mb-4" />
                <h3 className="text-xl font-extrabold tracking-tight mb-2">No goals yet</h3>
                <p className="text-sm text-text-secondary mb-4">Create your first goal and link the habits that will help you reach it.</p>
                <Button variant="primary" onClick={() => setShowForm(true)}>Create Goal</Button>
              </Card>
            )}

            {goals.map((goal) => (
              <Card key={goal.id} className="p-6">
                <div className="flex items-start gap-4 mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center shadow-md shadow-indigo-500/20 shrink-0">
                    <Target size={22} className="text-white" strokeWidth={2.5} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-xl font-extrabold tracking-tight truncate">{goal.title}</h3>
                      <div className="flex gap-1 shrink-0">
                        <button onClick={() => openEdit(goal)} className="p-2 rounded-xl hover:bg-surface-subtle text-text-secondary" aria-label="Edit"><Pencil size={16} /></button>
                        <button onClick={() => handleArchive(goal.id)} className="p-2 rounded-xl hover:bg-surface-subtle text-text-secondary" aria-label="Archive"><Archive size={16} /></button>
                        <button onClick={() => handleDelete(goal.id)} className="p-2 rounded-xl hover:bg-red-50 text-text-secondary hover:text-red-600" aria-label="Delete"><Trash2 size={16} /></button>
                      </div>
                    </div>
                    <p className="text-sm text-text-secondary mt-1">{goal.description || 'No description'}</p>
                    {goal.target_date && <p className="text-xs text-text-tertiary mt-1">Target: {new Date(goal.target_date).toLocaleDateString()}</p>}
                  </div>
                </div>

                {/* Progress */}
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-text-tertiary uppercase tracking-wider">Progress</span>
                    <span className="text-2xl font-extrabold text-text-primary">{goal.progress ?? 0}%</span>
                  </div>
                  <div className="h-3 rounded-full bg-surface-subtle overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600" style={{ width: `${goal.progress ?? 0}%` }} />
                  </div>
                  <p className="text-xs text-text-tertiary mt-1">Formula: average consistency rate of linked habits over last 30 days.</p>
                </div>

                {/* Milestones */}
                <div className="flex gap-2 mb-5">
                  {[25, 50, 75, 100].map((m) => (
                    <div key={m} className={`flex-1 p-2 rounded-xl text-center border text-xs font-bold ${goal.progress && goal.progress >= m ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300' : 'bg-surface-subtle border-subtle text-text-tertiary'}`}>
                      {m}%
                    </div>
                  ))}
                </div>

                {/* Associated Habits */}
                <div className="pt-4 border-t border-subtle">
                  <p className="text-xs font-bold text-text-tertiary uppercase tracking-wider mb-2">Associated Habits</p>
                  <div className="flex flex-wrap gap-2">
                    {(goal.linkedHabits || []).map((h: HabitType) => (
                      <a
                        key={h.id}
                        href={`/habits/${h.id}`}
                        className="px-3 py-1.5 rounded-full bg-background border border-subtle text-xs font-medium text-text-secondary hover:text-emerald-600 hover:border-emerald-300 transition-colors"
                      >
                        {h.name}
                      </a>
                    ))}
                    {(!goal.linkedHabits || goal.linkedHabits.length === 0) && (
                      <span className="text-xs text-text-tertiary">No habits linked yet.</span>
                    )}
                  </div>
                </div>

                {/* Recent Progress */}
                {goal.linkedHabits && goal.linkedHabits.length > 0 && (
                  <div className="pt-4 border-t border-subtle mt-4">
                    <p className="text-xs font-bold text-text-tertiary uppercase tracking-wider mb-2">Habit Performance</p>
                    <div className="space-y-2">
                      {goal.linkedHabits.map((h: HabitType) => (
                        <div key={h.id} className="flex items-center gap-3">
                          <a href={`/habits/${h.id}`} className="text-sm font-medium text-text-primary hover:text-emerald-600 hover:underline truncate max-w-[50%]">{h.name}</a>
                          <div className="flex-1 h-2 rounded-full bg-surface-subtle overflow-hidden">
                            <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600" style={{ width: '60%' }} />
                          </div>
                          <span className="text-xs font-bold text-text-tertiary w-8 text-right">—</span>
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-text-tertiary mt-2">Link habits to see real-time progress tracking.</p>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
