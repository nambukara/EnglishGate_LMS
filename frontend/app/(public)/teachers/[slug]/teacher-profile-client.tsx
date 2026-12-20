'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  GraduationCap,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Award,
  BookOpen,
  Phone,
  Globe,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Video,
  Building,
  Layers,
  Calendar,
  Clock,
  LogIn,
  Share2,
  Check,
  Linkedin,
  Facebook,
  Twitter,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatLKR } from '@/lib/currency';
import { publicApi } from '@/services/public';
import {
  TeacherPublicProfile,
  TeacherProfileDetailResponse,
  Course,
} from '@/types';
import { instituteConfig } from '@/config/institute.config';
import { sanitizeUrl } from '@/lib/utils';
import { LoadingScreen } from '@/components/common/loading-screen';

interface TeacherProfileClientProps {
  initialData?: TeacherProfileDetailResponse | null;
}

export function TeacherProfileClient({ initialData = null }: TeacherProfileClientProps) {
  const params = useParams();
  const slug = params?.slug as string;

  const [teacher, setTeacher] = useState<TeacherPublicProfile | null>(initialData?.teacher || null);
  const [courses, setCourses] = useState<Course[]>(initialData?.courses || []);
  const [relatedTeachers, setRelatedTeachers] = useState<TeacherPublicProfile[]>(
    initialData?.relatedTeachers || []
  );
  const [isLoading, setIsLoading] = useState(!initialData?.teacher);
  const [error, setError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!slug) return;
    if (initialData?.teacher && initialData.teacher.slug === slug) {
      setIsLoading(false);
      return;
    }

    let isMounted = true;
    setIsLoading(true);
    setError(null);

    async function loadTeacherProfile() {
      try {
        const res = await publicApi.getTeacherBySlug(slug);
        if (!isMounted) return;

        if (res.data) {
          setTeacher(res.data.teacher);
          setCourses(res.data.courses || []);
          setRelatedTeachers(res.data.relatedTeachers || []);

          if (res.data.teacher?.name) {
            document.title = `${res.data.teacher.name} – Faculty Profile | ${instituteConfig.brand.name}`;
          }
        } else {
          setError('Teacher profile information could not be retrieved.');
        }
      } catch (err: unknown) {
        if (!isMounted) return;
        setError(err instanceof Error ? err.message : 'Teacher profile not found or is currently private.');
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadTeacherProfile();

    return () => {
      isMounted = false;
    };
  }, [slug, initialData]);

  const handleShareProfile = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Clipboard API fallback ignored
    }
  };

  if (isLoading) {
    return <LoadingScreen fullScreen={true} message="Loading teacher profile..." />;
  }

  if (error || !teacher) {
    return (
      <div className="min-h-screen bg-[#fafbff] flex flex-col justify-between">
        <header className="border-b border-indigo-100/60 bg-[#f8f6fc]/90 backdrop-blur-md py-4 px-6 flex items-center justify-between">
          <Link href="/" className="font-black text-slate-900">
            {instituteConfig.brand.name}
          </Link>
          <Link href="/teachers">
            <Button variant="outline" size="sm" className="rounded-full text-xs font-bold border-indigo-200">
              All Teachers
            </Button>
          </Link>
        </header>

        <div className="max-w-md mx-auto text-center p-8 space-y-4">
          <div className="h-14 w-14 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center mx-auto">
            <AlertCircle className="h-7 w-7 text-rose-500" />
          </div>
          <h2 className="text-xl font-black text-slate-900">Teacher Profile Unavailable</h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            {error || 'This teacher profile does not exist, or has not yet been published for public view.'}
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link href="/teachers">
              <Button size="sm" className="rounded-full bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold">
                Browse Faculty Directory
              </Button>
            </Link>
            <Link href="/">
              <Button variant="outline" size="sm" className="rounded-full text-xs font-bold border-indigo-200">
                Home
              </Button>
            </Link>
          </div>
        </div>

        <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
          &copy; {new Date().getFullYear()} {instituteConfig.brand.legalName}. All rights reserved.
        </footer>
      </div>
    );
  }

  const hasSocialOrContact =
    (teacher.showContactNumber && teacher.phoneNumber) ||
    teacher.socialLinks?.linkedin ||
    teacher.socialLinks?.website ||
    teacher.socialLinks?.facebook ||
    teacher.socialLinks?.twitter;

  return (
    <div className="min-h-screen bg-[#fafbff] font-sans text-slate-900 selection:bg-[#2563eb] selection:text-white flex flex-col overflow-x-clip">
      {/* ========================================================
          1. NAVIGATION HEADER
      ======================================================== */}
      <header className="sticky top-0 z-50 border-b border-indigo-100/60 bg-[#f8f6fc]/90 backdrop-blur-md shadow-xs">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white p-1 border border-indigo-100 shadow-sm shadow-blue-500/10 group-hover:scale-105 transition-transform overflow-hidden shrink-0">
              <img src="/images/logo.png" alt="EnglishGate Institute Logo" className="h-full w-full object-contain" />
            </div>
            <div className="leading-tight max-w-[180px] sm:max-w-none">
              <span className="text-lg sm:text-xl font-black tracking-tight text-slate-900 block leading-tight truncate">
                {instituteConfig.brand.name}
              </span>
              <span className="block text-[10px] font-bold tracking-wider uppercase text-[#2563eb]">
                Institute Sri Lanka
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1.5 bg-white/80 border border-indigo-100 rounded-full p-1.5 text-xs font-bold shadow-xs">
            <Link href="/" className="px-4 py-2 rounded-full text-slate-600 hover:text-[#2563eb] hover:bg-blue-50/60 transition-all">
              Home
            </Link>
            <Link href="/courses" className="px-4 py-2 rounded-full text-slate-600 hover:text-[#2563eb] hover:bg-blue-50/60 transition-all">
              Courses
            </Link>
            <Link href="/teachers" className="px-4 py-2 rounded-full bg-[#2563eb] text-white shadow-xs transition-all">
              Teachers
            </Link>
            <Link href="/#about" className="px-4 py-2 rounded-full text-slate-600 hover:text-[#2563eb] hover:bg-blue-50/60 transition-all">
              About
            </Link>
            <Link href="/#contact" className="px-4 py-2 rounded-full text-slate-600 hover:text-[#2563eb] hover:bg-blue-50/60 transition-all">
              Contact
            </Link>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link href="/login">
              <Button
                variant="outline"
                size="sm"
                className="rounded-full border-blue-200 bg-white text-xs font-bold text-[#2563eb] hover:bg-blue-50 px-3.5 sm:px-4 h-9 shadow-2xs gap-1.5"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span className="hidden xs:inline">Portal Login</span>
                <span className="xs:hidden">Login</span>
              </Button>
            </Link>
            <Link href="/register">
              <Button
                size="sm"
                className="rounded-full bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white text-xs font-bold px-4 sm:px-5 h-9 shadow-md shadow-blue-500/20 hover:scale-[1.02] active:scale-95 transition-all"
              >
                Join Now
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* ========================================================
          2. PASTEL PERIWINKLE HERO BAND & BREADCRUMBS
      ======================================================== */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#f8f6fc] via-[#f2f4fc] to-[#eaf0f9] pt-8 pb-20 sm:pt-12 sm:pb-24 border-b border-indigo-100/60">
        <div className="absolute top-[18%] right-[10%] hidden md:block w-14 h-14 bg-gradient-to-br from-emerald-200 to-teal-300 rounded-2xl rotate-45 shadow-lg shadow-teal-500/15 opacity-70 pointer-events-none" />
        <div className="absolute bottom-6 left-[8%] hidden md:block w-12 h-12 bg-gradient-to-tr from-rose-200 to-orange-200 rounded-2xl -rotate-12 shadow-lg shadow-rose-400/20 opacity-60 pointer-events-none" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-4 z-10">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-1.5 text-slate-500">
              <Link href="/" className="hover:text-[#2563eb] transition-colors flex items-center gap-1 font-medium">
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Home</span>
              </Link>
              <span>/</span>
              <Link href="/teachers" className="hover:text-[#2563eb] transition-colors font-medium">
                Teachers
              </Link>
              <span>/</span>
              <span className="font-bold text-[#2563eb] truncate max-w-[200px] sm:max-w-xs">{teacher.name}</span>
            </div>

            <button
              type="button"
              onClick={handleShareProfile}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 hover:bg-white border border-indigo-200/80 text-slate-700 hover:text-[#2563eb] text-xs font-bold shadow-2xs transition-all cursor-pointer"
              title="Copy profile link"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Link Copied</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" />
                  <span>Share Profile</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <main className="flex-1 -mt-12 sm:-mt-14 pb-16 space-y-12 sm:space-y-16 relative z-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12 sm:space-y-16">
          {/* ========================================================
              3. TEACHER PROFILE HEADER CARD
          ======================================================== */}
          <section className="rounded-[2.25rem] bg-white border border-indigo-100/80 p-6 sm:p-10 shadow-xl shadow-blue-900/5 overflow-hidden">
            <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 items-start">
              {/* Profile Image & Quick Metrics */}
              <div className="w-full lg:w-72 shrink-0 flex flex-col items-center space-y-4">
                <div className="relative w-48 h-48 sm:w-64 sm:h-64 rounded-[2rem] overflow-hidden bg-slate-100 border-4 border-white shadow-xl ring-1 ring-indigo-100">
                  <img
                    src={teacher.profileImage || '/images/hero-student-hd.jpg'}
                    alt={`${teacher.name} – EnglishGate Institute Faculty Educator`}
                    className="w-full h-full object-cover object-center"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/images/hero-student-hd.jpg';
                    }}
                  />
                  {teacher.isFeatured && (
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-md text-amber-700 font-extrabold text-[10px] flex items-center gap-1 shadow-sm border border-amber-200/60">
                      <Sparkles className="h-3 w-3 text-amber-500" />
                      Featured Educator
                    </span>
                  )}
                </div>

                {/* Quick Metrics Strip */}
                <div className="w-full grid grid-cols-2 gap-2.5">
                  <div className="rounded-2xl bg-[#f9faff] border border-indigo-100/80 p-3 text-center">
                    <p className="text-lg font-black text-slate-900">
                      {teacher.experienceYears > 0 ? `${teacher.experienceYears}+` : 'Senior'}
                    </p>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      {teacher.experienceYears > 0 ? 'Years Exp' : 'Faculty'}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#f9faff] border border-indigo-100/80 p-3 text-center">
                    <p className="text-lg font-black text-[#2563eb]">{courses.length}</p>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Active Course{courses.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
              </div>

              {/* Profile Information */}
              <div className="flex-1 space-y-5 min-w-0 w-full">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-[#2563eb] text-xs font-bold border border-blue-200/60">
                      <GraduationCap className="h-3.5 w-3.5" />
                      Certified Faculty Educator
                    </span>
                  </div>

                  <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight leading-tight break-words">
                    {teacher.name}
                  </h1>

                  {/* Specializations List */}
                  {teacher.specialization && teacher.specialization.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {teacher.specialization.map((spec, i) => (
                        <span
                          key={i}
                          className="px-3 py-1 rounded-full bg-indigo-50/80 text-indigo-800 font-bold text-xs border border-indigo-200/60"
                        >
                          {spec}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Academic Bio */}
                <div className="space-y-1.5 pt-2 border-t border-slate-100">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Academic Biography
                  </h2>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-medium whitespace-pre-line">
                    {teacher.bio ||
                      'Dedicated educator committed to mentoring students through interactive pedagogy, personalized guidance, and communicative mastery.'}
                  </p>
                </div>

                {/* Qualifications Section */}
                {teacher.qualifications && teacher.qualifications.length > 0 && (
                  <div className="space-y-2.5 pt-3 border-t border-slate-100">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <Award className="h-4 w-4 text-[#2563eb]" />
                      Qualifications &amp; Certifications
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {teacher.qualifications.map((qual, idx) => (
                        <div
                          key={idx}
                          className="flex items-start gap-2 text-xs font-semibold text-slate-700 bg-slate-50/80 border border-slate-200/60 rounded-xl px-3 py-2"
                        >
                          <CheckCircle2 className="h-4 w-4 text-[#2563eb] shrink-0 mt-0.5" />
                          <span>{qual}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Contact & Social Links (Only if approved for publication) */}
                {hasSocialOrContact && (
                  <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-slate-100">
                    {teacher.showContactNumber && teacher.phoneNumber && (
                      <a
                        href={`tel:${teacher.phoneNumber}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold hover:bg-emerald-100 transition-colors"
                      >
                        <Phone className="h-3.5 w-3.5 text-emerald-600" />
                        <span>{teacher.phoneNumber}</span>
                      </a>
                    )}

                    {sanitizeUrl(teacher.socialLinks?.linkedin) && (
                      <a
                        href={sanitizeUrl(teacher.socialLinks?.linkedin)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-100 text-slate-700 hover:text-[#2563eb] hover:bg-blue-50 border border-slate-200 text-xs font-bold transition-colors"
                      >
                        <Linkedin className="h-3.5 w-3.5 text-[#0a66c2]" />
                        <span>LinkedIn</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}

                    {sanitizeUrl(teacher.socialLinks?.website) && (
                      <a
                        href={sanitizeUrl(teacher.socialLinks?.website)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-100 text-slate-700 hover:text-[#2563eb] hover:bg-blue-50 border border-slate-200 text-xs font-bold transition-colors"
                      >
                        <Globe className="h-3.5 w-3.5 text-slate-500" />
                        <span>Website</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}

                    {sanitizeUrl(teacher.socialLinks?.facebook) && (
                      <a
                        href={sanitizeUrl(teacher.socialLinks?.facebook)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-100 text-slate-700 hover:text-[#2563eb] hover:bg-blue-50 border border-slate-200 text-xs font-bold transition-colors"
                      >
                        <Facebook className="h-3.5 w-3.5 text-[#1877f2]" />
                        <span>Facebook</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}

                    {sanitizeUrl(teacher.socialLinks?.twitter) && (
                      <a
                        href={sanitizeUrl(teacher.socialLinks?.twitter)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-100 text-slate-700 hover:text-[#2563eb] hover:bg-blue-50 border border-slate-200 text-xs font-bold transition-colors"
                      >
                        <Twitter className="h-3.5 w-3.5 text-sky-500" />
                        <span>Twitter / X</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* ========================================================
              4. COURSES TAUGHT BY THIS TEACHER
          ======================================================== */}
          <section className="space-y-8">
            <div className="border-b border-indigo-100/80 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50/80 px-3.5 py-0.5 text-xs font-bold text-[#2563eb] shadow-xs">
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Assigned Curriculum</span>
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-2">
                  Courses Taught by {teacher.firstName || teacher.name}
                </h2>
              </div>
              <span className="text-xs font-semibold text-slate-500">
                Active and publicly scheduled courses
              </span>
            </div>

            {courses.length === 0 ? (
              <div className="rounded-[2rem] border border-slate-200/80 bg-white p-12 text-center space-y-3 shadow-xs">
                <BookOpen className="h-10 w-10 text-slate-300 mx-auto" />
                <p className="text-sm font-bold text-slate-700">Course information will be updated soon.</p>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  New batches and class schedules for this educator will be published shortly. You may browse our full course catalog in the meantime.
                </p>
                <Link href="/courses" className="inline-block pt-2">
                  <Button size="sm" variant="outline" className="rounded-full text-xs font-bold border-indigo-200">
                    Browse All Courses
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
                {courses.map((course) => (
                  <div
                    key={course.id}
                    className="rounded-[2rem] border border-slate-200/80 bg-white overflow-hidden shadow-xs hover:shadow-xl hover:border-blue-200/80 transition-all duration-300 flex flex-col justify-between group"
                  >
                    <div>
                      {/* Course Thumbnail */}
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
                        <img
                          src={course.thumbnailUrl || '/images/hero-student-hd.jpg'}
                          alt={`${course.title} – Course Thumbnail`}
                          className="h-full w-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = '/images/hero-student-hd.jpg';
                          }}
                        />
                        <div className="absolute top-3 left-3 flex items-center gap-1.5">
                          <Badge
                            className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full shadow-xs ${
                              course.deliveryMode === 'ONLINE'
                                ? 'bg-indigo-600 text-white'
                                : course.deliveryMode === 'HYBRID'
                                ? 'bg-purple-600 text-white'
                                : 'bg-emerald-600 text-white'
                            }`}
                          >
                            {course.deliveryMode === 'ONLINE' ? (
                              <span className="flex items-center gap-1">
                                <Video className="h-3 w-3" /> Online
                              </span>
                            ) : course.deliveryMode === 'HYBRID' ? (
                              <span className="flex items-center gap-1">
                                <Layers className="h-3 w-3" /> Hybrid
                              </span>
                            ) : (
                              <span className="flex items-center gap-1">
                                <Building className="h-3 w-3" /> Physical
                              </span>
                            )}
                          </Badge>
                        </div>

                        {course.duration && (
                          <span className="absolute bottom-3 right-3 px-2.5 py-0.5 rounded-full bg-slate-900/80 backdrop-blur-md text-white font-bold text-[10px] shadow-sm">
                            {course.duration}
                          </span>
                        )}
                      </div>

                      {/* Course Details */}
                      <div className="p-5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#2563eb] truncate">
                            {course.category || 'General English'}
                          </span>
                          {course.code && (
                            <span className="text-[10px] font-mono font-bold text-slate-400 shrink-0">
                              {course.code}
                            </span>
                          )}
                        </div>
                        <h3 className="text-base font-extrabold text-slate-900 group-hover:text-[#2563eb] transition-colors line-clamp-2 leading-snug">
                          {course.title}
                        </h3>
                        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                          {course.description}
                        </p>

                        {(course.classDate || course.classTime) && (
                          <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-slate-500 font-medium">
                            {course.classDate && (
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3 w-3 text-[#2563eb]" />
                                {course.classDate}
                              </span>
                            )}
                            {course.classTime && (
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3 w-3 text-[#2563eb]" />
                                {course.classTime}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Footer & View Button */}
                    <div className="p-5 mt-auto flex items-center justify-between border-t border-slate-100 pt-3.5">
                      <div>
                        <span className="text-[10px] text-slate-400 block font-semibold uppercase">Monthly Fee</span>
                        <span className="text-sm font-black text-slate-900">{formatLKR(course.feeLKR)}</span>
                      </div>

                      <Link href={`/courses/${course.id}`}>
                        <Button
                          size="sm"
                          className="rounded-full bg-[#2563eb] hover:bg-blue-700 text-white text-xs font-bold gap-1 shadow-xs cursor-pointer"
                        >
                          <span>View Course</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* ========================================================
              5. RELATED TEACHERS (SAME SPECIALIZATION)
          ======================================================== */}
          {relatedTeachers.length > 0 && (
            <section className="space-y-6 pt-6 border-t border-indigo-100/80">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                    More {teacher.specialization?.[0] || 'Language'} Teachers
                  </h2>
                  <p className="text-xs text-slate-500 font-medium">
                    Other dedicated educators specializing in similar subject areas.
                  </p>
                </div>
                <Link
                  href="/teachers"
                  className="text-xs font-bold text-[#2563eb] hover:underline flex items-center gap-1 shrink-0"
                >
                  <span>View All</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {relatedTeachers.map((rel) => (
                  <Link
                    key={rel.id}
                    href={`/teachers/${rel.slug}`}
                    className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs hover:shadow-md hover:border-blue-200 transition-all flex items-center gap-4 group"
                  >
                    <div className="h-16 w-16 rounded-2xl overflow-hidden bg-slate-100 shrink-0 border border-slate-100">
                      <img
                        src={rel.profileImage || '/images/hero-student-hd.jpg'}
                        alt={`${rel.name} – EnglishGate Institute Teacher`}
                        className="h-full w-full object-cover object-center group-hover:scale-105 transition-transform"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = '/images/hero-student-hd.jpg';
                        }}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-extrabold text-slate-900 group-hover:text-[#2563eb] truncate">
                        {rel.name}
                      </h3>
                      <p className="text-[11px] text-slate-500 truncate">
                        {rel.specialization?.join(', ') || 'English Faculty'}
                      </p>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2563eb] group-hover:underline mt-1">
                        <span>View Profile</span>
                        <ArrowRight className="h-3 w-3" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>

      {/* ========================================================
          6. CALL TO ACTION (CTA)
      ======================================================== */}
      <section className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-950 text-white py-16 px-4">
        <div className="mx-auto max-w-4xl text-center space-y-5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/20 border border-blue-400/30 px-3.5 py-1 text-xs font-bold text-blue-200">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Start Your Learning Journey</span>
          </span>
          <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
            Start Learning with Our Experienced Teachers
          </h2>
          <p className="text-blue-200 text-xs sm:text-sm max-w-xl mx-auto leading-relaxed">
            Enroll in live Zoom classes with international curriculum or join physical interactive batches across Sri Lanka.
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
          7. FOOTER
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
