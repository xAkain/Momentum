import { type ReactNode } from 'react';
import { cn } from '../../lib/utils';

export interface CardProps {
  children: ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export function Card({ children, className, padding = 'md' }: CardProps) {
  const p = { none: '', sm: 'p-3', md: 'p-5', lg: 'p-6' }[padding];
  return (
    <div className={cn('bg-surface border border-subtle rounded-xl shadow-sm transition-shadow hover:shadow-md', p, className)}>
      {children}
    </div>
  );
}
