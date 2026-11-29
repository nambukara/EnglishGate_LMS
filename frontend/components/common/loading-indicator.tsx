import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { LoadingScreen } from './loading-screen';

export interface LoadingIndicatorProps {
  label?: string;
  message?: string;
  size?: 'sm' | 'md' | 'lg';
  fullScreen?: boolean;
  className?: string;
  showLogo?: boolean;
}

export function LoadingIndicator({
  label,
  message,
  size = 'md',
  fullScreen = false,
  className,
  showLogo = true,
}: LoadingIndicatorProps) {
  const displayLabel = label || message || 'Loading...';

  // If full-screen is requested, render full-screen animated logo screen
  if (fullScreen) {
    return <LoadingScreen message={displayLabel} fullScreen={true} className={className} />;
  }

  // If size is 'sm' or explicitly asked not to show logo, render compact spinner
  if (size === 'sm' || !showLogo) {
    return (
      <div className={cn('flex items-center justify-center gap-2 text-slate-500', className)}>
        <Loader2 className="h-4 w-4 animate-spin text-[#2563eb]" />
        {displayLabel && <span className="text-xs font-medium text-slate-600">{displayLabel}</span>}
      </div>
    );
  }

  // Default section/card loader with animated logo
  return (
    <LoadingScreen
      message={displayLabel}
      fullScreen={false}
      className={cn('py-8', className)}
    />
  );
}

export function SkeletonLoader({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-md bg-slate-200', className)} />;
}
