'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, LogIn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { instituteConfig } from '@/config/institute.config';

export default function PrivacyPolicyPage() {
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
            Privacy Policy
          </h1>
          <p className="text-xs text-slate-500">
            Last Updated: November 2026 • {instituteConfig.brand.legalName}
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 space-y-8 text-xs sm:text-sm text-slate-700 leading-relaxed">
        <section className="space-y-3 p-8 rounded-3xl bg-white border border-indigo-100/80 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">1. Information We Collect</h2>
          <p className="text-slate-600 leading-relaxed">
            {instituteConfig.brand.name} collects student personal information (such as full name, email address, phone number, address, date of birth, and enrollment records) solely to provide academic learning services, manage tuition billing, issue unique student identification codes (STU-26xxxx), and facilitate live Zoom lecture access.
          </p>
        </section>

        <section className="space-y-3 p-8 rounded-3xl bg-white border border-indigo-100/80 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">2. Zoom & Video Recording Data</h2>
          <p className="text-slate-600 leading-relaxed">
            When participating in online lectures, students join encrypted Zoom sessions. Course instructors may record live classroom sessions for educational revision purposes. These recordings are securely stored and published strictly within the authenticated student LMS portal for enrolled course participants.
          </p>
        </section>

        <section className="space-y-3 p-8 rounded-3xl bg-white border border-indigo-100/80 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">3. Data Security & Storage</h2>
          <p className="text-slate-600 leading-relaxed">
            We implement 256-bit encryption, salted password hashing, and Role-Based Access Control (RBAC) to ensure unauthorized individuals cannot access your academic or payment records.
          </p>
        </section>

        <section className="space-y-3 p-8 rounded-3xl bg-white border border-indigo-100/80 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">4. Contact & Inquiries</h2>
          <p className="text-slate-600 leading-relaxed">
            For privacy inquiries or data update requests, please contact our administrative desk at{' '}
            <span className="font-mono text-[#2563eb] font-bold">{instituteConfig.contact.generalEmail}</span> or visit our headquarters at {instituteConfig.contact.headquartersAddress}.
          </p>
        </section>
      </div>
    </div>
  );
}
