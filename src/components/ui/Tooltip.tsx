import { type ReactNode } from 'react';
import { cn } from '../../lib/utils';

export interface TooltipProps {
  children: ReactNode;
  content: string;
  className?: string;
}

export function Tooltip({ children, content, className }: TooltipProps) {
  return (
    <span className={cn('relative group', className)}>
      {children}
      <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 text-xs font-medium text-white bg-text-primary rounded-md shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none whitespace-nowrap z-50 dark:bg-surface-dark border border-border dark:border-border-dark">
        {content}
      </span>
    </span>
  );
}
