import { Trophy } from 'lucide-react';

export interface XPProgressProps {
  currentXP: number;
  currentLevel: number;
  nextLevelXP: number;
}

export function XPProgress({ currentXP, currentLevel, nextLevelXP }: XPProgressProps) {
  const percent = Math.min(100, Math.round((currentXP / nextLevelXP) * 100));
  return (
    <div className="bg-gradient-to-r from-emerald-600 to-emerald-800 rounded-2xl p-5 text-white shadow-xl shadow-emerald-900/20">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Trophy size={20} strokeWidth={2.5} />
          <span className="text-sm font-bold tracking-wide">Level {currentLevel}</span>
        </div>
        <span className="text-xs font-medium opacity-80">{currentXP} / {nextLevelXP} XP</span>
      </div>
      <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
        <div className="h-full rounded-full bg-gradient-to-r from-amber-300 to-amber-500 transition-all duration-500" style={{ width: `${percent}%` }} />
      </div>
      <p className="text-xs opacity-70 mt-2">{nextLevelXP - currentXP} XP to next level</p>
    </div>
  );
}
