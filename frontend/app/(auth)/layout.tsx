'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Sparkles, BookOpen, ShieldCheck } from 'lucide-react';
import { instituteConfig } from '@/config/institute.config';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen bg-gradient-to-br from-[#f8f6fc] via-[#f2f4fc] to-[#eaf0f9] flex flex-col justify-between py-8 sm:py-12 px-4 sm:px-6 lg:px-8 font-sans overflow-x-clip selection:bg-[#5c65e8] selection:text-white">
      {/* Floating 3D Pastel Shapes (Matching Landing Page Hero & Catalog) */}
      {/* 1. Mint 3D Rotated Diamond */}
      <div className="absolute top-10 left-[8%] hidden md:block w-14 h-14 bg-gradient-to-br from-emerald-200 to-teal-300 rounded-2xl rotate-45 shadow-lg shadow-teal-500/15 opacity-75 pointer-events-none" />

      {/* 2. Peach/Coral 3D Rotated Diamond */}
      <div className="absolute bottom-12 right-[10%] hidden md:block w-16 h-16 bg-gradient-to-tr from-rose-200 to-orange-200 rounded-2xl -rotate-12 shadow-lg shadow-rose-400/20 opacity-70 pointer-events-none" />

      {/* 3. Soft Ambient Blur Glows */}
      <div className="absolute top-1/4 right-1/4 w-[420px] h-[300px] bg-indigo-500/10 blur-[130px] rounded-full pointer-events-none" />
      <div className="absolute bottom-10 left-1/4 w-[350px] h-[250px] bg-emerald-400/10 blur-[120px] rounded-full pointer-events-none" />

      {/* Top Header Bar */}
      <div className="relative z-10 mx-auto w-full max-w-xl flex items-center justify-between pb-6">
        {/* Brand Logo & Name */}
        <Link href="/" className="inline-flex items-center gap-3 group">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white p-1 border border-indigo-100 shadow-sm shadow-indigo-500/10 group-hover:scale-105 transition-transform overflow-hidden shrink-0">
            <img src="/images/logo.png" alt="EnglishGate Logo" className="h-full w-full object-contain" />
          </div>
          <div className="text-left">
            <span className="text-lg sm:text-xl font-black tracking-tight text-slate-900 block leading-tight font-sans">
              {instituteConfig.brand.name}
            </span>
            <span className="block text-[10px] font-bold tracking-wider uppercase text-[#5c65e8]">
              Institute Sri Lanka
            </span>
          </div>
        </Link>

        {/* Back to Home Pill */}
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/90 hover:bg-white border border-indigo-200/80 hover:border-[#5c65e8] text-xs font-semibold text-slate-700 hover:text-[#5c65e8] shadow-xs hover:shadow transition-all"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span className="hidden xs:inline">Back to Home</span>
          <span className="xs:hidden">Home</span>
        </Link>
      </div>

      {/* Centered Auth Card Container */}
      <div className="relative z-10 mx-auto w-full max-w-xl my-auto">
        <div className="bg-white/95 backdrop-blur-md py-7 px-5 sm:py-9 sm:px-10 shadow-2xl shadow-indigo-900/10 border border-indigo-100/90 rounded-3xl">
          {children}
        </div>
      </div>

      {/* Bottom Footer Navigation */}
      <div className="relative z-10 mx-auto w-full max-w-xl pt-6 flex flex-wrap items-center justify-between text-xs text-slate-500 gap-3 border-t border-indigo-100/60 mt-4">
        <div className="flex items-center gap-3">
          <Link href="/courses" className="hover:text-[#5c65e8] font-medium transition-colors">
            Explore Courses
          </Link>
          <span>•</span>
          <Link href="/privacy" className="hover:text-[#5c65e8] font-medium transition-colors">
            Privacy Policy
          </Link>
          <span>•</span>
          <Link href="/terms" className="hover:text-[#5c65e8] font-medium transition-colors">
            Terms & Conditions
          </Link>
        </div>

        <div className="text-[11px] text-slate-400">
          <span>&copy; {new Date().getFullYear()} {instituteConfig.brand.name}</span>
        </div>
      </div>
    </div>
  );
}
