import { useEffect } from 'react';
import { Trophy, X } from 'lucide-react';

interface MilestoneToastProps {
  title: string;
  message: string;
  onClose: () => void;
  autoDismissMs?: number;
}

/** Announcement toast for achievements/milestones (polite live region). */
export function MilestoneToast({ title, message, onClose, autoDismissMs = 6000 }: MilestoneToastProps) {
  useEffect(() => {
    const timer = window.setTimeout(onClose, autoDismissMs);
    return () => window.clearTimeout(timer);
  }, [onClose, autoDismissMs, title]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-6 left-1/2 z-[70] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-2xl border border-subtle bg-surface px-6 py-4 shadow-2xl"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 shadow-md shadow-amber-500/20">
          <Trophy size={20} className="text-white" strokeWidth={2.5} aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-extrabold text-text-primary tracking-tight">{title}</h3>
          <p className="mt-1 text-xs leading-relaxed text-text-secondary">{message}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-text-tertiary hover:text-text-primary"
          aria-label="Dismiss notification"
        >
          <X size={16} aria-hidden />
        </button>
      </div>
    </div>
  );
}
