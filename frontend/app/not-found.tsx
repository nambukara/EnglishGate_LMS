'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  GraduationCap,
  Home,
  ArrowLeft,
  LayoutDashboard,
  BookOpen,
  Search,
  Phone,
  Mail,
  LogIn,
  UserPlus,
  Compass,
  AlertTriangle,
  HelpCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { instituteConfig } from '@/config/institute.config';

export default function NotFound() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();

  // Resolve user dashboard based on role
  const getDashboardHref = () => {
    if (!user) return '/login';
    switch (user.role) {
      case 'ADMIN':
        return '/admin/dashboard';
      case 'TEACHER':
        return '/teacher/dashboard';
      case 'CENTER_MANAGER':
        return '/center-manager/dashboard';
      case 'STUDENT':
      default:
        return '/student/dashboard';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-100 flex flex-col justify-between selection:bg-[#0c2340] selection:text-white font-sans">
      {/* Top Header / Branding Bar */}
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur-md sticky top-0 z-30 px-4 sm:px-8 py-3.5 shadow-2xs">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group transition-transform hover:scale-[1.01]">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#0c2340] to-[#163b66] flex items-center justify-center text-white shadow-sm ring-1 ring-slate-900/10">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <span className="font-extrabold text-base tracking-tight text-[#0c2340] block leading-none">
                {instituteConfig.brand.name}
              </span>
              <span className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase block mt-0.5">
                Learning Management System
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3 text-xs">
            <Link href="/courses" className="hidden sm:inline-flex text-slate-600 hover:text-[#2563eb] font-medium transition-colors px-2 py-1">
              Courses
            </Link>
            {isAuthenticated ? (
              <Link href={getDashboardHref()}>
                <Button size="sm" className="bg-[#0c2340] hover:bg-[#163b66] text-white text-xs gap-1.5 font-semibold h-8.5">
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  <span>Dashboard</span>
                </Button>
              </Link>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/login">
                  <Button variant="outline" size="sm" className="text-xs h-8.5 border-slate-300 font-semibold text-slate-700 hover:bg-slate-50">
                    <LogIn className="h-3.5 w-3.5 mr-1" />
                    Sign In
                  </Button>
                </Link>
                <Link href="/register" className="hidden sm:inline-flex">
                  <Button size="sm" className="bg-[#0c2340] hover:bg-[#163b66] text-white text-xs h-8.5 font-semibold">
                    Register
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-12 sm:py-16">
        <div className="max-w-3xl w-full mx-auto text-center space-y-8 animate-in fade-in zoom-in-95 duration-200">
          
          {/* Badge & Graphic */}
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-rose-50 border border-rose-200/80 text-rose-800 text-xs font-bold tracking-wide uppercase shadow-2xs">
              <AlertTriangle className="h-3.5 w-3.5 text-rose-600 shrink-0" />
              <span>Error 404 • Page Not Found</span>
            </div>

            {/* Large 404 Visual Number */}
            <div className="relative select-none py-2">
              <h1 className="font-extrabold text-7xl sm:text-9xl tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-[#0c2340] via-[#163b66] to-[#c9182b] font-mono leading-none drop-shadow-xs">
                404
              </h1>
              <div className="absolute inset-0 -z-10 flex items-center justify-center blur-3xl opacity-15">
                <div className="h-44 w-72 bg-gradient-to-r from-blue-700 to-rose-600 rounded-full" />
              </div>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Oops! We couldn&apos;t find the page you&apos;re looking for.
            </h2>
            <p className="max-w-lg mx-auto text-sm text-slate-600 leading-relaxed">
              The address might be misspelled, the page may have been relocated, or it is temporarily offline. Let us help you find your way back.
            </p>
          </div>

          {/* Primary Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Button
              onClick={() => router.back()}
              variant="outline"
              size="md"
              className="text-xs h-10 px-4 font-semibold text-slate-700 border-slate-300 hover:bg-slate-50 gap-1.5 shadow-2xs"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Go Back</span>
            </Button>

            <Link href="/">
              <Button
                size="md"
                className="bg-[#0c2340] hover:bg-[#163b66] text-white text-xs h-10 px-5 font-bold gap-2 shadow-sm"
              >
                <Home className="h-4 w-4" />
                <span>Institute Homepage</span>
              </Button>
            </Link>

            {isAuthenticated ? (
              <Link href={getDashboardHref()}>
                <Button
                  size="md"
                  className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs h-10 px-4 font-semibold gap-1.5 shadow-2xs"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  <span>Go to My Dashboard</span>
                </Button>
              </Link>
            ) : (
              <Link href="/courses">
                <Button
                  variant="outline"
                  size="md"
                  className="text-xs h-10 px-4 font-semibold text-[#0c2340] border-[#0c2340]/30 hover:bg-blue-50/60 gap-1.5"
                >
                  <BookOpen className="h-4 w-4 text-[#0c2340]" />
                  <span>Browse Courses</span>
                </Button>
              </Link>
            )}
          </div>

          {/* Useful Quick Destinations Card Grid */}
          <div className="pt-6">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4">
              Popular Destinations & Help
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
              <Link
                href="/courses"
                className="group p-4 rounded-xl border border-slate-200/90 bg-white hover:border-blue-900/40 hover:shadow-md transition-all space-y-1.5"
              >
                <div className="h-8 w-8 rounded-lg bg-blue-50 text-[#0c2340] flex items-center justify-center group-hover:bg-[#0c2340] group-hover:text-white transition-colors">
                  <BookOpen className="h-4 w-4" />
                </div>
                <h3 className="text-xs font-bold text-slate-900 group-hover:text-[#2563eb]">
                  Academic Courses
                </h3>
                <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                  Explore Spoken English, IELTS Academic, Cambridge O/L & A/L programs.
                </p>
              </Link>

              <Link
                href={isAuthenticated ? getDashboardHref() : '/login'}
                className="group p-4 rounded-xl border border-slate-200/90 bg-white hover:border-blue-900/40 hover:shadow-md transition-all space-y-1.5"
              >
                <div className="h-8 w-8 rounded-lg bg-amber-50 text-amber-800 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition-colors">
                  <GraduationCap className="h-4 w-4" />
                </div>
                <h3 className="text-xs font-bold text-slate-900 group-hover:text-[#2563eb]">
                  {isAuthenticated ? 'Student Portal' : 'Student Sign In'}
                </h3>
                <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                  Access Zoom lecture links, downloadable PDFs, recordings, and attendance records.
                </p>
              </Link>

              <Link
                href="/register"
                className="group p-4 rounded-xl border border-slate-200/90 bg-white hover:border-blue-900/40 hover:shadow-md transition-all space-y-1.5"
              >
                <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                  <UserPlus className="h-4 w-4" />
                </div>
                <h3 className="text-xs font-bold text-slate-900 group-hover:text-[#2563eb]">
                  New Registration
                </h3>
                <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                  Join EnglishGate Institute online or at our physical branch campuses.
                </p>
              </Link>
            </div>
          </div>

          {/* Student Support Contact Helper */}
          <div className="pt-2 text-xs text-slate-500 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            <span className="flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-[#0c2340]" />
              <span>Student Helpline: <strong className="text-slate-700">{instituteConfig.contact.hotline || instituteConfig.contact.generalPhone}</strong></span>
            </span>
            <span className="flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-[#0c2340]" />
              <span>Email: <strong className="text-slate-700">{instituteConfig.contact.generalEmail}</strong></span>
            </span>
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-4 px-4 text-center text-xs text-slate-500">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>© {new Date().getFullYear()} {instituteConfig.brand.legalName}. All rights reserved.</p>
          <div className="flex items-center gap-4 text-[11px]">
            <Link href="/privacy" className="hover:text-slate-800 transition-colors">Privacy Policy</Link>
            <span className="text-slate-300">•</span>
            <Link href="/terms" className="hover:text-slate-800 transition-colors">Terms of Service</Link>
            <span className="text-slate-300">•</span>
            <Link href="/" className="hover:text-slate-800 transition-colors">Campuses</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
