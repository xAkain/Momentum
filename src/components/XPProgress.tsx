import { Trophy } from 'lucide-react';
import { levelProgress } from '../lib/xp';

export interface XPProgressProps {
  totalXP: number;
}

/**
 * Level progress bar. Previously the percentage compared *total* XP against the
 * next level's cumulative threshold, so the bar jumped erratically; it now
 * shows progress inside the current level.
 */
export function XPProgress({ totalXP }: XPProgressProps) {
  const progress = levelProgress(totalXP);

  return (
    <div className="bg-gradient-to-r from-emerald-600 to-emerald-800 rounded-2xl p-5 text-white shadow-xl shadow-emerald-900/20">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Trophy size={20} strokeWidth={2.5} aria-hidden />
          <span className="text-sm font-bold tracking-wide">Level {progress.level}</span>
        </div>
        <span className="text-xs font-medium opacity-80">
          {progress.xpIntoLevel} / {progress.xpForNextLevel} XP
        </span>
      </div>
      <div
        className="h-2.5 rounded-full bg-white/10 overflow-hidden"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={progress.xpForNextLevel}
        aria-valuenow={progress.xpIntoLevel}
        aria-label={`Level ${progress.level} progress`}
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-amber-300 to-amber-500 transition-all duration-500"
          style={{ width: `${progress.percent}%` }}
        />
      </div>
      <p className="text-xs opacity-70 mt-2">
        {progress.level >= 100 ? 'Max level reached' : `${progress.xpToNextLevel} XP to level ${progress.level + 1}`}
        <span className="sr-only"> · {progress.percent}% of the current level</span>
      </p>
    </div>
  );
}
