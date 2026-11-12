import React from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { instituteConfig } from '@/config/institute.config';

export const metadata = {
  title: 'Privacy Policy | EnglishGate Institute Sri Lanka',
  description: 'Official privacy and data protection policy for EnglishGate LMS students, faculty, and visitors.',
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-white font-sans text-slate-900 pb-20">
      <div className="border-b border-slate-200 bg-slate-50 py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-3">
          <Link href="/" className="text-xs font-semibold text-blue-900 hover:underline flex items-center gap-1.5 w-fit">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Institute Home</span>
          </Link>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Privacy Policy
          </h1>
          <p className="text-xs text-slate-500">
            Last Updated: November 2026 • {instituteConfig.brand.legalName}
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 space-y-8 text-xs sm:text-sm text-slate-700 leading-relaxed">
        <section className="space-y-3">
          <h2 className="text-base font-bold text-slate-900">1. Information We Collect</h2>
          <p>
            {instituteConfig.brand.name} collects student personal information (such as full name, email address, phone number, address, date of birth, and enrollment records) solely to provide academic learning services, manage tuition billing, issue unique student identification codes (STU-26xxxx), and facilitate live Zoom lecture access.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-bold text-slate-900">2. Zoom & Video Recording Data</h2>
          <p>
            When participating in online lectures, students join encrypted Zoom sessions. Course instructors may record live classroom sessions for educational revision purposes. These recordings are securely stored and published strictly within the authenticated student LMS portal for enrolled course participants.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-bold text-slate-900">3. Data Security & Storage</h2>
          <p>
            We implement 256-bit encryption, salted password hashing, and Role-Based Access Control (RBAC) to ensure unauthorized individuals cannot access your academic or payment records.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-bold text-slate-900">4. Contact & Inquiries</h2>
          <p>
            For privacy inquiries or data update requests, please contact our administrative desk at{' '}
            <span className="font-mono text-blue-900">{instituteConfig.contact.generalEmail}</span> or visit our headquarters at {instituteConfig.contact.headquartersAddress}.
          </p>
        </section>
      </div>
    </div>
  );
}

