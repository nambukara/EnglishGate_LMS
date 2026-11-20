import React from 'react';
import Link from 'next/link';
import { GraduationCap, ShieldCheck } from 'lucide-react';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col justify-center bg-gradient-to-b from-slate-50 via-blue-50/20 to-slate-100 py-12 sm:px-6 lg:px-8 font-sans">
      <div className="sm:mx-auto sm:w-full sm:max-w-xl text-center space-y-2">
        <Link href="/" className="inline-flex items-center gap-2.5 group">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white p-1 border border-slate-200 shadow-md shadow-blue-900/10 group-hover:scale-105 transition-transform overflow-hidden shrink-0">
            <img src="/images/logo.png" alt="EnglishGate Logo" className="h-full w-full object-contain" />
          </div>
          <div className="text-left">
            <span className="text-2xl font-black tracking-tight text-slate-900 block leading-tight">
              EnglishGate
            </span>
            <span className="text-[10px] font-bold tracking-wider uppercase text-blue-900">
              Sri Lanka LMS
            </span>
          </div>
        </Link>
        <p className="text-xs text-slate-500 font-medium">
          Hybrid Learning Management System • Colombo • Kandy • Gampaha
        </p>
      </div>

      <div className="mt-7 sm:mx-auto sm:w-full sm:max-w-xl">
        <div className="bg-white py-8 px-6 shadow-xl shadow-slate-200/60 border border-slate-200/80 sm:rounded-2xl sm:px-10">
          {children}
        </div>

        <div className="mt-6 flex items-center justify-center gap-4 text-xs text-slate-400">
          <span className="flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-blue-700" />
            256-Bit Encrypted Portal
          </span>
          <span>•</span>
          <Link href="/" className="text-blue-900 font-semibold hover:underline">
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
