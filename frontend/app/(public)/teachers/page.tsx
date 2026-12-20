'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  GraduationCap,
  Search,
  BookOpen,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Award,
  X,
  RefreshCw,
  AlertCircle,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  LogIn,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { publicApi } from '@/services/public';
import { TeacherPublicProfile } from '@/types';
import { instituteConfig } from '@/config/institute.config';
import { LoadingScreen } from '@/components/common/loading-screen';

export default function PublicTeachersDirectoryPage() {
  const [teachers, setTeachers] = useState<TeacherPublicProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedSpecialization, setSelectedSpecialization] = useState('ALL');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const loadTeachers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await publicApi.getTeachers({
        page,
        limit: 12,
        search: search.trim() || undefined,
        specialization: selectedSpecialization !== 'ALL' ? selectedSpecialization : undefined,
      });

      setTeachers(res.data || []);
      if (res.meta) {
        setTotalPages(res.meta.totalPages || 1);
        setTotalCount(res.meta.total || 0);
      } else {
        setTotalCount((res.data || []).length);
        setTotalPages(1);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load teachers directory.');
    } finally {
      setIsLoading(false);
    }
  }, [page, search, selectedSpecialization]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadTeachers();
    }, 250);

    return () => clearTimeout(timer);
  }, [loadTeachers]);

  // Derive unique specializations from loaded teachers
  const availableSpecializations = useMemo(() => {
    const set = new Set<string>();
    for (const t of teachers) {
      for (const spec of t.specialization || []) {
        if (spec.trim()) set.add(spec.trim());
      }
    }
    return ['ALL', ...Array.from(set)];
  }, [teachers]);

  if (isLoading && teachers.length === 0) {
    return <LoadingScreen fullScreen={true} message="Loading teachers directory..." />;
  }

  return (
    <div className="min-h-screen bg-[#fafbfc] font-sans text-slate-900 selection:bg-[#2563eb] selection:text-white flex flex-col">
      {/* ========================================================
          1. NAVIGATION HEADER
      ======================================================== */}
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-md shadow-xs">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white p-1 border border-slate-200 shadow-xs group-hover:scale-105 transition-transform overflow-hidden shrink-0">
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

          <nav className="hidden md:flex items-center gap-1.5 bg-slate-100/80 border border-slate-200/80 rounded-full p-1.5 text-xs font-bold shadow-inner">
            <Link href="/" className="px-4 py-2 rounded-full text-slate-600 hover:text-[#2563eb] hover:bg-white/80 transition-all">
              Home
            </Link>
            <Link href="/courses" className="px-4 py-2 rounded-full text-slate-600 hover:text-[#2563eb] hover:bg-white/80 transition-all">
              Courses
            </Link>
            <Link href="/teachers" className="px-4 py-2 rounded-full bg-[#2563eb] text-white shadow-xs transition-all">
              Teachers
            </Link>
            <Link href="/#about" className="px-4 py-2 rounded-full text-slate-600 hover:text-[#2563eb] hover:bg-white/80 transition-all">
              About
            </Link>
            <Link href="/#contact" className="px-4 py-2 rounded-full text-slate-600 hover:text-[#2563eb] hover:bg-white/80 transition-all">
              Contact
            </Link>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link href="/login">
              <Button
                variant="outline"
                size="sm"
                className="rounded-full border-blue-200 text-xs font-bold text-[#2563eb] hover:bg-blue-50 px-4 h-9 shadow-2xs gap-1.5"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Portal Login</span>
              </Button>
            </Link>
            <Link href="/register">
              <Button
                size="sm"
                className="rounded-full bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white text-xs font-bold px-4.5 h-9 shadow-md shadow-blue-500/20 hover:scale-[1.02] active:scale-95 transition-all"
              >
                Join Now
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* ========================================================
          2. DIRECTORY HERO BANNER
      ======================================================== */}
      <section className="bg-gradient-to-b from-blue-50/60 via-slate-50 to-transparent py-14 sm:py-18 border-b border-indigo-100/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-4 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#2563eb] transition-colors mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Home</span>
          </Link>

          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-white px-4 py-1 text-xs font-bold text-[#2563eb] shadow-xs">
              <GraduationCap className="h-3.5 w-3.5" />
              <span>Certified Faculty Directory</span>
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-slate-900 leading-tight">
            Our Teachers
          </h1>

          <p className="text-slate-600 text-sm sm:text-base leading-relaxed max-w-2xl mx-auto font-medium">
            Meet our dedicated educators and discover the subjects and courses they teach.
          </p>
        </div>
      </section>

      {/* ========================================================
          3. SEARCH & FILTER CONTROLS
      ======================================================== */}
      <section className="border-b border-slate-200/80 bg-white sticky top-20 z-30 shadow-xs">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search by teacher name or subject..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="pl-9.5 pr-8 h-10 text-xs rounded-full border-slate-200 bg-slate-50/70 focus:bg-white focus:border-[#2563eb] focus:ring-1 focus:ring-blue-500 shadow-2xs"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Specialization Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
              {availableSpecializations.slice(0, 6).map((spec) => (
                <button
                  key={spec}
                  type="button"
                  onClick={() => {
                    setSelectedSpecialization(spec);
                    setPage(1);
                  }}
                  className={`px-3.5 py-1.5 text-xs font-bold rounded-full transition-all shrink-0 cursor-pointer ${
                    selectedSpecialization === spec
                      ? 'bg-[#2563eb] text-white shadow-xs'
                      : 'bg-slate-100 hover:bg-slate-200/80 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {spec === 'ALL' ? 'All Specializations' : spec}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          4. TEACHERS GRID
      ======================================================== */}
      <main className="flex-1 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Status Bar */}
          <div className="flex items-center justify-between text-xs text-slate-500 border-b border-slate-100 pb-3">
            <span>
              Showing <strong className="text-slate-800">{teachers.length}</strong> of{' '}
              <strong className="text-slate-800">{totalCount}</strong> active educators
            </span>
            {(search || selectedSpecialization !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setSelectedSpecialization('ALL');
                }}
                className="text-xs font-bold text-[#2563eb] hover:underline"
              >
                Reset Filters
              </button>
            )}
          </div>

          {/* Error Message */}
          {error && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-xs font-medium text-rose-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                <span>{error}</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={loadTeachers}
                className="text-xs font-bold rounded-full h-8"
              >
                <RefreshCw className="h-3 w-3 mr-1" />
                Retry
              </Button>
            </div>
          )}

          {/* Empty State */}
          {teachers.length === 0 && !isLoading && (
            <div className="rounded-[2.5rem] border border-slate-200/80 bg-white p-12 text-center space-y-4 max-w-md mx-auto shadow-xs">
              <GraduationCap className="h-12 w-12 text-slate-300 mx-auto" />
              <h3 className="text-base font-extrabold text-slate-800">No Teachers Found</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                We couldn&apos;t find any teachers matching your search or filters. Please try searching with different keywords.
              </p>
              <Button
                size="sm"
                onClick={() => {
                  setSearch('');
                  setSelectedSpecialization('ALL');
                }}
                className="rounded-full bg-[#2563eb] text-white text-xs font-bold"
              >
                Clear Search & Filters
              </Button>
            </div>
          )}

          {/* Teachers Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {teachers.map((teacher) => (
              <div
                key={teacher.id}
                className="rounded-[2rem] border border-slate-200/80 bg-white p-6 shadow-xs hover:shadow-xl hover:border-blue-200/80 transition-all duration-300 flex flex-col justify-between group"
              >
                <div className="space-y-4">
                  {/* Teacher Photo */}
                  <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100 border border-slate-100 flex items-center justify-center">
                    {teacher.profileImage ? (
                      <img
                        src={teacher.profileImage}
                        alt={teacher.name}
                        className="h-full w-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0c2340] to-blue-700 text-white text-3xl font-black tracking-tight">
                        {teacher.name
                          .split(' ')
                          .filter(Boolean)
                          .slice(0, 2)
                          .map((n) => n[0])
                          .join('')
                          .toUpperCase() || 'EG'}
                      </div>
                    )}
                    {teacher.isFeatured && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-md text-amber-700 font-extrabold text-[10px] flex items-center gap-1 shadow-sm border border-amber-200/60">
                        <Sparkles className="h-3 w-3 text-amber-500" />
                        Featured Educator
                      </span>
                    )}
                    {teacher.experienceYears > 0 && (
                      <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-slate-900/80 backdrop-blur-md text-white font-bold text-[10px] shadow-sm">
                        {teacher.experienceYears}+ Years Exp
                      </span>
                    )}
                  </div>

                  {/* Teacher Details */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-lg font-black text-slate-900 group-hover:text-[#2563eb] transition-colors leading-snug truncate">
                        {teacher.name}
                      </h3>
                      {teacher.activeCoursesCount > 0 && (
                        <span className="text-[10px] font-extrabold text-blue-700 bg-blue-50 border border-blue-200/60 px-2 py-0.5 rounded-full shrink-0">
                          {teacher.activeCoursesCount} Course{teacher.activeCoursesCount !== 1 ? 's' : ''}
                        </span>
                      )}
                    </div>

                    {/* Specializations */}
                    {teacher.specialization && teacher.specialization.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {teacher.specialization.slice(0, 3).map((spec, i) => (
                          <span
                            key={i}
                            className="inline-block px-2.5 py-0.5 rounded-full bg-blue-50 text-[#2563eb] text-[11px] font-bold border border-blue-100"
                          >
                            {spec}
                          </span>
                        ))}
                        {teacher.specialization.length > 3 && (
                          <span className="text-[10px] font-bold text-slate-400 self-center">
                            +{teacher.specialization.length - 3} more
                          </span>
                        )}
                      </div>
                    )}

                    {/* Academic Bio (Database only) */}
                    {teacher.bio && (
                      <p className="text-xs sm:text-sm text-slate-500 line-clamp-3 leading-relaxed font-medium">
                        {teacher.bio}
                      </p>
                    )}

                    {/* Qualifications preview */}
                    {teacher.qualifications && teacher.qualifications.length > 0 && (
                      <div className="pt-1 flex items-center gap-1.5 text-[11px] text-slate-500 font-semibold truncate">
                        <Award className="h-3.5 w-3.5 text-[#2563eb] shrink-0" />
                        <span className="truncate">{teacher.qualifications[0]}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* View Profile Button */}
                <div className="pt-5 mt-auto">
                  <Link href={`/teachers/${teacher.slug}`} className="block w-full">
                    <Button className="w-full rounded-full bg-slate-50 hover:bg-[#2563eb] text-slate-700 hover:text-white border border-slate-200/80 hover:border-[#2563eb] text-xs font-bold py-2.5 transition-all flex items-center justify-center gap-1.5 group-hover:bg-[#2563eb] group-hover:text-white shadow-2xs cursor-pointer">
                      <span>View Profile</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-6 border-t border-slate-200/80">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-full text-xs font-bold"
              >
                <ChevronLeft className="h-3.5 w-3.5 mr-1" />
                Previous
              </Button>
              <span className="text-xs font-semibold text-slate-600 px-3">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-full text-xs font-bold"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5 ml-1" />
              </Button>
            </div>
          )}
        </div>
      </main>

      {/* ========================================================
          5. CALL TO ACTION SECTION
      ======================================================== */}
      <section className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-950 text-white py-16 px-4">
        <div className="mx-auto max-w-4xl text-center space-y-5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/20 border border-blue-400/30 px-3.5 py-1 text-xs font-bold text-blue-200">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Transform Your Future</span>
          </span>
          <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
            Start Learning with Our Experienced Teachers
          </h2>
          <p className="text-blue-200 text-xs sm:text-sm max-w-xl mx-auto leading-relaxed">
            Join physical batches across Sri Lanka or participate in interactive live Zoom classes from anywhere.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link href="/courses" className="w-full sm:w-auto">
              <Button className="w-full sm:w-auto rounded-full bg-white text-blue-900 hover:bg-blue-50 font-bold text-xs px-6 h-10 shadow-lg cursor-pointer">
                Explore Courses
              </Button>
            </Link>
            <Link href="/register" className="w-full sm:w-auto">
              <Button
                variant="outline"
                className="w-full sm:w-auto rounded-full border-blue-400/60 text-white hover:bg-white/10 font-bold text-xs px-6 h-10 cursor-pointer"
              >
                Join Our Institute
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* ========================================================
          6. FOOTER
      ======================================================== */}
      <footer className="border-t border-slate-200 bg-white py-8 text-center text-xs text-slate-500">
        <div className="mx-auto max-w-7xl px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>&copy; {new Date().getFullYear()} {instituteConfig.brand.legalName}. All rights reserved.</p>
          <div className="flex items-center gap-4 text-xs font-semibold text-slate-600">
            <Link href="/" className="hover:text-[#2563eb]">Home</Link>
            <Link href="/courses" className="hover:text-[#2563eb]">Courses</Link>
            <Link href="/teachers" className="hover:text-[#2563eb]">Teachers</Link>
            <Link href="/terms" className="hover:text-[#2563eb]">Terms</Link>
            <Link href="/privacy" className="hover:text-[#2563eb]">Privacy</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
