import { type InputHTMLAttributes, forwardRef } from 'react';
import { cn } from '../../lib/utils';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  className?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(({ label, error, className, ...props }, ref) => {
  return (
    <div className="w-full">
      {label && <label htmlFor={props.id} className="block text-sm font-medium text-text-secondary mb-1.5">{label}</label>}
      <input
        ref={ref}
        className={cn(
          'w-full rounded-lg border bg-surface px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-tertiary shadow-sm transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500',
          error ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : 'border-subtle hover:border-border focus:border-emerald-500',
          className
        )}
        {...props}
      />
      {error && <p className="mt-1.5 text-xs text-red-600 font-medium">{error}</p>}
    </div>
  );
});
Input.displayName = 'Input';
