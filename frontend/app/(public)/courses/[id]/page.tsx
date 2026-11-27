'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {
  GraduationCap,
  Video,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Building,
  BookOpen,
  Lock,
  User,
  LogIn,
  Sparkles,
  Calendar,
  Clock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatLKR } from '@/lib/currency';
import { publicApi } from '@/services/public';
import { Course } from '@/types';
import { instituteConfig } from '@/config/institute.config';

export default function PublicCourseDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [course, setCourse] = useState<Course | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadCourse() {
      if (!id) return;
      setIsLoading(true);
      setError(null);
      try {
        const res = await publicApi.getCourseById(id);
        setCourse(res.data || null);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Course not found or is currently not active.');
      } finally {
        setIsLoading(false);
      }
    }

    loadCourse();
  }, [id]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#fafbff] flex flex-col items-center justify-center p-6 space-y-3 font-sans">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-3 border-[#2563eb] border-t-transparent"></div>
        <p className="text-xs font-semibold text-slate-500">Loading course syllabus details...</p>
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="min-h-screen bg-[#fafbff] flex flex-col items-center justify-center p-6 space-y-4 font-sans text-center">
        <div className="rounded-3xl border border-indigo-100 bg-white p-10 max-w-md shadow-xl shadow-blue-500/5 space-y-4">
          <BookOpen className="h-10 w-10 text-indigo-300 mx-auto" />
          <h2 className="text-base font-bold text-slate-900">Course Not Available</h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            {error || 'This course is currently not active or does not exist in our public directory.'}
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <Link href="/courses">
              <Button size="sm" variant="outline" className="text-xs rounded-full border-indigo-200">
                Back to Catalog
              </Button>
            </Link>
            <Link href="/">
              <Button size="sm" className="bg-[#2563eb] hover:bg-[#4c55dc] text-white text-xs rounded-full">
                Institute Home
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fafbff] font-sans text-slate-900 pb-20 selection:bg-[#2563eb] selection:text-white overflow-x-clip">
      {/* Top Header & Brand Bar */}
      <header className="sticky top-0 z-50 border-b border-indigo-100/60 bg-[#f8f6fc]/90 backdrop-blur-md transition-all">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white p-1 border border-indigo-100 shadow-sm shadow-blue-500/10 group-hover:scale-105 transition-transform overflow-hidden shrink-0">
              <img src="/images/logo.png" alt="EnglishGate Logo" className="h-full w-full object-contain" />
            </div>
            <div className="leading-tight max-w-[190px] xs:max-w-[240px] sm:max-w-none">
              <span className="text-lg sm:text-xl font-black tracking-tight text-slate-900 block leading-tight truncate sm:whitespace-normal">
                {instituteConfig.brand.name}
              </span>
              <span className="block text-[10px] font-bold tracking-wider uppercase text-[#2563eb]">
                Institute Sri Lanka
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3 text-xs">
            <Link
              href="/courses"
              className="inline-flex items-center gap-1.5 text-slate-600 hover:text-[#2563eb] font-semibold transition-colors px-3.5 py-1.5 rounded-full hover:bg-blue-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Catalog</span>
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

      {/* Top Breadcrumb & Course Header (Pastel Periwinkle Aesthetic) */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#f8f6fc] via-[#f2f4fc] to-[#eaf0f9] pt-10 pb-20 sm:pt-14 sm:pb-24 border-b border-indigo-100/60">
        <div className="absolute top-[20%] right-[12%] hidden md:block w-14 h-14 bg-gradient-to-br from-emerald-200 to-teal-300 rounded-2xl rotate-45 shadow-lg shadow-teal-500/15 opacity-70 pointer-events-none" />
        <div className="absolute bottom-6 left-[10%] hidden md:block w-12 h-12 bg-gradient-to-tr from-rose-200 to-orange-200 rounded-2xl -rotate-12 shadow-lg shadow-rose-400/20 opacity-60 pointer-events-none" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-4 z-10">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            <Link href="/" className="hover:text-[#2563eb] transition-colors flex items-center gap-1">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Home</span>
            </Link>
            <span>/</span>
            <Link href="/courses" className="hover:text-[#2563eb] transition-colors">
              <span>Courses</span>
            </Link>
            <span>/</span>
            <span className="font-mono text-[#2563eb] font-bold">{course.code}</span>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold text-[#2563eb] bg-indigo-50 px-3 py-1 rounded-full border border-indigo-200/60">
                {course.code}
              </span>
              <span
                className={`text-xs uppercase font-bold px-3 py-1 rounded-full ${course.deliveryMode === 'ONLINE'
                    ? 'border border-emerald-200 text-emerald-700 bg-emerald-50'
                    : 'border border-indigo-200 text-[#2563eb] bg-indigo-50'
                  }`}
              >
                {course.deliveryMode === 'ONLINE' ? 'Online Virtual' : 'Physical Classroom'}
              </span>
              <span className="text-xs font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
                {course.status}
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight text-slate-900 leading-tight break-words">
              {course.title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 max-w-3xl leading-relaxed">
              Official EnglishGate Institute Curriculum
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 -mt-10 relative z-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Main Content Area */}
          <div className="lg:col-span-8 space-y-8">
            {/* Overview Card */}
            <Card className="border-indigo-100/80 bg-white shadow-xl shadow-blue-500/5 rounded-3xl overflow-hidden">
              {course.thumbnailUrl && (
                <div className="relative w-full aspect-video sm:aspect-[21/9] bg-slate-100 border-b border-indigo-50">
                  <Image
                    src={course.thumbnailUrl}
                    alt={course.title}
                    fill
                    className="object-cover"
                    sizes="(max-width: 1024px) 100vw, 800px"
                    priority
                  />
                </div>
              )}
              <CardHeader className="space-y-2 p-6 sm:p-8 pb-4">
                <CardTitle className="text-xl font-bold text-slate-900">Course Overview</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6 text-xs sm:text-sm text-slate-700 leading-relaxed p-6 sm:p-8 pt-0">
                <p className="whitespace-pre-line text-slate-600 leading-relaxed">
                  {course.description}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-indigo-50 text-xs">
                  <div className="p-4 rounded-2xl bg-[#f9faff] border border-indigo-100/60 space-y-1">
                    <span className="text-slate-400 block font-medium">Delivery Mode</span>
                    <span className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                      {course.deliveryMode === 'ONLINE' ? (
                        <Video className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <Building className="h-4 w-4 text-[#2563eb]" />
                      )}
                      {course.deliveryMode === 'ONLINE' ? 'Online Virtual' : 'Physical Classroom'}
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#f9faff] border border-indigo-100/60 space-y-1">
                    <span className="text-slate-400 block font-medium">Assigned Teacher</span>
                    <span className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                      <User className="h-4 w-4 text-[#2563eb]" />
                      {course.assignedTeacher ? (
                        <span>
                          {course.assignedTeacher.firstName} {course.assignedTeacher.lastName}
                        </span>
                      ) : (
                        <span className="text-slate-400 font-normal">To be assigned</span>
                      )}
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#f9faff] border border-indigo-100/60 space-y-1">
                    <span className="text-slate-400 block font-medium">Class Days (Schedule)</span>
                    <span className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-[#2563eb]" />
                      <span>{course.classDate || 'Schedule announced upon batch start'}</span>
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#f9faff] border border-indigo-100/60 space-y-1">
                    <span className="text-slate-400 block font-medium">Class Time (Session)</span>
                    <span className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-[#2563eb]" />
                      <span>{course.classTime || 'Standard Institute Hours'}</span>
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* What is Included in this Program */}
            <Card className="border-indigo-100/80 bg-white shadow-xl shadow-blue-500/5 rounded-3xl p-6 sm:p-8">
              <CardHeader className="space-y-1 p-0 pb-4">
                <CardTitle className="text-lg font-bold text-slate-900">What is Included</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs sm:text-sm text-slate-600 p-0">
                {course.whatIsIncluded && course.whatIsIncluded.length > 0 ? (
                  course.whatIsIncluded.map((item, idx) => (
                    <div key={idx} className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-[#2563eb] shrink-0 mt-0.5" />
                      <span className="font-medium text-slate-700">{item}</span>
                    </div>
                  ))
                ) : (
                  <>
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-[#2563eb] shrink-0 mt-0.5" />
                      <span>Interactive Live Zoom Virtual Lectures with direct teacher audio and video.</span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-[#2563eb] shrink-0 mt-0.5" />
                      <span>Physical in-person workshops at Colombo, Kandy, or Gampaha branches.</span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-[#2563eb] shrink-0 mt-0.5" />
                      <span>Digital PDF lesson handouts and grammar revision study kits.</span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-[#2563eb] shrink-0 mt-0.5" />
                      <span>Access to published lecture cloud recordings for convenient revision.</span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-[#2563eb] shrink-0 mt-0.5" />
                      <span>Official Certificate of Completion awarded upon meeting course requirements.</span>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Privacy & Security Note */}
            <div className="rounded-2xl border border-indigo-100 bg-white p-4 flex items-center gap-3 text-xs text-slate-500 shadow-xs">
              <Lock className="h-4 w-4 text-[#2563eb] shrink-0" />
              <span>
                To access private lesson PDFs, Zoom live links, and batch rosters, students must log in with their verified Student ID.
              </span>
            </div>
          </div>

          {/* Right Sidebar: Tuition & Enrollment Card */}
          <div className="lg:col-span-4 space-y-6">
            <Card className="border-indigo-100/80 bg-white shadow-xl shadow-blue-500/10 rounded-3xl sticky top-24 overflow-hidden">
              <CardHeader className="space-y-2 border-b border-indigo-50 bg-[#f9faff] p-6">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Institute Tuition
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-black text-slate-900 font-mono">
                    {formatLKR(course.feeLKR || 0)}
                  </span>
                  <span className="text-xs text-slate-400 font-medium">/ month</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Monthly billing cycle starts on the 1st of each month. Free access in 1st week of each month.
                </p>
              </CardHeader>

              <CardContent className="space-y-5 p-6">
                <div className="space-y-3">
                  <Link href="/register" className="block">
                    <Button size="lg" className="w-full bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white text-xs font-bold gap-2 h-11 rounded-full shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 hover:scale-[1.01] active:scale-95 transition-all">
                      <span>Enroll in this Course</span>
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>

                  <Link href="/login" className="block">
                    <Button variant="outline" size="lg" className="w-full text-xs font-bold border-indigo-200/80 hover:bg-indigo-50/50 text-slate-700 h-11 rounded-full">
                      Already Enrolled? Sign In
                    </Button>
                  </Link>
                </div>

                <div className="pt-4 border-t border-indigo-50 space-y-2 text-xs text-slate-600">
                  <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px]">Campus Delivery:</h4>
                  <p className="text-slate-500 text-xs">
                    Classes conducted at Colombo Main Campus, Kandy Hub, Gampaha Regional Branch, and streamed live nationwide via Zoom.
                  </p>
                </div>

                <div className="pt-3 border-t border-indigo-50 text-xs text-slate-500">
                  <p className="font-semibold text-slate-800">Need Guidance?</p>
                  <p className="mt-0.5">Call our admissions line: {instituteConfig.contact.generalPhone}</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
