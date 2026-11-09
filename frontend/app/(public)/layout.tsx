import React from 'react';
import Link from 'next/link';
import { GraduationCap } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      {/* Public Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2">
            <GraduationCap className="h-7 w-7 text-blue-900" />
            <div>
              <span className="font-extrabold text-xl tracking-tight text-blue-950">EnglishGate</span>
              <span className="block text-[10px] uppercase font-semibold text-blue-700 tracking-wider">Institute Sri Lanka</span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-700">
            <Link href="/" className="hover:text-blue-900 transition-colors">Home</Link>
            <Link href="/#courses" className="hover:text-blue-900 transition-colors">Courses</Link>
            <Link href="/#centers" className="hover:text-blue-900 transition-colors">Physical Centers</Link>
            <Link href="/#hybrid" className="hover:text-blue-900 transition-colors">Online & Zoom</Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button variant="outline" size="sm">
                Sign In
              </Button>
            </Link>
            <Link href="/admin">
              <Button size="sm">
                LMS Portals
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Public Content */}
      <main className="flex-1">{children}</main>

      {/* Public Footer */}
      <footer className="border-t border-slate-200 bg-slate-900 text-slate-300 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 text-white font-bold text-lg mb-3">
                <GraduationCap className="h-6 w-6 text-blue-400" />
                EnglishGate
              </div>
              <p className="text-sm text-slate-400">
                Premier Hybrid English Institute in Sri Lanka. Blending physical classroom excellence with interactive Zoom digital learning.
              </p>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">Institute Portals</h4>
              <ul className="space-y-2 text-sm">
                <li><Link href="/admin" className="hover:text-white transition-colors">Admin Management</Link></li>
                <li><Link href="/teacher" className="hover:text-white transition-colors">Teacher Portal</Link></li>
                <li><Link href="/student" className="hover:text-white transition-colors">Student Learning Hub</Link></li>
                <li><Link href="/center-manager" className="hover:text-white transition-colors">Center Manager Ops</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">Delivery Modes</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li>Physical Weekend Batches</li>
                <li>Weekday Evening Zoom Lectures</li>
                <li>Recorded Lesson Archives</li>
                <li>IELTS & Spoken English Certification</li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">Currency & Payments</h4>
              <p className="text-sm text-slate-400 mb-2">
                All fees and payments are processed in Sri Lankan Rupees (LKR).
              </p>
              <div className="rounded bg-slate-800 p-2.5 text-xs text-slate-300">
                Bank Deposits • Center Counter Cash • Online Gateway
              </div>
            </div>
          </div>
          <div className="mt-8 border-t border-slate-800 pt-6 text-center text-xs text-slate-500">
            © 2026 EnglishGate Institute Sri Lanka. Production Foundation.
          </div>
        </div>
      </footer>
    </div>
  );
}

