import { type ReactNode, useId } from 'react';
import { cn } from '../../lib/utils';
import { X } from 'lucide-react';
import { useDialogA11y } from '../../hooks/useDialogA11y';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  className?: string;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl';
}

/** Shared accessible modal (Escape, focus trap, scroll lock, labels). */
export function Dialog({ open, onClose, title, children, className, maxWidth = 'md' }: DialogProps) {
  const titleId = useId();
  const containerRef = useDialogA11y(open, onClose);

  if (!open) return null;

  const maxW = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-lg', xl: 'max-w-xl' }[maxWidth];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} aria-hidden />
      <div
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        className={cn('relative bg-surface border border-subtle rounded-2xl shadow-2xl w-full focus:outline-none', maxW, className)}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-subtle">
          {title && (
            <h2 id={titleId} className="text-lg font-semibold text-text-primary tracking-tight">
              {title}
            </h2>
          )}
          <button
            type="button"
            onClick={onClose}
            className="ml-auto p-1.5 rounded-lg hover:bg-surface-subtle transition-colors text-text-secondary hover:text-text-primary"
            aria-label="Close dialog"
          >
            <X size={18} strokeWidth={2} aria-hidden />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}
