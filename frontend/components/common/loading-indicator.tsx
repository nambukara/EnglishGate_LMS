import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface LoadingIndicatorProps {
  label?: string;
  message?: string;
  size?: 'sm' | 'md' | 'lg';
  fullScreen?: boolean;
  className?: string;
}

export function LoadingIndicator({
  label,
  message,
  size = 'md',
  fullScreen = false,
  className,
}: LoadingIndicatorProps) {
  const displayLabel = label || message || 'Loading...';
  const sizeMap = {
    sm: 'h-4 w-4',
    md: 'h-8 w-8',
    lg: 'h-12 w-12',
  };

  const content = (
    <div className={cn('flex flex-col items-center justify-center gap-3 p-6 text-slate-500', className)}>
      <Loader2 className={cn('animate-spin text-[#2563eb]', sizeMap[size])} />
      {displayLabel && <p className="text-sm font-medium text-slate-600">{displayLabel}</p>}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/80 backdrop-blur-sm">
        {content}
      </div>
    );
  }

  return content;
}

export function SkeletonLoader({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-md bg-slate-200', className)} />;
}

