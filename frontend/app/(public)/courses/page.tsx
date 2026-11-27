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
  ShieldCheck,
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
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 pb-20 selection:bg-[#0c2340] selection:text-white">
      {/* Top Header Banner */}
      <div className="bg-gradient-to-b from-slate-950 via-[#0c2340] to-slate-900 py-16 text-white border-b border-blue-900/60 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(59,130,246,0.1),transparent_70%)] pointer-events-none" />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-4 relative z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-blue-300">
              <Link href="/" className="hover:underline flex items-center gap-1 transition-colors">
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Home</span>
              </Link>
              <span>/</span>
              <span className="text-white font-medium">Academic Courses Directory</span>
            </div>

            <div className="hidden sm:flex items-center gap-3 text-xs">
              <Link href="/login" className="text-slate-300 hover:text-white font-medium transition-colors">
                Student Sign In
              </Link>
              <Link href="/register">
                <Button size="sm" className="bg-white text-[#0c2340] hover:bg-slate-100 font-bold text-xs h-8">
                  Register
                </Button>
              </Link>
            </div>
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-900/60 border border-blue-700/60 text-blue-200 text-xs font-semibold">
              <Sparkles className="h-3.5 w-3.5 text-blue-400" />
              <span>Official Academic Curriculum • Sri Lanka</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
              Explore All Institute Courses
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Official English language qualifications, interactive Zoom live virtual batches, and on-premise physical classroom courses across Colombo, Kandy, and regional centers.
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 -mt-7">
        {/* Search & Filter Bar */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-lg space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="relative md:col-span-2">
              <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search courses by title, course code (e.g. CRS-260001), or description..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 h-11 text-xs bg-slate-50/70 border-slate-200 focus:bg-white"
              />
            </div>

            <div className="flex gap-2">
              <select
                value={deliveryMode}
                onChange={(e) => setDeliveryMode(e.target.value)}
                className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 text-xs font-semibold text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0c2340]/20"
              >
                <option value="ALL">All Delivery Modes</option>
                <option value="ONLINE">Online Virtual (Zoom)</option>
                <option value="PHYSICAL">Physical Classroom</option>
              </select>

              <Button
                variant="outline"
                onClick={loadCourses}
                className="h-11 px-3 text-xs font-semibold text-slate-700 border-slate-200 hover:bg-slate-50 shrink-0"
                title="Refresh course data from database"
              >
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </div>

          {/* Mode Pill Badges & Live Stats */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setDeliveryMode('ALL')}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                  deliveryMode === 'ALL'
                    ? 'bg-[#0c2340] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All Courses ({courses.length})
              </button>
              <button
                type="button"
                onClick={() => setDeliveryMode('ONLINE')}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-all flex items-center gap-1 ${
                  deliveryMode === 'ONLINE'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Video className="h-3 w-3" />
                Online Virtual ({onlineCount})
              </button>
              <button
                type="button"
                onClick={() => setDeliveryMode('PHYSICAL')}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-all flex items-center gap-1 ${
                  deliveryMode === 'PHYSICAL'
                    ? 'bg-blue-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Building className="h-3 w-3" />
                Physical Classroom ({physicalCount})
              </button>
            </div>

            <span className="text-[11px] text-slate-500 font-medium">
              Showing <strong>{courses.length}</strong> active course{courses.length === 1 ? '' : 's'} registered in database
            </span>
          </div>
        </div>

        {/* Catalog Grid */}
        <div className="mt-8 space-y-6">
          {isLoading ? (
            <div className="py-24 text-center space-y-3">
              <div className="inline-block h-8 w-8 animate-spin rounded-full border-3 border-[#0c2340] border-t-transparent"></div>
              <p className="text-xs font-medium text-slate-500">Querying active courses from institute database...</p>
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-xs text-red-800">
              {error}
            </div>
          ) : courses.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-16 text-center space-y-3 shadow-xs">
              <BookOpen className="h-10 w-10 mx-auto text-slate-300" />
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
                className="text-xs"
              >
                Reset Filters
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {courses.map((c, idx) => (
                <Card
                  key={c.id || (c as any)._id || `course-card-${idx}`}
                  className="flex flex-col justify-between border-slate-200 bg-white hover:border-blue-400 hover:shadow-xl transition-all duration-200 overflow-hidden group"
                >
                  {/* Card Thumbnail / Header Banner */}
                  <div>
                    {c.thumbnailUrl ? (
                      <div className="aspect-[16/9] w-full bg-slate-100 overflow-hidden border-b border-slate-100 relative">
                        <img
                          src={c.thumbnailUrl}
                          alt={c.title}
                          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute top-3 right-3">
                          <Badge
                            variant={c.deliveryMode === 'ONLINE' ? 'secondary' : 'default'}
                            className="text-[10px] font-bold shadow-xs flex items-center gap-1"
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
                          </Badge>
                        </div>
                      </div>
                    ) : (
                      <div className="aspect-[16/9] w-full bg-gradient-to-br from-[#0c2340] via-[#163b66] to-[#0c2340] p-6 flex flex-col justify-between text-white relative overflow-hidden border-b border-blue-950">
                        <div className="flex items-center justify-between relative z-10">
                          <span className="font-mono text-xs font-bold bg-white/15 px-2.5 py-0.5 rounded backdrop-blur-xs">
                            {c.code}
                          </span>
                          <Badge
                            variant={c.deliveryMode === 'ONLINE' ? 'secondary' : 'default'}
                            className="text-[10px] font-bold shadow-xs flex items-center gap-1 bg-white/20 text-white border-white/30"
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
                          </Badge>
                        </div>
                        <div className="relative z-10 flex items-center gap-3">
                          <div className="h-10 w-10 rounded-xl bg-white/10 flex items-center justify-center text-white border border-white/20 shrink-0">
                            <GraduationCap className="h-6 w-6" />
                          </div>
                          <div>
                            <p className="font-extrabold text-sm text-white line-clamp-1 leading-snug">{c.title}</p>
                            <p className="text-[10px] text-blue-200">EnglishGate Institute</p>
                          </div>
                        </div>
                      </div>
                    )}

                    <CardHeader className="space-y-2.5 pb-3">
                      {c.thumbnailUrl && (
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[11px] font-bold text-blue-900 bg-blue-50 px-2.5 py-0.5 rounded border border-blue-200/60">
                            {c.code}
                          </span>
                        </div>
                      )}

                      <CardTitle className="text-base font-bold text-slate-900 group-hover:text-[#0c2340] transition-colors leading-snug">
                        {c.title}
                      </CardTitle>

                      <CardDescription className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {c.description}
                      </CardDescription>

                      {/* Class Schedule & Timing */}
                      {(c.classDate || c.classTime) && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 text-[11px]">
                          {c.classDate && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-blue-900 font-semibold border border-blue-200/60">
                              <Calendar className="h-3 w-3 text-blue-800 shrink-0" />
                              <span>{c.classDate}</span>
                            </span>
                          )}
                          {c.classTime && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium border border-slate-200">
                              <Clock className="h-3 w-3 text-slate-600 shrink-0" />
                              <span>{c.classTime}</span>
                            </span>
                          )}
                        </div>
                      )}

                      {/* Instructor block if assigned */}
                      {c.assignedTeacher && (
                        <div className="flex items-center gap-2 pt-2 border-t border-slate-100 text-xs text-slate-700">
                          <div className="h-6 w-6 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center font-bold text-[10px] text-blue-900 shrink-0">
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
                        <div className="pt-2 border-t border-slate-100 space-y-1">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                            What is Included:
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {c.whatIsIncluded.slice(0, 3).map((item, iIdx) => (
                              <span
                                key={iIdx}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200/70 text-[10px] font-medium truncate max-w-full"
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
                  <CardContent className="space-y-3 pt-0 border-t border-slate-100 bg-slate-50/70 p-4">
                    <div className="flex items-center justify-between text-xs">
                      <div>
                        <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider block">Monthly Tuition</span>
                        <span className="text-lg font-black text-[#0c2340] font-mono leading-none">
                          {c.feeLKR ? formatLKR(c.feeLKR) : 'Free / Included'}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-500 font-medium">Billing starts 1st of month</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <Link href={`/courses/${c.id}`} className="block">
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full text-xs font-bold border-slate-300 hover:bg-white text-slate-700 h-9"
                        >
                          View Details
                        </Button>
                      </Link>
                      <Link href="/register" className="block">
                        <Button
                          size="sm"
                          className="w-full bg-[#0c2340] hover:bg-blue-900 text-white text-xs font-bold gap-1 h-9 shadow-xs"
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
