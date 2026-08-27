import { Trophy, Lock } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { ACHIEVEMENTS } from '../lib/achievements';

export function AchievementsPage() {
  // For Phase 3: show achievement definitions with placeholder unlocked status
  // Real unlock logic runs via evaluateAchievements in lib/achievements
  return (
    <AppShell showHeader={false}>
      <div className="max-w-3xl mx-auto px-4 md:px-0">
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-2">Achievements</h1>
        <p className="text-text-secondary mb-6">Unlocked through real consistency, streaks, and milestones.</p>

        <div className="grid sm:grid-cols-2 gap-3">
          {ACHIEVEMENTS.map((ach) => (
            <Card key={ach.key} className="p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shrink-0 shadow-md shadow-amber-500/20">
                  <Trophy size={18} className="text-white" strokeWidth={2} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-base font-extrabold text-text-primary truncate">{ach.title}</h3>
                    <Badge variant="success" className="text-[10px]">{ach.xp_bonus} XP</Badge>
                  </div>
                  <p className="text-xs text-text-secondary leading-relaxed">{ach.description}</p>
                </div>
                <Lock size={14} className="text-text-tertiary shrink-0 mt-0.5" />
              </div>
            </Card>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
