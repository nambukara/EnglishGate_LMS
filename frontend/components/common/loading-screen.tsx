'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export interface LoadingScreenProps {
  message?: string;
  subMessage?: string;
  fullScreen?: boolean;
  className?: string;
}

export function LoadingScreen({
  message = 'Loading EnglishGate LMS...',
  subMessage = 'Premier English Language Institute Sri Lanka',
  fullScreen = true,
  className,
}: LoadingScreenProps) {
  const content = (
    <div
      className={cn(
        'relative flex flex-col items-center justify-center p-8 text-center select-none font-sans',
        className
      )}
    >
      {/* Ambient background soft glow */}
      <div className="absolute -top-16 -left-16 w-64 h-64 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-16 -right-16 w-64 h-64 rounded-full bg-cyan-400/10 blur-3xl pointer-events-none" />

      {/* Animated Logo Container with Glow & Orbiting Ring */}
      <div className="relative flex items-center justify-center mb-6">
        {/* Outer glowing pulsing aura */}
        <div className="absolute -inset-4 rounded-[2.5rem] bg-gradient-to-tr from-blue-600/25 via-indigo-500/20 to-cyan-400/25 blur-lg animate-pulse-ring" />

        {/* Orbit spinning dashed ring */}
        <div className="absolute -inset-3 rounded-[2.2rem] border-2 border-dashed border-blue-400/40 animate-spin-slow pointer-events-none" />

        {/* Floating Brand Card with EnglishGate Logo */}
        <div className="relative z-10 flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-3xl bg-white p-3.5 shadow-2xl shadow-blue-500/20 border border-slate-100 animate-logo-float">
          <img
            src="/images/logo.png"
            alt="EnglishGate Logo"
            className="h-full w-full object-contain filter drop-shadow-xs"
          />

          {/* Cyan active status dot badge (Matching sidebar design) */}
          <span className="absolute -top-1 -right-1 flex h-4 w-4">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00d2d3] opacity-75" />
            <span className="relative inline-flex rounded-full h-4 w-4 bg-[#00d2d3] border-2 border-white shadow-xs" />
          </span>
        </div>
      </div>

      {/* Brand Title Typography */}
      <div className="space-y-1 mb-5">
        <h2 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 leading-tight">
          English<span className="text-[#2563eb]">Gate</span>
        </h2>
        {subMessage && (
          <p className="text-[10px] sm:text-[11px] font-bold tracking-widest uppercase text-slate-400">
            {subMessage}
          </p>
        )}
      </div>

      {/* Modern High-Tech Shimmer Progress Bar */}
      <div className="relative h-1.5 w-48 sm:w-56 rounded-full bg-slate-200/90 overflow-hidden mb-3.5 shadow-inner">
        <div className="absolute inset-y-0 w-1/2 rounded-full bg-gradient-to-r from-[#2563eb] via-[#4f46e5] to-[#00d2d3] animate-shimmer-slide" />
      </div>

      {/* Status Label with Staggered Jumping Dots */}
      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
        <span>{message}</span>
        <span className="inline-flex space-x-1 items-center">
          <span className="h-1.5 w-1.5 rounded-full bg-[#2563eb] animate-bounce [animation-delay:-0.3s]" />
          <span className="h-1.5 w-1.5 rounded-full bg-[#2563eb] animate-bounce [animation-delay:-0.15s]" />
          <span className="h-1.5 w-1.5 rounded-full bg-[#00d2d3] animate-bounce" />
        </span>
      </div>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-50/95 backdrop-blur-md">
        {content}
      </div>
    );
  }

  return content;
}
