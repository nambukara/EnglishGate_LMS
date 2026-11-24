import * as React from 'react';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'default' | 'accent' | 'success';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', isLoading = false, children, disabled, ...props }, ref) => {
    const baseStyles =
      'inline-flex items-center justify-center font-semibold font-sans tracking-tight transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0c2340] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 select-none active:scale-[0.98] cursor-pointer';

    const normalizedVariant = variant === 'default' ? 'primary' : variant;

    const variants = {
      primary:
        'bg-gradient-to-r from-[#0c2340] via-[#102d52] to-[#1e3a8a] text-white shadow-sm hover:from-[#102d52] hover:to-[#2563eb] hover:shadow-md border border-[#0c2340]/40',
      accent:
        'bg-gradient-to-r from-[#c9182b] via-[#dc2626] to-[#e11d48] text-white shadow-sm hover:from-[#b91c1c] hover:to-[#be123c] hover:shadow-md border border-red-700/30',
      success:
        'bg-gradient-to-r from-emerald-600 to-teal-700 text-white shadow-sm hover:from-emerald-700 hover:to-teal-800 hover:shadow-md border border-emerald-700/30',
      secondary:
        'bg-slate-100 text-slate-900 hover:bg-slate-200/90 border border-slate-200/90 shadow-2xs',
      outline:
        'border border-slate-300/90 bg-white text-slate-800 hover:bg-slate-50 hover:border-slate-400 hover:text-slate-900 shadow-2xs',
      ghost:
        'text-slate-700 hover:bg-slate-100/90 hover:text-slate-900',
      destructive:
        'bg-gradient-to-r from-[#c9182b] to-[#dc2626] text-white hover:from-[#b91c1c] hover:to-[#b91c1c] shadow-sm border border-red-700/30',
    };

    const sizes = {
      sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
      md: 'h-10 px-4 text-sm rounded-xl gap-2',
      lg: 'h-11 px-5 text-sm sm:text-base rounded-xl gap-2.5',
      icon: 'h-9 w-9 rounded-lg',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, variants[normalizedVariant], sizes[size], className)}
        {...props}
      >
        {isLoading && <Loader2 className="h-4 w-4 animate-spin text-current shrink-0" />}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
