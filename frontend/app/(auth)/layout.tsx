import React from 'react';
import Link from 'next/link';
import { GraduationCap } from 'lucide-react';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-50 py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link href="/" className="inline-flex items-center gap-2">
          <GraduationCap className="h-10 w-10 text-blue-900" />
          <span className="text-2xl font-black tracking-tight text-blue-950">EnglishGate</span>
        </Link>
        <p className="mt-2 text-xs text-slate-500 font-medium">
          Hybrid Learning Management System • Sri Lanka
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-sm border border-slate-200 sm:rounded-xl sm:px-10">
          {children}
        </div>
        <p className="mt-6 text-center text-xs text-slate-400">
          EnglishGate LMS Production Architecture Foundation
        </p>
      </div>
    </div>
  );
}

