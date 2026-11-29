'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, LogIn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { instituteConfig } from '@/config/institute.config';

export default function TermsConditionsPage() {
  return (
    <div className="min-h-screen bg-[#fafbff] font-sans text-slate-900 pb-20 selection:bg-[#2563eb] selection:text-white overflow-x-clip">
      {/* Top Header & Brand Bar */}
      <header className="sticky top-0 z-50 border-b border-indigo-100/60 bg-[#f8f6fc]/90 backdrop-blur-md transition-all">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white p-1 border border-indigo-100 shadow-sm shadow-blue-500/10 group-hover:scale-105 transition-transform overflow-hidden shrink-0">
              <img src="/images/logo.png" alt="EnglishGate Logo" className="h-full w-full object-contain" />
            </div>
            <div className="leading-tight">
              <span className="text-lg sm:text-xl font-black tracking-tight text-slate-900 block leading-tight">
                {instituteConfig.brand.name}
              </span>
              <span className="block text-[10px] font-bold tracking-wider uppercase text-[#2563eb]">
                Institute Sri Lanka
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3 text-xs">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-slate-600 hover:text-[#2563eb] font-semibold transition-colors px-3.5 py-1.5 rounded-full hover:bg-blue-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Home</span>
            </Link>
            <div className="h-4 w-px bg-slate-200" />
            <Link href="/login">
              <Button size="sm" className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold rounded-full px-5 h-9 shadow-md shadow-blue-500/20 gap-1.5 transition-all">
                <LogIn className="h-3.5 w-3.5" />
                <span>Login</span>
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Banner */}
      <div className="border-b border-indigo-100/60 bg-gradient-to-br from-[#f8f6fc] via-[#f2f4fc] to-[#eaf0f9] py-14">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-3">
          <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight break-words">
            Terms & Conditions
          </h1>
          <p className="text-xs text-slate-500">
            Last Updated: November 2026 • {instituteConfig.brand.legalName}
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 space-y-8 text-xs sm:text-sm text-slate-700 leading-relaxed">
        <section className="space-y-3 p-8 rounded-3xl bg-white border border-indigo-100/80 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">1. Student Enrollment & Credentials</h2>
          <p className="text-slate-600 leading-relaxed">
            Upon successful registration, each student is assigned an institutional user ID code (e.g. STU-26xxxx). Account credentials are strictly personal and non-transferable. Sharing credentials or attempting to circumvent access control is a breach of institute regulations.
          </p>
        </section>

        <section className="space-y-3 p-8 rounded-3xl bg-white border border-indigo-100/80 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">2. Monthly Subscription & Billing Cycle</h2>
          <p className="text-slate-600 leading-relaxed">
            Academic tuition is billed on a standard monthly cycle running from the 8th of each month through the 7th of the following month in Sri Lankan Rupees (LKR). Active enrollment in Zoom live sessions and PDF materials requires a verified payment status.
          </p>
        </section>

        <section className="space-y-3 p-8 rounded-3xl bg-white border border-indigo-100/80 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">3. Intellectual Property</h2>
          <p className="text-slate-600 leading-relaxed">
            All PDF study materials, lesson handouts, syllabus guides, and Zoom cloud video recordings provided through the LMS are the exclusive copyright of {instituteConfig.brand.legalName}. Unauthorized distribution, screen recording, or reselling is strictly prohibited.
          </p>
        </section>

        <section className="space-y-3 p-8 rounded-3xl bg-white border border-indigo-100/80 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">4. Code of Conduct</h2>
          <p className="text-slate-600 leading-relaxed">
            Students and teachers are expected to maintain professional, courteous interaction during physical workshops and live Zoom sessions. Violations may result in suspension of portal access.
          </p>
        </section>
      </div>
    </div>
  );
}
