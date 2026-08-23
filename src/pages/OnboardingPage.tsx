import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, BookOpen, Dumbbell, Briefcase, HeartPulse, Palette, Lightbulb, Zap } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Button } from '../components/ui/Button';

const categories = [
  { name: 'Academics', icon: BookOpen, color: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/20 dark:text-indigo-300' },
  { name: 'Fitness', icon: Dumbbell, color: 'bg-rose-50 text-rose-600 dark:bg-rose-900/20 dark:text-rose-300' },
  { name: 'Career', icon: Briefcase, color: 'bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-300' },
  { name: 'Health', icon: HeartPulse, color: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-300' },
  { name: 'Personal Growth', icon: Lightbulb, color: 'bg-violet-50 text-violet-600 dark:bg-violet-900/20 dark:text-violet-300' },
  { name: 'Creativity', icon: Palette, color: 'bg-cyan-50 text-cyan-600 dark:bg-cyan-900/20 dark:text-cyan-300' },
  { name: 'Productivity', icon: Zap, color: 'bg-orange-50 text-orange-600 dark:bg-orange-900/20 dark:text-orange-300' },
];

export function OnboardingPage() {
  const [step, setStep] = useState(1);
  const [selectedCategory, setSelectedCategory] = useState('Academics');
  const [habitName, setHabitName] = useState('Study DSA');
  const [habitType, setHabitType] = useState<'binary' | 'numeric' | 'target' | 'avoidance'>('numeric');
  const [targetValue, setTargetValue] = useState(2);
  const [targetUnit, setTargetUnit] = useState('hours');
  const [frequency, setFrequency] = useState('Every day');
  const [difficulty, setDifficulty] = useState('Medium');
  const [done, setDone] = useState(false);

  const handleFinish = async () => {
    setDone(true);
    const { data: session } = await supabase.auth.getSession();
    const userId = session.session?.user.id;
    if (!userId) return;

    // Get or create category
    let categoryId: string | null = null;
    const { data: catData } = await supabase.from('categories').select('id').eq('user_id', userId).eq('name', selectedCategory).single();
    if (catData) categoryId = catData.id;
    else {
      const { data: newCat } = await supabase.from('categories').insert({ user_id: userId, name: selectedCategory, color_hex: '#10b981', icon_name: 'circle' }).select('id').single();
      if (newCat) categoryId = newCat.id;
    }

    // Create habit
    await supabase.from('habits').insert({
      user_id: userId,
      name: habitName,
      category_id: categoryId,
      habit_type: habitType,
      schedule_type: 'daily',
      days_of_week: [0, 1, 2, 3, 4, 5, 6],
      times_per_week: 7,
      target_value: targetValue,
      target_unit: targetUnit,
      base_xp: difficulty === 'Hard' ? 15 : difficulty === 'Medium' ? 10 : 5,
      is_active: true,
      rest_days: [],
      freeze_uses_remaining: 3,
    });
  };

  if (done) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center mx-auto mb-6 shadow-xl shadow-amber-500/20">
            <Sparkles size={36} className="text-white" strokeWidth={2.5} />
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-3">Your first streak starts today.</h1>
          <p className="text-text-secondary mb-8 leading-relaxed">Habit created. Momentum activated. Now complete it today to begin your journey.</p>
          <a href="/dashboard">
            <Button variant="primary" size="lg" className="gap-2">Go to Dashboard <ArrowRight size={18} /></Button>
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background px-4 py-12 md:py-20 flex items-center justify-center">
      <div className="w-full max-w-xl">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center shadow-sm">
              <span className="text-white font-extrabold text-sm tracking-tighter leading-none">M</span>
            </div>
            <span className="text-lg font-extrabold tracking-tighter">Momentum</span>
          </Link>
          <h1 className="text-3xl font-extrabold tracking-tight mb-2">Let's get started</h1>
          <p className="text-text-secondary">A quick setup to personalize your experience.</p>
        </div>

        <div className="bg-surface border border-subtle rounded-3xl shadow-sm p-6 md:p-8">
          <div className="flex items-center gap-2 mb-6">
            {[1, 2, 3].map((s) => (
              <div key={s} className={`h-1.5 rounded-full flex-1 ${s <= step ? 'bg-emerald-500' : 'bg-surface-subtle'}`} />
            ))}
            <span className="text-xs font-semibold text-text-tertiary ml-2">{step}/3</span>
          </div>

          {step === 1 && (
            <div>
              <h2 className="text-xl font-bold tracking-tight mb-2">What do you want to improve?</h2>
              <p className="text-sm text-text-secondary mb-6">Choose a category that matches your first habit.</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {categories.map((cat) => (
                  <button
                    key={cat.name}
                    onClick={() => { setSelectedCategory(cat.name); setStep(2); }}
                    className={`flex flex-col items-center gap-2.5 p-4 rounded-xl border transition-all ${selectedCategory === cat.name ? 'border-emerald-300 bg-emerald-50/50 shadow-sm dark:border-emerald-700 dark:bg-emerald-900/10' : 'border-subtle hover:border-emerald-200 hover:bg-surface-hover'}`}
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${cat.color}`}>
                      <cat.icon size={20} strokeWidth={2} />
                    </div>
                    <span className="text-xs font-semibold">{cat.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <h2 className="text-xl font-bold tracking-tight mb-1">Create your first habit</h2>
              <p className="text-sm text-text-secondary mb-6">Let's set it up with real parameters.</p>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-text-secondary mb-1.5">Habit Name</label>
                  <input type="text" value={habitName} onChange={(e) => setHabitName(e.target.value)} className="w-full rounded-lg border border-subtle bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500" placeholder="Study DSA" />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { label: 'Numeric', val: 'numeric' as const, desc: 'Hours / Count' },
                    { label: 'Binary', val: 'binary' as const, desc: 'Done / Not Done' },
                    { label: 'Target', val: 'target' as const, desc: 'Problems / Pages' },
                  ]).map((t) => (
                    <button key={t.label} onClick={() => setHabitType(t.val)} className={`rounded-lg border px-3 py-3 text-sm font-medium transition-all ${habitType === t.val ? 'border-emerald-300 bg-emerald-50 text-emerald-700 shadow-sm dark:border-emerald-700 dark:bg-emerald-900/10 dark:text-emerald-300' : 'border-subtle hover:border-emerald-200 bg-background hover:bg-surface-hover'}`}>
                      <span className="block text-xs font-bold">{t.label}</span>
                      <span className="block text-[10px] text-text-tertiary">{t.desc}</span>
                    </button>
                  ))}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-secondary mb-1.5">Target Value</label>
                  <input type="number" value={targetValue} onChange={(e) => setTargetValue(Number(e.target.value))} className="w-full rounded-lg border border-subtle bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500" placeholder="2" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-secondary mb-1.5">Unit</label>
                  <input type="text" value={targetUnit} onChange={(e) => setTargetUnit(e.target.value)} className="w-full rounded-lg border border-subtle bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500" placeholder="hours" />
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <Button variant="outline" onClick={() => setStep(1)}>Back</Button>
                <Button variant="primary" onClick={() => setStep(3)} className="flex-1">Next</Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h2 className="text-xl font-bold tracking-tight mb-1">Schedule & Difficulty</h2>
              <p className="text-sm text-text-secondary mb-6">How often and how hard?</p>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-text-secondary mb-2">Frequency</label>
                  <div className="grid grid-cols-3 gap-2">
                    {['Every day', 'Weekdays', 'Custom'].map((f) => (
                      <button key={f} onClick={() => setFrequency(f)} className={`rounded-lg border px-3 py-2.5 text-sm font-medium transition-all ${frequency === f ? 'border-emerald-300 bg-emerald-50 text-emerald-700 shadow-sm dark:border-emerald-700 dark:bg-emerald-900/10 dark:text-emerald-300' : 'border-subtle hover:border-emerald-200 bg-background hover:bg-surface-hover'}`}>{f}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-secondary mb-2">Difficulty</label>
                  <div className="grid grid-cols-3 gap-2">
                    {['Easy', 'Medium', 'Hard'].map((d) => (
                      <button key={d} onClick={() => setDifficulty(d)} className={`rounded-lg border px-3 py-2.5 text-sm font-medium transition-all ${difficulty === d ? 'border-amber-300 bg-amber-50 text-amber-700 shadow-sm dark:border-amber-700 dark:bg-amber-900/10 dark:text-amber-300' : 'border-subtle hover:border-amber-200 bg-background hover:bg-surface-hover'}`}>{d}</button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <Button variant="outline" onClick={() => setStep(2)}>Back</Button>
                <Button variant="primary" onClick={handleFinish} className="flex-1 gap-2">Create Habit <ArrowRight size={16} /></Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
