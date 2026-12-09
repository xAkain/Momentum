import { type ReactNode } from 'react';
import { cn } from '../../lib/utils';

export interface TooltipProps {
  children: ReactNode;
  content: string;
  className?: string;
}

/**
 * Hover *and* keyboard accessible tooltip: the wrapper is focusable and exposes
 * the text via `aria-label`, so the information is not hover-only.
 */
export function Tooltip({ children, content, className }: TooltipProps) {
  return (
    <span
      className={cn('relative inline-flex group', className)}
      tabIndex={0}
      role="note"
      aria-label={content}
    >
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2 whitespace-nowrap rounded-md border border-border bg-text-primary px-2.5 py-1 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 dark:border-border-dark dark:bg-surface-dark"
      >
        {content}
      </span>
    </span>
  );
}
