import { CheckCircle2, Target } from 'lucide-react';
import { useState } from 'react';
import { completeHabit } from '../lib/completions';
import { supabase } from '../lib/supabase';
import { Button } from './ui/Button';
import type { HabitType, HabitCompletion } from '../types';

interface HabitCardProps {
  habit: HabitType;
  todayCompletion?: HabitCompletion;
  onUpdated: () => void;
}

export function HabitCard({ habit, todayCompletion, onUpdated }: HabitCardProps) {
  const [valueInput, setValueInput] = useState(String(todayCompletion?.value || habit.target_value));
  const [showNumericInput, setShowNumericInput] = useState(false);
  // Target input handled inline
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleComplete = async () => {
    setLoading(true);
    setMessage('');
    const { data: s } = await supabase.auth.getSession();
    if (!s.session) return;

    if (habit.habit_type === 'binary') {
      const res = await completeHabit(habit.id, s.session.user.id, 1);
      if (res.success) { setMessage('+10 XP · Completed'); onUpdated(); }
      else setMessage(res.error || 'Already completed');
    } else if (habit.habit_type === 'numeric') {
      const res = await completeHabit(habit.id, s.session.user.id, Number(valueInput));
      if (res.success) { setMessage(`+${habit.base_xp} XP · Completed`); onUpdated(); }
      else setMessage(res.error || 'Failed');
    } else if (habit.habit_type === 'target') {
      const current = todayCompletion?.value || 0;
      const newVal = Math.min(current + 1, habit.target_value);
      const res = await completeHabit(habit.id, s.session.user.id, newVal);
      if (res.success) { setMessage(`Progress: ${newVal}/${habit.target_value}`); onUpdated(); }
      else setMessage(res.error || 'Failed');
    } else if (habit.habit_type === 'avoidance') {
      const res = await completeHabit(habit.id, s.session.user.id, 1, 'Maintained');
      if (res.success) { setMessage('+10 XP · Success'); onUpdated(); }
      else setMessage(res.error || 'Failed');
    }
    setLoading(false);
  };

  const isCompleted = !!todayCompletion;
  const progress = todayCompletion ? (todayCompletion.value / habit.target_value) * 100 : 0;

  return (
    <div className="bg-surface border border-subtle rounded-2xl p-5 shadow-sm hover:shadow-md transition-all">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-base font-extrabold text-text-primary truncate">{habit.name}</h3>
            <span className="text-xs font-medium text-text-tertiary">{habit.habit_type}</span>
          </div>
          <p className="text-xs text-text-secondary">{habit.schedule_type}</p>
        </div>
        <div className="flex items-center gap-2">
          {isCompleted && <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600"><CheckCircle2 size={14} /> Done</span>}
        </div>
      </div>

      {/* Numeric / Target progress */}
      {(habit.habit_type === 'numeric' || habit.habit_type === 'target') && (
        <div className="mb-4">
          <div className="flex items-center justify-between text-xs text-text-secondary mb-1">
            <span>{todayCompletion ? `${todayCompletion.value} / ${habit.target_value}` : `0 / ${habit.target_value}`}</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="h-2 rounded-full bg-surface-subtle overflow-hidden">
            <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600 transition-all duration-500" style={{ width: `${Math.min(progress, 100)}%` }} />
          </div>
        </div>
      )}

      {/* Binary / Avoidance status */}
      {(habit.habit_type === 'binary' || habit.habit_type === 'avoidance') && (
        <div className="mb-4">
          <p className="text-sm text-text-secondary">{habit.habit_type === 'binary' ? 'Done / Not done' : 'Maintained / Not maintained'}</p>
          <div className="flex items-center gap-2 mt-2">
            <span className={`w-2.5 h-2.5 rounded-full ${isCompleted ? 'bg-emerald-500' : 'bg-text-tertiary/40'}`} />
            <span className="text-xs font-medium text-text-secondary">{isCompleted ? 'Completed today' : 'Not completed'}</span>
          </div>
        </div>
      )}

      {/* Quick actions */}
      <div className="flex items-center gap-2">
        {!isCompleted ? (
          <>
            {habit.habit_type === 'numeric' && !showNumericInput && (
              <Button variant="primary" size="sm" onClick={() => setShowNumericInput(true)} className="flex-1">Complete</Button>
            )}
            {showNumericInput && (
              <div className="flex items-center gap-2 flex-1">
                <input type="number" value={valueInput} onChange={(e) => setValueInput(e.target.value)} className="w-16 rounded-md border border-subtle bg-background px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20" />
                <Button variant="primary" size="sm" onClick={handleComplete} disabled={loading}>{loading ? '...' : 'Save'}</Button>
                <Button variant="outline" size="sm" onClick={() => setShowNumericInput(false)}>Cancel</Button>
              </div>
            )}

            {habit.habit_type === 'target' && (
              <Button variant="primary" size="sm" onClick={handleComplete} disabled={loading} className="flex-1 gap-1">+1 <Target size={14} /></Button>
            )}

            {habit.habit_type === 'binary' && (
              <Button variant="primary" size="sm" onClick={handleComplete} disabled={loading} className="flex-1">Complete</Button>
            )}

            {habit.habit_type === 'avoidance' && (
              <Button variant="primary" size="sm" onClick={handleComplete} disabled={loading} className="flex-1">Maintained</Button>
            )}
          </>
        ) : (
          <div className="w-full text-center py-2 text-sm font-bold text-emerald-600">Completed today</div>
        )}
      </div>

      {message && <p className="mt-2 text-xs font-medium text-text-secondary">{message}</p>}
    </div>
  );
}
