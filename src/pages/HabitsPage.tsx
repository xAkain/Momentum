import { useState, useEffect, useMemo } from 'react';
import { Search, Filter, Plus } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { AppShell } from '../components/layout/AppShell';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { HabitForm } from '../components/HabitForm';
import type { HabitType } from '../types';

export function HabitsPage() {
  const [habits, setHabits] = useState<HabitType[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'paused' | 'archived'>('all');
  const [filterCategory, setFilterCategory] = useState<string>('');
  const [categories, setCategories] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingHabit, setEditingHabit] = useState<HabitType | undefined>(undefined);

  const fetchData = async () => {
    const { data: session } = await supabase.auth.getSession();
    if (!session.session) return;
    const { data } = await supabase.from('habits').select('*').eq('user_id', session.session.user.id).order('sort_order', { ascending: true });
    setHabits(data || []);
    const { data: cats } = await supabase.from('categories').select('id, name').eq('user_id', session.session.user.id);
    setCategories(cats || []);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const filtered = useMemo(() => {
    return habits.filter((h) => {
      const matchesSearch = h.name.toLowerCase().includes(search.toLowerCase()) || (h.description || '').toLowerCase().includes(search.toLowerCase());
      const matchesStatus = filterStatus === 'all' || (filterStatus === 'active' && h.is_active && !h.is_paused) || (filterStatus === 'paused' && h.is_paused) || (filterStatus === 'archived' && !h.is_active);
      const matchesCategory = !filterCategory || h.category_id === filterCategory;
      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [habits, search, filterStatus, filterCategory]);

  const grouped = useMemo(() => {
    const groups: Record<string, HabitType[]> = {};
    for (const h of filtered) {
      const catName = categories.find((c) => c.id === h.category_id)?.name || 'Uncategorized';
      if (!groups[catName]) groups[catName] = [];
      groups[catName].push(h);
    }
    return groups;
  }, [filtered, categories]);

  const handleArchive = async (habitId: string) => {
    await supabase.from('habits').update({ is_active: false }).eq('id', habitId);
    fetchData();
  };

  const handlePause = async (habitId: string, paused: boolean) => {
    await supabase.from('habits').update({ is_paused: paused }).eq('id', habitId);
    fetchData();
  };

  return (
    <AppShell showHeader={false}>
      <div className="max-w-4xl mx-auto px-4 md:px-0">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">Habits</h1>
            <p className="text-text-secondary mt-1">Create, manage, and track your consistency.</p>
          </div>
          <Button variant="primary" size="sm" className="gap-1.5" onClick={() => { setEditingHabit(undefined); setShowForm(true); }}>
            <Plus size={16} strokeWidth={2.5} /> New
          </Button>
        </div>

        {/* Search + Filter */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <div className="relative flex-1 min-w-[240px]">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search habits..."
              className="w-full rounded-xl border border-subtle bg-background pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-text-tertiary" />
            {(['all', 'active', 'paused', 'archived'] as const).map((s) => (
              <button key={s} onClick={() => setFilterStatus(s)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${filterStatus === s ? 'bg-emerald-600 text-white' : 'bg-surface-subtle text-text-secondary hover:text-text-primary'}`}>
                {s}
              </button>
            ))}
          </div>
          {categories.length > 0 && (
            <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className="rounded-xl border border-subtle bg-background px-3 py-2.5 text-xs font-medium text-text-secondary focus:outline-none focus:ring-2 focus:ring-emerald-500/20">
              <option value="">All categories</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          )}
        </div>

        {loading ? (
          <div className="grid md:grid-cols-2 gap-4">
            {[1, 2, 3].map((i) => <div key={i} className="h-32 bg-surface border border-subtle rounded-2xl animate-pulse" />)}
          </div>
        ) : filtered.length === 0 ? (
          <Card padding="lg">
            <div className="text-center py-10">
              <h3 className="text-lg font-bold tracking-tight mb-2">No habits found</h3>
              <p className="text-sm text-text-secondary mb-6">Adjust filters or create a new habit to get started.</p>
              <Button variant="primary" onClick={() => { setEditingHabit(undefined); setShowForm(true); }}>Create Habit</Button>
            </div>
          </Card>
        ) : (
          <div className="space-y-8">
            {Object.entries(grouped).map(([catName, groupHabits]) => (
              <div key={catName}>
                <h3 className="text-sm font-extrabold text-text-tertiary uppercase tracking-wider mb-3">{catName}</h3>
                <div className="grid md:grid-cols-2 gap-3">
                  {(groupHabits as HabitType[]).map((h) => (
                    <div key={h.id} className="bg-surface border border-subtle rounded-2xl p-5 shadow-sm hover:shadow-md transition-all">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <a href={`/habits/${h.id}`} className="text-base font-bold text-text-primary hover:text-emerald-600 transition-colors truncate block">{h.name}</a>
                          <p className="text-xs text-text-secondary mt-0.5">{h.habit_type} · Target: {h.target_value} {h.target_unit} · {h.schedule_type}</p>
                          <div className="flex items-center gap-3 mt-3">
                            <button onClick={() => { setEditingHabit(h); setShowForm(true); }} className="text-xs font-semibold text-indigo-500 hover:text-indigo-600">Edit</button>
                            <button onClick={() => handlePause(h.id, !h.is_paused)} className="text-xs font-semibold text-amber-500 hover:text-amber-600">{h.is_paused ? 'Resume' : 'Pause'}</button>
                            <button onClick={() => handleArchive(h.id)} className="text-xs font-semibold text-text-tertiary hover:text-red-500">Archive</button>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <Badge variant={h.is_paused ? 'warning' : 'success'} className="text-[10px]">{h.is_paused ? 'Paused' : 'Active'}</Badge>
                          <span className="text-[10px] text-text-tertiary">{h.base_xp} XP</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <HabitForm open={showForm} habit={editingHabit} onClose={() => { setShowForm(false); setEditingHabit(undefined); }} onSuccess={() => { fetchData(); setShowForm(false); setEditingHabit(undefined); }} />
    </AppShell>
  );
}
