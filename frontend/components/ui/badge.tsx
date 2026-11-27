import * as React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'secondary' | 'success' | 'warning' | 'destructive' | 'outline' | 'info' | 'accent';
}

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  const variants = {
    default: 'bg-blue-50 text-[#2563eb] border-blue-200/80 font-semibold',
    secondary: 'bg-slate-100 text-slate-700 border-slate-200/80 font-medium',
    success: 'bg-emerald-50 text-emerald-800 border-emerald-200/90 font-semibold',
    warning: 'bg-amber-50 text-amber-900 border-amber-200/90 font-semibold',
    destructive: 'bg-rose-50 text-rose-800 border-rose-200/90 font-semibold',
    accent: 'bg-red-50 text-[#c9182b] border-red-200/90 font-semibold',
    outline: 'border border-slate-300/90 text-slate-700 bg-white shadow-2xs font-medium',
    info: 'bg-sky-50 text-sky-900 border-sky-200/90 font-semibold',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-sans tracking-wide transition-colors gap-1 leading-normal',
        variants[variant],
        className
      )}
      {...props}
    />
  );
}
