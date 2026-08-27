import { Trophy } from 'lucide-react';

interface MilestoneToastProps {
  milestone: string;
  message: string;
  onClose?: () => void;
}

export function MilestoneToast({ milestone, message, onClose }: MilestoneToastProps) {
  return (
    <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[70] bg-surface border border-subtle rounded-2xl shadow-2xl px-6 py-4 max-w-md animate-in slide-in-from-top-2">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shrink-0 shadow-md shadow-amber-500/20">
          <Trophy size={20} className="text-white" strokeWidth={2.5} />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-extrabold text-text-primary tracking-tight">{milestone}</h3>
          <p className="text-xs text-text-secondary mt-1 leading-relaxed">{message}</p>
        </div>
        {onClose && (
          <button onClick={onClose} className="text-xs text-text-tertiary hover:text-text-primary font-medium" aria-label="Close">Done</button>
        )}
      </div>
    </div>
  );
}
