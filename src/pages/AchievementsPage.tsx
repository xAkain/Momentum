import { useEffect, useMemo, useState } from 'react';
import { Lock, Trophy } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { useAuth } from '../context/AuthContext';
import { useHabitData } from '../hooks/useHabitData';
import { supabase } from '../lib/supabase';
import { achievementStates, computeAchievementStats } from '../lib/achievements';
import { evaluateAchievements } from '../lib/completions';
import { formatDateKey } from '../lib/dates';

export function AchievementsPage() {
  const { user, today } = useAuth();
  const { habits, completions, index, loading, error } = useHabitData({ rangeDays: 371 });
  const [unlocked, setUnlocked] = useState<Map<string, string>>(new Map());
  const [loadError, setLoadError] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (!user) return;
    let active = true;

    const load = async () => {
      // The chip in the header previously claimed unlocks it never checked.
      // Evaluate server-side, then read the authoritative list.
      await evaluateAchievements();
      const { data, error: fetchError } = await supabase
        .from('user_achievements')
        .select('achievement_key, earned_at')
        .eq('user_id', user.id);
      if (!active) return;
      if (fetchError) setLoadError(fetchError.message);
      setUnlocked(new Map((data ?? []).map((row) => [row.achievement_key, row.earned_at])));
      setChecking(false);
    };

    void load();
    return () => {
      active = false;
    };
  }, [user]);

  const stats = useMemo(
    () => computeAchievementStats(habits, completions, today, index),
    [habits, completions, today, index],
  );
  const states = useMemo(() => achievementStates(unlocked, stats), [unlocked, stats]);
  const unlockedCount = states.filter((state) => state.unlocked).length;

  return (
    <AppShell showHeader={false}>
      <div className="mx-auto max-w-3xl px-4 md:px-0">
        <h1 className="mb-2 text-3xl font-extrabold tracking-tight md:text-4xl">Achievements</h1>
        <p className="mb-6 text-text-secondary">
          Earned from real consistency — {unlockedCount} of {states.length} unlocked.
        </p>

        {(error || loadError) && (
          <Card className="mb-6 border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-900/10">
            <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">
              {error ?? loadError}
            </p>
          </Card>
        )}

        {loading || checking ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {[1, 2, 3, 4].map((key) => (
              <div key={key} className="h-32 animate-pulse rounded-2xl border border-subtle bg-surface" />
            ))}
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {states.map(({ definition, unlocked: isUnlocked, earnedAt, progress }) => (
              <Card
                key={definition.key}
                className={`p-5 transition-shadow hover:shadow-md ${
                  isUnlocked ? '' : 'opacity-80'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-md ${
                      isUnlocked
                        ? 'bg-gradient-to-br from-amber-400 to-amber-600 shadow-amber-500/20'
                        : 'bg-surface-subtle shadow-none'
                    }`}
                  >
                    <Trophy
                      size={18}
                      className={isUnlocked ? 'text-white' : 'text-text-tertiary'}
                      strokeWidth={2}
                      aria-hidden
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex items-center gap-2">
                      <h2 className="truncate text-base font-extrabold text-text-primary">{definition.title}</h2>
                      <Badge variant={isUnlocked ? 'success' : 'default'} className="text-[10px]">
                        {definition.xp_bonus} XP
                      </Badge>
                    </div>
                    <p className="text-xs leading-relaxed text-text-secondary">{definition.description}</p>

                    {progress && (
                      <div className="mt-3">
                        <div className="flex items-center justify-between text-[11px] text-text-tertiary">
                          <span>
                            {progress.current} / {progress.target} {progress.label}
                          </span>
                          <span>{Math.round((progress.current / progress.target) * 100)}%</span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-subtle">
                          <div
                            className={`h-full rounded-full ${
                              isUnlocked ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${Math.min(100, (progress.current / progress.target) * 100)}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {isUnlocked && earnedAt && (
                      <p className="mt-2 text-[11px] font-semibold text-emerald-600">
                        Earned {formatDateKey(earnedAt.slice(0, 10), { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                    )}
                  </div>
                  {!isUnlocked && <Lock size={14} className="mt-0.5 shrink-0 text-text-tertiary" aria-label="Locked" />}
                </div>
              </Card>
            ))}
          </div>
        )}

        <p className="mt-6 text-xs text-text-tertiary">
          Unlocks and XP bonuses are applied by the database, so they cannot be granted from the browser.
        </p>
      </div>
    </AppShell>
  );
}
