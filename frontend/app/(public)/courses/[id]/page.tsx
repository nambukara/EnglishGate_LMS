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
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 space-y-3 font-sans">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-3 border-blue-900 border-t-transparent"></div>
        <p className="text-xs font-semibold text-slate-500">Loading course syllabus details...</p>
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 space-y-4 font-sans text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-10 max-w-md shadow-xs space-y-4">
          <BookOpen className="h-10 w-10 text-slate-300 mx-auto" />
          <h2 className="text-base font-bold text-slate-900">Course Not Available</h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            {error || 'This course is currently not active or does not exist in our public directory.'}
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <Link href="/courses">
              <Button size="sm" variant="outline" className="text-xs">
                Back to Catalog
              </Button>
            </Link>
            <Link href="/">
              <Button size="sm" className="bg-blue-900 text-white text-xs">
                Institute Home
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 pb-20">
      {/* Top Breadcrumb Header */}
      <div className="bg-gradient-to-b from-slate-950 via-blue-950 to-slate-900 py-16 text-white border-b border-blue-900/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex items-center gap-2 text-xs text-blue-300">
            <Link href="/" className="hover:underline flex items-center gap-1">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Home</span>
            </Link>
            <span>/</span>
            <Link href="/courses" className="hover:underline">
              <span>Courses</span>
            </Link>
            <span>/</span>
            <span className="font-mono text-blue-200">{course.code}</span>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold text-blue-950 bg-blue-100 px-2.5 py-0.5 rounded">
                {course.code}
              </span>
              <Badge
                variant="outline"
                className={`text-xs uppercase font-semibold ${
                  course.deliveryMode === 'ONLINE'
                    ? 'border-emerald-400 text-emerald-300 bg-emerald-950/40'
                    : 'border-blue-400 text-blue-200 bg-blue-950/40'
                }`}
              >
                {course.deliveryMode === 'ONLINE' ? 'Online Virtual' : 'Physical Classroom'}
              </Badge>
              <Badge variant={course.status === 'ACTIVE' ? 'success' : 'secondary'} className="text-xs">
                {course.status}
              </Badge>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
              {course.title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
              Official EnglishGate Institute Curriculum
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 -mt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Main Content Area */}
          <div className="lg:col-span-8 space-y-8">
            {/* Overview Card */}
            <Card className="border-slate-200 bg-white shadow-xs overflow-hidden">
              {course.thumbnailUrl && (
                <div className="relative w-full aspect-video sm:aspect-[21/9] bg-slate-900 border-b border-slate-100">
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
              <CardHeader className="space-y-2">
                <CardTitle className="text-xl font-bold">Course Overview</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6 text-xs sm:text-sm text-slate-700 leading-relaxed">
                <p className="whitespace-pre-line text-slate-600">
                  {course.description}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 text-xs">
                  <div className="p-4 rounded-xl bg-slate-50 space-y-1">
                    <span className="text-slate-400 block font-medium">Delivery Mode</span>
                    <span className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                      {course.deliveryMode === 'ONLINE' ? (
                        <Video className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <Building className="h-4 w-4 text-blue-900" />
                      )}
                      {course.deliveryMode === 'ONLINE' ? 'Online Virtual' : 'Physical Classroom'}
                    </span>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 space-y-1">
                    <span className="text-slate-400 block font-medium">Assigned Teacher</span>
                    <span className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                      <User className="h-4 w-4 text-blue-900" />
                      {course.assignedTeacher ? (
                        <span>
                          {course.assignedTeacher.firstName} {course.assignedTeacher.lastName}
                        </span>
                      ) : (
                        <span className="text-slate-500 font-normal">To be assigned</span>
                      )}
                    </span>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 space-y-1">
                    <span className="text-slate-400 block font-medium">Class Days (Schedule)</span>
                    <span className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-blue-900" />
                      <span>{course.classDate || 'Schedule announced upon batch start'}</span>
                    </span>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 space-y-1">
                    <span className="text-slate-400 block font-medium">Class Time (Session)</span>
                    <span className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-blue-900" />
                      <span>{course.classTime || 'Standard Institute Hours'}</span>
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* What is Included in this Program */}
            <Card className="border-slate-200 bg-white shadow-xs">
              <CardHeader className="space-y-1">
                <CardTitle className="text-lg font-bold">What is Included</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs sm:text-sm text-slate-600">
                {course.whatIsIncluded && course.whatIsIncluded.length > 0 ? (
                  course.whatIsIncluded.map((item, idx) => (
                    <div key={idx} className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span className="font-medium text-slate-700">{item}</span>
                    </div>
                  ))
                ) : (
                  <>
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>Interactive Live Zoom Virtual Lectures with direct teacher audio and video.</span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>Physical in-person workshops at Colombo, Kandy, or Gampaha branches.</span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>Digital PDF lesson handouts and grammar revision study kits.</span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>Access to published lecture cloud recordings for convenient revision.</span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>Official Certificate of Completion awarded upon meeting course requirements.</span>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Privacy & Security Note */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex items-center gap-3 text-xs text-slate-500">
              <Lock className="h-4 w-4 text-slate-400 shrink-0" />
              <span>
                To access private lesson PDFs, Zoom live links, and batch rosters, students must log in with their verified Student ID.
              </span>
            </div>
          </div>

          {/* Right Sidebar: Tuition & Enrollment Card */}
          <div className="lg:col-span-4 space-y-6">
            <Card className="border-slate-200 bg-white shadow-lg sticky top-24">
              <CardHeader className="space-y-2 border-b border-slate-100 bg-slate-50/70">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  Institute Tuition
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-black text-blue-950">
                    {formatLKR(course.feeLKR || 0)}
                  </span>
                  <span className="text-xs text-slate-500 font-medium">/ month</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Monthly billing cycle starts on the 1st of each month. Free access in 1st week of each month.
                </p>
              </CardHeader>

              <CardContent className="space-y-5 p-6">
                <div className="space-y-3">
                  <Link href="/register" className="block">
                    <Button size="lg" className="w-full bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold gap-2 h-11">
                      <span>Enroll in this Course</span>
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>

                  <Link href="/login" className="block">
                    <Button variant="outline" size="lg" className="w-full text-xs font-bold border-slate-300 h-11">
                      Already Enrolled? Sign In
                    </Button>
                  </Link>
                </div>

                <div className="pt-4 border-t border-slate-100 space-y-2.5 text-xs text-slate-600">
                  <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px]">Campus Delivery:</h4>
                  <p className="text-slate-500 text-xs">
                    Classes conducted at Colombo Main Campus, Kandy Hub, Gampaha Regional Branch, and streamed live nationwide via Zoom.
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 text-xs text-slate-500">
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

