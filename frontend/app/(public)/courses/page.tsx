'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  GraduationCap,
  Search,
  BookOpen,
  Clock,
  Video,
  ArrowRight,
  ChevronRight,
  AlertCircle,
  Sparkles,
  ArrowLeft,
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
  const [category, setCategory] = useState('ALL');
  const [level, setLevel] = useState('ALL');
  const [deliveryMode, setDeliveryMode] = useState('ALL');

  useEffect(() => {
    async function loadCourses() {
      setIsLoading(true);
      setError(null);
      try {
        const res = await publicApi.getCourses({
          limit: 30,
          search: search || undefined,
          category: category !== 'ALL' ? category : undefined,
          level: level !== 'ALL' ? level : undefined,
          deliveryMode: deliveryMode !== 'ALL' ? deliveryMode : undefined,
        });
        setCourses(res.data || []);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to load courses catalog.');
      } finally {
        setIsLoading(false);
      }
    }

    const timer = setTimeout(() => {
      loadCourses();
    }, 250);

    return () => clearTimeout(timer);
  }, [search, category, level, deliveryMode]);

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 pb-20">
      {/* Top Header */}
      <div className="bg-gradient-to-b from-slate-950 via-blue-950 to-slate-900 py-16 text-white border-b border-blue-900/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex items-center gap-2 text-xs text-blue-300">
            <Link href="/" className="hover:underline flex items-center gap-1">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Home</span>
            </Link>
            <span>/</span>
            <span>Course Catalog</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight">
            Explore All Institute Courses
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
            Discover official English language qualifications, IELTS exam coaching batches, and professional communication programs in Sri Lanka.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 -mt-6">
        {/* Search & Filter Bar */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-md space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="relative md:col-span-2">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search by title, course code, or keywords..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-11 text-xs bg-slate-50 border-slate-200"
              />
            </div>

            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="h-11 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 focus:outline-none"
            >
              <option value="ALL">All Levels</option>
              <option value="BEGINNER">Beginner</option>
              <option value="INTERMEDIATE">Intermediate</option>
              <option value="ADVANCED">Advanced</option>
            </select>

            <select
              value={deliveryMode}
              onChange={(e) => setDeliveryMode(e.target.value)}
              className="h-11 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 focus:outline-none"
            >
              <option value="ALL">All Delivery Modes</option>
              <option value="HYBRID">Hybrid (Physical + Zoom)</option>
              <option value="PHYSICAL">Physical Classroom</option>
              <option value="ONLINE">Online Virtual</option>
            </select>
          </div>
        </div>

        {/* Catalog Grid */}
        <div className="mt-8 space-y-6">
          {isLoading ? (
            <div className="py-24 text-center space-y-3">
              <div className="inline-block h-8 w-8 animate-spin rounded-full border-3 border-blue-900 border-t-transparent"></div>
              <p className="text-xs font-medium text-slate-500">Filtering course directory...</p>
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-xs text-red-800">
              {error}
            </div>
          ) : courses.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-16 text-center space-y-3 shadow-xs">
              <BookOpen className="h-10 w-10 mx-auto text-slate-300" />
              <h3 className="text-base font-bold text-slate-900">No Courses Match Filters</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Try resetting your search query or level filters to view all available active courses.
              </p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setSearch('');
                  setLevel('ALL');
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
                  key={c.id || (c as any)._id || `cat-${idx}`}
                  className="flex flex-col justify-between border-slate-200 bg-white hover:border-blue-300 hover:shadow-lg transition-all"
                >
                  <CardHeader className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] font-bold text-blue-900 bg-blue-50 px-2.5 py-0.5 rounded border border-blue-200/60">
                        {c.code}
                      </span>
                      <Badge variant="success" className="text-[10px]">
                        {c.level || 'ALL LEVELS'}
                      </Badge>
                    </div>

                    <CardTitle className="text-lg font-bold text-slate-900">
                      {c.title}
                    </CardTitle>

                    <CardDescription className="text-xs text-slate-500 line-clamp-3 leading-relaxed">
                      {c.description}
                    </CardDescription>

                    <div className="flex items-center gap-3 pt-2 text-xs text-slate-600 font-medium">
                      <span className="flex items-center gap-1">
                        <Video className="h-3.5 w-3.5 text-blue-700" />
                        {c.deliveryMode || 'HYBRID'}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        {c.duration || `${c.durationWeeks || 12} Weeks`}
                      </span>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-3 pt-0 border-t border-slate-100 bg-slate-50/50 p-5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-medium">Monthly Tuition:</span>
                      <span className="text-lg font-black text-blue-950">
                        {formatLKR(c.feeLKR || 0)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <Link href={`/courses/${c.id}`} className="block">
                        <Button variant="outline" size="sm" className="w-full text-xs font-bold border-slate-300 hover:bg-white">
                          View Details
                        </Button>
                      </Link>
                      <Link href="/register" className="block">
                        <Button size="sm" className="w-full bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold gap-1">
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

