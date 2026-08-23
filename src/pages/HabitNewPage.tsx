import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

export function HabitNewPage() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [type, setType] = useState('binary');
  const [target, setTarget] = useState('1');
  const [unit, setUnit] = useState('units');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { data: session } = await supabase.auth.getSession();
    if (!session.session) return;
    await supabase.from('habits').insert({
      user_id: session.session.user.id,
      name,
      habit_type: type as any,
      schedule_type: 'daily',
      days_of_week: [0, 1, 2, 3, 4, 5, 6],
      times_per_week: 7,
      target_value: Number(target),
      target_unit: unit,
      base_xp: 10,
      is_active: true,
      rest_days: [],
      freeze_uses_remaining: 3,
    });
    navigate('/habits');
  };

  return (
    <AppShell showHeader={false}>
      <div className="max-w-xl mx-auto px-4 md:px-0">
        <a href="/habits" className="inline-flex items-center gap-1.5 text-sm font-medium text-text-secondary hover:text-text-primary mb-4"><ArrowLeft size={14} /> Back</a>
        <h1 className="text-2xl font-extrabold tracking-tight mb-6">Create a New Habit</h1>
        <form onSubmit={handleSubmit} className="bg-surface border border-subtle rounded-2xl p-6 shadow-sm space-y-4">
          <Input label="Habit Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Study DSA" required />
          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-2">Type</label>
            <div className="grid grid-cols-2 gap-2">
              {['binary', 'numeric', 'target', 'avoidance'].map((t) => (
                <button key={t} type="button" onClick={() => setType(t)} className={`rounded-lg border px-3 py-2.5 text-sm font-medium transition-all ${type === t ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-900/10 dark:text-emerald-300' : 'border-subtle bg-background hover:bg-surface-subtle'}`}>
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <Input label="Target Value" type="number" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="2" />
          <Input label="Unit" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="hours" />
          <Button type="submit" variant="primary" className="w-full mt-2" disabled={loading}>{loading ? 'Creating...' : 'Create Habit'}</Button>
        </form>
      </div>
    </AppShell>
  );
}
