import React from 'react';
import Link from 'next/link';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col justify-center bg-gradient-to-b from-slate-50 via-blue-50/25 to-slate-100 py-12 sm:px-6 lg:px-8 font-sans">
      <div className="sm:mx-auto sm:w-full sm:max-w-xl text-center space-y-2">
        <Link href="/" className="inline-flex items-center gap-3 group">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white p-1.5 border border-slate-200/90 shadow-md shadow-[#0c2340]/10 group-hover:scale-105 transition-transform overflow-hidden shrink-0">
            <img src="/images/logo.png" alt="EnglishGate Logo" className="h-full w-full object-contain" />
          </div>
          <div className="text-left">
            <span className="text-2xl font-black tracking-tight text-[#0c2340] block leading-tight font-sans">
              English Gate
            </span>
            <span className="text-[11px] font-bold tracking-wider uppercase text-[#c9182b]">
              Sri Lanka LMS
            </span>
          </div>
        </Link>
      </div>

      <div className="mt-7 sm:mx-auto sm:w-full sm:max-w-xl">
        <div className="bg-white py-8 px-6 shadow-xl shadow-slate-200/70 border border-slate-200/90 sm:rounded-2xl sm:px-10">
          {children}
        </div>

        <div className="mt-6 flex items-center justify-center gap-4 text-xs text-slate-400">
          <Link href="/" className="text-[#0c2340] font-semibold hover:text-[#c9182b] transition-colors">
            ← Back to Public Website
          </Link>
          <span>•</span>
          <Link href="/courses" className="text-slate-500 hover:text-slate-800 transition-colors">
            Explore Courses
          </Link>
        </div>
      </div>
    </div>
  );
}
