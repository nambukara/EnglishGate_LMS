import * as React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'secondary' | 'success' | 'warning' | 'destructive' | 'outline' | 'info';
}

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  const variants = {
    default: 'bg-blue-50 text-blue-900 border-blue-200/80 font-semibold',
    secondary: 'bg-slate-100 text-slate-700 border-slate-200/80',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200/80 font-semibold',
    warning: 'bg-amber-50 text-amber-800 border-amber-200/80 font-semibold',
    destructive: 'bg-rose-50 text-rose-700 border-rose-200/80 font-semibold',
    outline: 'border border-slate-300/90 text-slate-700 bg-white shadow-2xs',
    info: 'bg-sky-50 text-sky-800 border-sky-200/80 font-semibold',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide transition-colors gap-1',
        variants[variant],
        className
      )}
      {...props}
    />
  );
}
