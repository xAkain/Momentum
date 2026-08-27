import { useState, useEffect } from 'react';
import { X, Plus } from 'lucide-react';
  // Check used below
import { supabase } from '../lib/supabase';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import type { HabitType } from '../types';

interface HabitFormProps {
  habit?: HabitType;
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function HabitForm({ habit, open, onClose, onSuccess }: HabitFormProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [habitType, setHabitType] = useState<'binary' | 'numeric' | 'target' | 'avoidance'>('binary');
  const [targetValue, setTargetValue] = useState(1);
  const [targetUnit, setTargetUnit] = useState('units');
  const [scheduleType, setScheduleType] = useState<'daily' | 'weekdays' | 'specific_days' | 'weekly' | 'custom'>('daily');
  const [difficulty, setDifficulty] = useState('Medium');
  const [iconName, setIconName] = useState('circle');
  const [notes, setNotes] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderHour, setReminderHour] = useState(8);
  const [isPaused, setIsPaused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [categoryId, setCategoryId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const fetchCategories = async () => {
      const { data: s } = await supabase.auth.getSession();
      if (s.session) {
        const { data } = await supabase.from('categories').select('id, name').eq('user_id', s.session.user.id);
        setCategories(data || []);
        if (data && data.length > 0 && !categoryId) setCategoryId(data[0].id);
      }
    };
    fetchCategories();
  }, [open]);

  useEffect(() => {
    if (habit) {
      setName(habit.name);
      setDescription(habit.description || '');
      setHabitType(habit.habit_type);
      setTargetValue(habit.target_value);
      setTargetUnit(habit.target_unit);
      setScheduleType(habit.schedule_type);
      setDifficulty('Medium'); // default; could be derived from base_xp
      setIconName(habit.icon_name || 'circle');
      setNotes(habit.notes || '');
      setReminderEnabled(habit.reminder_enabled || false);
      setReminderHour(habit.reminder_hour || 8);
      setIsPaused(habit.is_paused || false);
      setCategoryId(habit.category_id);
    } else {
      setName('');
      setDescription('');
      setHabitType('binary');
      setTargetValue(1);
      setTargetUnit('units');
      setScheduleType('daily');
      setDifficulty('Medium');
      setIconName('circle');
      setNotes('');
      setReminderEnabled(false);
      setReminderHour(8);
      setIsPaused(false);
    }
  }, [habit]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { data: s } = await supabase.auth.getSession();
    if (!s.session) return;

    const payload = {
      user_id: s.session.user.id,
      name,
      description: description || null,
      category_id: categoryId,
      habit_type: habitType,
      schedule_type: scheduleType,
      days_of_week: scheduleType === 'weekdays' ? [1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6],
      times_per_week: scheduleType === 'weekly' ? 1 : 7,
      target_value: targetValue,
      target_unit: targetUnit,
      base_xp: difficulty === 'Hard' ? 15 : difficulty === 'Medium' ? 10 : 5,
      is_active: true,
      rest_days: [],
      freeze_uses_remaining: 3,
      icon_name: iconName,
      notes: notes || null,
      reminder_enabled: reminderEnabled,
      reminder_hour: reminderHour,
      is_paused: isPaused,
    };

    try {
      if (habit) {
        await supabase.from('habits').update(payload).eq('id', habit.id);
      } else {
        await supabase.from('habits').insert({ ...payload, sort_order: 0, color_hex: '#10b981' });
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      alert('Error saving habit: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm" role="dialog" aria-modal="true">
      <div className="relative bg-surface border border-subtle rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 md:p-8">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-extrabold tracking-tight">{habit ? 'Edit Habit' : 'New Habit'}</h2>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-surface-subtle text-text-secondary" aria-label="Close"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Study DSA" required />
          <Input label="Description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional" />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1.5">Habit Type</label>
              <select value={habitType} onChange={(e) => setHabitType(e.target.value as any)} className="w-full rounded-lg border border-subtle bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500">
                <option value="binary">Binary</option>
                <option value="numeric">Numeric</option>
                <option value="target">Target</option>
                <option value="avoidance">Avoidance</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1.5">Category</label>
              <select value={categoryId || ''} onChange={(e) => setCategoryId(e.target.value || null)} className="w-full rounded-lg border border-subtle bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500">
                <option value="">None</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Input label="Target" type="number" value={String(targetValue)} onChange={(e) => setTargetValue(Number(e.target.value))} />
            <Input label="Unit" value={targetUnit} onChange={(e) => setTargetUnit(e.target.value)} placeholder="hours / pages" />
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1.5">Difficulty</label>
              <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="w-full rounded-lg border border-subtle bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500">
                <option>Easy</option>
                <option>Medium</option>
                <option>Hard</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Icon Name" value={iconName} onChange={(e) => setIconName(e.target.value)} placeholder="circle, star" />
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1.5">Schedule</label>
              <select value={scheduleType} onChange={(e) => setScheduleType(e.target.value as any)} className="w-full rounded-lg border border-subtle bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500">
                <option value="daily">Every day</option>
                <option value="weekdays">Weekdays</option>
                <option value="weekly">X times per week</option>
                <option value="custom">Custom</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Reminder Hour" type="number" value={String(reminderHour)} onChange={(e) => setReminderHour(Number(e.target.value))} min={0} max={23} />
            <div className="flex items-center gap-2 pt-5">
              <input type="checkbox" checked={reminderEnabled} onChange={(e) => setReminderEnabled(e.target.checked)} className="w-4 h-4 rounded border-subtle text-emerald-600 focus:ring-emerald-500" />
              <span className="text-sm text-text-secondary">Send reminder</span>
            </div>
          </div>
          <Input label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional notes for this habit" />
          <div className="flex items-center gap-2 pt-1">
            <input type="checkbox" checked={isPaused} onChange={(e) => setIsPaused(e.target.checked)} className="w-4 h-4 rounded border-subtle text-emerald-600" />
            <span className="text-sm text-text-secondary">Pause this habit</span>
          </div>
          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={onClose} type="button">Cancel</Button>
            <Button variant="primary" type="submit" className="flex-1 gap-2" disabled={loading}>{loading ? 'Saving...' : (habit ? 'Update' : 'Create')} <Plus size={16} /></Button>
          </div>
        </form>
      </div>
    </div>
  );
}
