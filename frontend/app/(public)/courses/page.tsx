'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  GraduationCap,
  Search,
  BookOpen,
  Video,
  Building,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  User,
  RefreshCw,
  Sparkles,
  Calendar,
  Clock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { formatLKR } from '@/lib/currency';
import { publicApi } from '@/services/public';
import { Course } from '@/types';
import { instituteConfig } from '@/config/institute.config';

export default function PublicCoursesDirectoryPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [deliveryMode, setDeliveryMode] = useState<string>('ALL');

  const loadCourses = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await publicApi.getCourses({
        limit: 50,
        search: search.trim() || undefined,
        deliveryMode: deliveryMode !== 'ALL' ? deliveryMode : undefined,
      });
      setCourses(res.data || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load courses catalog.');
    } finally {
      setIsLoading(false);
    }
  }, [search, deliveryMode]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadCourses();
    }, 250);

    return () => clearTimeout(timer);
  }, [loadCourses]);

  const onlineCount = courses.filter((c) => c.deliveryMode === 'ONLINE').length;
  const physicalCount = courses.filter((c) => c.deliveryMode === 'PHYSICAL').length;

  return (
    <div className="min-h-screen bg-[#fafbff] font-sans text-slate-900 pb-20 selection:bg-[#5c65e8] selection:text-white overflow-x-clip">
      {/* Top Header & Brand Bar */}
      <header className="sticky top-0 z-50 border-b border-indigo-100/60 bg-[#f8f6fc]/90 backdrop-blur-md transition-all">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white p-1 border border-indigo-100 shadow-sm shadow-indigo-500/10 group-hover:scale-105 transition-transform overflow-hidden shrink-0">
              <img src="/images/logo.png" alt="EnglishGate Logo" className="h-full w-full object-contain" />
            </div>
            <div className="leading-tight max-w-[190px] xs:max-w-[240px] sm:max-w-none">
              <span className="text-lg sm:text-xl font-black tracking-tight text-slate-900 block leading-tight truncate sm:whitespace-normal">
                {instituteConfig.brand.name}
              </span>
              <span className="block text-[10px] font-bold tracking-wider uppercase text-[#5c65e8]">
                Institute Sri Lanka
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3 text-xs">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-slate-600 hover:text-[#5c65e8] font-semibold transition-colors px-3 py-1.5 rounded-full hover:bg-indigo-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Home</span>
            </Link>
            <div className="h-4 w-px bg-slate-200 hidden sm:block" />
            <Link href="/login" className="hidden sm:inline-block">
              <Button variant="ghost" size="sm" className="text-xs font-bold text-slate-700 hover:text-[#5c65e8] rounded-full px-4 h-9">
                Login
              </Button>
            </Link>
            <Link href="/register">
              <Button size="sm" className="bg-[#5c65e8] hover:bg-[#4c55dc] text-white text-xs font-bold rounded-full px-5 h-9 shadow-md shadow-indigo-500/20">
                Register
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Top Header Banner (Pastel Periwinkle Aesthetic) */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#f8f6fc] via-[#f2f4fc] to-[#eaf0f9] pt-12 pb-20 sm:pt-16 sm:pb-24 border-b border-indigo-100/60">
        {/* Floating 3D Pastel Shapes */}
        <div className="absolute top-[30%] right-[10%] hidden md:block w-14 h-14 bg-gradient-to-br from-emerald-200 to-teal-300 rounded-2xl rotate-45 shadow-lg shadow-teal-500/15 opacity-70 pointer-events-none" />
        <div className="absolute bottom-6 left-[8%] hidden md:block w-12 h-12 bg-gradient-to-tr from-rose-200 to-orange-200 rounded-2xl -rotate-12 shadow-lg shadow-rose-400/20 opacity-60 pointer-events-none" />
        <div className="absolute -top-10 left-1/3 w-[500px] h-[300px] bg-indigo-500/10 blur-[130px] rounded-full pointer-events-none" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-4 z-10 text-center sm:text-left">
          <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-indigo-50 border border-indigo-200/80 text-[#5c65e8] text-xs font-bold shadow-xs">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Official Academic Curriculum • Sri Lanka</span>
          </div>

          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight text-slate-900 break-words">
            Explore All Institute Courses
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-2xl leading-relaxed">
            Official English language qualifications, interactive Zoom live virtual batches, and on-premise physical classroom courses across Colombo, Kandy, and regional centers.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 -mt-8 relative z-20">
        {/* Search & Filter Bar */}
        <div className="rounded-3xl border border-indigo-100/80 bg-white/95 backdrop-blur-md p-6 shadow-xl shadow-indigo-500/5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="relative md:col-span-2">
              <Search className="absolute left-4 top-3.5 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search courses by title, course code (e.g. CRS-260001), or description..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-11 h-11 text-xs bg-[#f9faff] border-indigo-200/80 rounded-full focus:bg-white focus:border-[#5c65e8] focus:ring-1 focus:ring-[#5c65e8]"
              />
            </div>

            <div className="flex gap-2">
              <select
                value={deliveryMode}
                onChange={(e) => setDeliveryMode(e.target.value)}
                className="h-11 w-full rounded-full border border-indigo-200/80 bg-[#f9faff] px-4 text-xs font-semibold text-slate-700 focus:bg-white focus:outline-none focus:border-[#5c65e8]"
              >
                <option value="ALL">All Delivery Modes</option>
                <option value="ONLINE">Online Virtual (Zoom)</option>
                <option value="PHYSICAL">Physical Classroom</option>
              </select>

              <Button
                variant="outline"
                onClick={loadCourses}
                className="h-11 w-11 p-0 rounded-full text-slate-600 border-indigo-200/80 hover:bg-indigo-50/50 hover:text-[#5c65e8] shrink-0 flex items-center justify-center"
                title="Refresh course data from database"
              >
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin text-[#5c65e8]' : ''}`} />
              </Button>
            </div>
          </div>

          {/* Mode Pill Badges & Live Stats */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-indigo-50 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setDeliveryMode('ALL')}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                  deliveryMode === 'ALL'
                    ? 'bg-[#5c65e8] text-white shadow-md shadow-indigo-500/20'
                    : 'bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-[#5c65e8]'
                }`}
              >
                All Courses ({courses.length})
              </button>
              <button
                type="button"
                onClick={() => setDeliveryMode('ONLINE')}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${
                  deliveryMode === 'ONLINE'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                    : 'bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'
                }`}
              >
                <Video className="h-3.5 w-3.5" />
                <span>Online Virtual ({onlineCount})</span>
              </button>
              <button
                type="button"
                onClick={() => setDeliveryMode('PHYSICAL')}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${
                  deliveryMode === 'PHYSICAL'
                    ? 'bg-[#5c65e8] text-white shadow-md shadow-indigo-500/20'
                    : 'bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-[#5c65e8]'
                }`}
              >
                <Building className="h-3.5 w-3.5" />
                <span>Physical Classroom ({physicalCount})</span>
              </button>
            </div>

            <span className="text-[11px] text-slate-400 font-medium">
              Showing <strong className="text-slate-700">{courses.length}</strong> active course{courses.length === 1 ? '' : 's'} registered in database
            </span>
          </div>
        </div>

        {/* Catalog Grid */}
        <div className="mt-8 space-y-6">
          {isLoading ? (
            <div className="py-24 text-center space-y-3">
              <div className="inline-block h-8 w-8 animate-spin rounded-full border-3 border-[#5c65e8] border-t-transparent"></div>
              <p className="text-xs font-medium text-slate-500">Querying active courses from institute database...</p>
            </div>
          ) : error ? (
            <div className="rounded-3xl border border-red-200 bg-red-50/70 p-8 text-center text-xs text-red-800">
              {error}
            </div>
          ) : courses.length === 0 ? (
            <div className="rounded-3xl border border-indigo-100 bg-white p-16 text-center space-y-3 shadow-xs">
              <BookOpen className="h-10 w-10 mx-auto text-indigo-300" />
              <h3 className="text-base font-bold text-slate-900">No Courses Match Your Query</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                No active courses matched your search or delivery mode filter. Try resetting filters to view all catalog entries.
              </p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setSearch('');
                  setDeliveryMode('ALL');
                }}
                className="text-xs rounded-full border-indigo-200 text-slate-700 hover:bg-indigo-50"
              >
                Reset Filters
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {courses.map((c, idx) => (
                <Card
                  key={c.id || (c as any)._id || `course-card-${idx}`}
                  className="flex flex-col justify-between border-indigo-100/80 bg-white hover:border-indigo-300 hover:shadow-xl hover:shadow-indigo-500/10 transition-all duration-300 overflow-hidden group rounded-3xl"
                >
                  {/* Card Thumbnail / Header Banner */}
                  <div>
                    {c.thumbnailUrl ? (
                      <div className="aspect-[16/9] w-full bg-slate-100 overflow-hidden border-b border-indigo-50 relative">
                        <img
                          src={c.thumbnailUrl}
                          alt={c.title}
                          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute top-3 right-3">
                          <span
                            className={`text-[10px] font-bold shadow-xs px-3 py-1 rounded-full flex items-center gap-1 ${
                              c.deliveryMode === 'ONLINE'
                                ? 'bg-emerald-600 text-white'
                                : 'bg-[#5c65e8] text-white'
                            }`}
                          >
                            {c.deliveryMode === 'ONLINE' ? (
                              <>
                                <Video className="h-3 w-3" />
                                <span>Online Virtual</span>
                              </>
                            ) : (
                              <>
                                <Building className="h-3 w-3" />
                                <span>Physical Classroom</span>
                              </>
                            )}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="aspect-[16/9] w-full bg-gradient-to-br from-[#5f68eb] via-[#717af4] to-[#7f88f8] p-6 flex flex-col justify-between text-white relative overflow-hidden border-b border-indigo-100">
                        <div className="flex items-center justify-between relative z-10">
                          <span className="font-mono text-xs font-bold bg-white/20 px-3 py-0.5 rounded-full backdrop-blur-xs">
                            {c.code}
                          </span>
                          <span
                            className={`text-[10px] font-bold shadow-xs px-3 py-1 rounded-full flex items-center gap-1 ${
                              c.deliveryMode === 'ONLINE'
                                ? 'bg-emerald-500/90 text-white'
                                : 'bg-white/25 text-white'
                            }`}
                          >
                            {c.deliveryMode === 'ONLINE' ? (
                              <>
                                <Video className="h-3 w-3" />
                                <span>Online Virtual</span>
                              </>
                            ) : (
                              <>
                                <Building className="h-3 w-3" />
                                <span>Physical Classroom</span>
                              </>
                            )}
                          </span>
                        </div>
                        <div className="relative z-10 flex items-center gap-3">
                          <div className="h-10 w-10 rounded-2xl bg-white/20 flex items-center justify-center text-white border border-white/30 shrink-0">
                            <GraduationCap className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="font-extrabold text-sm text-white line-clamp-1 leading-snug">{c.title}</p>
                            <p className="text-[10px] text-indigo-100">EnglishGate Institute</p>
                          </div>
                        </div>
                      </div>
                    )}

                    <CardHeader className="space-y-2.5 pb-3">
                      {c.thumbnailUrl && (
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[11px] font-bold text-[#5c65e8] bg-indigo-50 px-3 py-0.5 rounded-full border border-indigo-200/60">
                            {c.code}
                          </span>
                        </div>
                      )}

                      <CardTitle className="text-base font-bold text-slate-900 group-hover:text-[#5c65e8] transition-colors leading-snug">
                        {c.title}
                      </CardTitle>

                      <CardDescription className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                        {c.description}
                      </CardDescription>

                      {/* Class Schedule & Timing */}
                      {(c.classDate || c.classTime) && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-indigo-50 text-[11px]">
                          {c.classDate && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-50 text-[#5c65e8] font-semibold border border-indigo-200/60">
                              <Calendar className="h-3 w-3 text-[#5c65e8] shrink-0" />
                              <span>{c.classDate}</span>
                            </span>
                          )}
                          {c.classTime && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium border border-slate-200">
                              <Clock className="h-3 w-3 text-slate-500 shrink-0" />
                              <span>{c.classTime}</span>
                            </span>
                          )}
                        </div>
                      )}

                      {/* Instructor block if assigned */}
                      {c.assignedTeacher && (
                        <div className="flex items-center gap-2 pt-2 border-t border-indigo-50 text-xs text-slate-700">
                          <div className="h-6 w-6 rounded-full bg-indigo-50 border border-indigo-200 flex items-center justify-center font-bold text-[10px] text-[#5c65e8] shrink-0 overflow-hidden">
                            {c.assignedTeacher.profileImage ? (
                              <img src={c.assignedTeacher.profileImage} alt="" className="h-full w-full object-cover rounded-full" />
                            ) : (
                              <span>{(c.assignedTeacher.firstName?.[0] || '') + (c.assignedTeacher.lastName?.[0] || '')}</span>
                            )}
                          </div>
                          <span className="text-[11px] font-medium text-slate-600 truncate">
                            Instructor: <strong className="text-slate-800">{c.assignedTeacher.firstName} {c.assignedTeacher.lastName}</strong>
                          </span>
                        </div>
                      )}

                      {/* What is Included Preview Tags */}
                      {c.whatIsIncluded && c.whatIsIncluded.length > 0 && (
                        <div className="pt-2 border-t border-indigo-50 space-y-1">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                            What is Included:
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {c.whatIsIncluded.slice(0, 3).map((item, iIdx) => (
                              <span
                                key={iIdx}
                                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/70 text-[10px] font-medium truncate max-w-full"
                              >
                                <CheckCircle2 className="h-3 w-3 text-emerald-600 shrink-0" />
                                <span className="truncate">{item}</span>
                              </span>
                            ))}
                            {c.whatIsIncluded.length > 3 && (
                              <span className="text-[10px] text-slate-400 font-semibold px-1 py-0.5">
                                +{c.whatIsIncluded.length - 3} more
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </CardHeader>
                  </div>

                  {/* Card Content & Action Footer */}
                  <CardContent className="space-y-3 pt-0 border-t border-indigo-50 bg-[#fafbff] p-5">
                    <div className="flex items-center justify-between text-xs">
                      <div>
                        <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider block">Monthly Tuition</span>
                        <span className="text-lg font-black text-slate-900 font-mono leading-none">
                          {c.feeLKR ? formatLKR(c.feeLKR) : 'Free / Included'}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-medium">Monthly Cycle</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <Link href={`/courses/${c.id}`} className="block">
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full text-xs font-bold border-indigo-200/80 hover:bg-white text-slate-700 h-9 rounded-full"
                        >
                          View Details
                        </Button>
                      </Link>
                      <Link href="/register" className="block">
                        <Button
                          size="sm"
                          className="w-full bg-gradient-to-r from-[#5f68eb] to-[#7c84f6] text-white text-xs font-bold gap-1 h-9 rounded-full shadow-md shadow-indigo-500/20 hover:shadow-indigo-500/35 hover:scale-[1.02] active:scale-95 transition-all"
                        >
                          <span>Enroll</span>
                          <ArrowRight className="h-3 w-3" />
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
