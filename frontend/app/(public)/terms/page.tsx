import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { instituteConfig } from '@/config/institute.config';

export const metadata = {
  title: 'Terms & Conditions | EnglishGate Institute Sri Lanka',
  description: 'Official academic terms, enrollment conditions, and subscription rules for EnglishGate LMS.',
};

export default function TermsConditionsPage() {
  return (
    <div className="min-h-screen bg-white font-sans text-slate-900 pb-20">
      <div className="border-b border-slate-200 bg-slate-50 py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-3">
          <Link href="/" className="text-xs font-semibold text-blue-900 hover:underline flex items-center gap-1.5 w-fit">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Institute Home</span>
          </Link>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Terms & Conditions
          </h1>
          <p className="text-xs text-slate-500">
            Last Updated: November 2026 • {instituteConfig.brand.legalName}
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 space-y-8 text-xs sm:text-sm text-slate-700 leading-relaxed">
        <section className="space-y-3">
          <h2 className="text-base font-bold text-slate-900">1. Student Enrollment & Credentials</h2>
          <p>
            Upon successful registration, each student is assigned an institutional user ID code (e.g. STU-26xxxx). Account credentials are strictly personal and non-transferable. Sharing credentials or attempting to circumvent access control is a breach of institute regulations.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-bold text-slate-900">2. Monthly Subscription & Billing Cycle</h2>
          <p>
            Academic tuition is billed on a standard monthly cycle running from the 8th of each month through the 7th of the following month in Sri Lankan Rupees (LKR). Active enrollment in Zoom live sessions and PDF materials requires a verified payment status.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-bold text-slate-900">3. Intellectual Property</h2>
          <p>
            All PDF study materials, lesson handouts, syllabus guides, and Zoom cloud video recordings provided through the LMS are the exclusive copyright of {instituteConfig.brand.legalName}. Unauthorized distribution, screen recording, or reselling is strictly prohibited.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-bold text-slate-900">4. Code of Conduct</h2>
          <p>
            Students and teachers are expected to maintain professional, courteous interaction during physical workshops and live Zoom sessions. Violations may result in suspension of portal access.
          </p>
        </section>
      </div>
    </div>
  );
}

