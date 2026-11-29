'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatLKR } from '@/lib/currency';
import {
  BookOpen,
  Video,
  FileText,
  CreditCard,
  Download,
  ArrowRight,
  CheckCircle2,
  UserCheck,
  Calendar,
  Clock,
  Sparkles,
  GraduationCap,
  ChevronRight,
  Award,
  Building,
  User,
  ShieldCheck,
  Compass,
  AlertCircle,
} from 'lucide-react';
import { ProtectedRoute } from '@/components/common/protected-route';
import { useAuth } from '@/hooks/use-auth';
import { coursesApi } from '@/services/courses';
import { enrollmentsApi } from '@/services/enrollments';
import { zoomService } from '@/services/zoom';
import { paymentsApi, PaymentRecord } from '@/services/payments';
import { Course, ZoomMeeting, MyEnrolledCourseItem } from '@/types';
import { ErrorMessage } from '@/components/common/error-message';
import { LoadingIndicator } from '@/components/common/loading-indicator';

function StudentDashboardContent() {
  const { user } = useAuth();

  const [activeCourseTab, setActiveCourseTab] = useState<'enrolled' | 'explore'>('enrolled');
  const [enrolledItems, setEnrolledItems] = useState<MyEnrolledCourseItem[]>([]);
  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [meetings, setMeetings] = useState<ZoomMeeting[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Self-enrollment submission state
  const [enrollSubmittingId, setEnrollSubmittingId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadStudentData = async () => {
    setLoading(true);
    try {
      const [enrolledRes, coursesRes, meetingsRes, paymentsRes] = await Promise.allSettled([
        enrollmentsApi.getMyEnrolledCourses(),
        coursesApi.getCourses(),
        zoomService.getMeetings(),
        paymentsApi.getPayments(),
      ]);

      if (enrolledRes.status === 'fulfilled' && enrolledRes.value?.data) {
        setEnrolledItems(enrolledRes.value.data);
      } else {
        setEnrolledItems([]);
      }
      if (coursesRes.status === 'fulfilled' && coursesRes.value?.data) {
        setAllCourses(coursesRes.value.data);
      } else {
        setAllCourses([]);
      }
      if (meetingsRes.status === 'fulfilled' && meetingsRes.value) {
        setMeetings(meetingsRes.value);
      }
      if (paymentsRes.status === 'fulfilled' && paymentsRes.value?.data) {
        setPayments(paymentsRes.value.data);
      }
    } catch {
      // Handled gracefully
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudentData();
  }, []);

  const enrolledCourseIds = new Set(
    enrolledItems.map((item) => item.course.id || (item.course as any)._id)
  );

  const availableForSelfEnrollment = allCourses.filter(
    (c) => !enrolledCourseIds.has(c.id) && (c.deliveryMode === 'ONLINE' || c.deliveryMode === 'HYBRID')
  );

  const handleSelfEnroll = async (courseId: string, courseTitle: string) => {
    try {
      setEnrollSubmittingId(courseId);
      setErrorMessage(null);
      setSuccessMessage(null);

      const res = await enrollmentsApi.selfEnroll(courseId);
      if (res.success || res.data) {
        setSuccessMessage(`Congratulations! You have enrolled in "${courseTitle}". Confirmation SMS dispatched.`);
        await loadStudentData();
        setActiveCourseTab('enrolled');
      } else {
        setErrorMessage(res.message || 'Self-enrollment could not be completed.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'An error occurred during self-enrollment.');
    } finally {
      setEnrollSubmittingId(null);
    }
  };

  const now = new Date();
  const upcomingMeetings = meetings
    .filter((m) => {
      const end = new Date(new Date(m.startTime).getTime() + m.durationMinutes * 60000);
      return end >= now && m.status !== 'CANCELLED' && m.status !== 'COMPLETED';
    })
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  const nextMeeting = upcomingMeetings[0] || null;

  const studentMetrics = [
    {
      title: 'Enrolled Courses',
      value: loading ? '...' : `${enrolledItems.length} Active`,
      subtitle:
        enrolledItems.length > 0
          ? enrolledItems.map((item) => item.course.code).slice(0, 2).join(', ')
          : 'No active enrollments',
      icon: GraduationCap,
      bgIcon: 'bg-blue-50 text-[#2563eb]',
      cardBg: 'from-white to-blue-50/30',
      badgeColor: 'bg-blue-100 text-blue-700',
    },
    {
      title: 'Next Zoom Class',
      value: loading
        ? '...'
        : nextMeeting
        ? new Date(nextMeeting.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : 'None Scheduled',
      subtitle: nextMeeting ? nextMeeting.topic : 'Check timetable for updates',
      icon: Video,
      bgIcon: 'bg-emerald-50 text-emerald-600',
      cardBg: 'from-white to-emerald-50/30',
      badgeColor: 'bg-emerald-100 text-emerald-700',
    },
    {
      title: 'Online Classes',
      value: loading ? '...' : `${meetings.length} Scheduled`,
      subtitle: `${upcomingMeetings.length} upcoming sessions`,
      icon: Calendar,
      bgIcon: 'bg-sky-50 text-sky-600',
      cardBg: 'from-white to-sky-50/30',
      badgeColor: 'bg-sky-100 text-sky-700',
    },
    {
      title: 'Payment Records',
      value: loading ? '...' : `${payments.length} Recorded`,
      subtitle: 'Verified database receipts',
      icon: CreditCard,
      bgIcon: 'bg-amber-50 text-amber-600',
      cardBg: 'from-white to-amber-50/30',
      badgeColor: 'bg-amber-100 text-amber-700',
    },
  ];

  return (
    <DashboardLayout
      currentRole="STUDENT"
      breadcrumbs={[{ label: 'Student Hub' }]}
      title={`Welcome back, ${user ? user.firstName : 'Student'}!`}
      subtitle="Access your enrolled courses, learning materials, Zoom classrooms, attendance history, and tuition receipts."
      isLoading={loading}
      loadingMessage="Loading your enrolled courses & dashboard..."
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/student/profile">
            <button className="text-xs font-bold text-slate-700 border border-slate-200/90 bg-white hover:bg-blue-50/50 hover:text-[#2563eb] hover:border-blue-200 rounded-full px-4.5 h-10 transition-all flex items-center gap-2 cursor-pointer shadow-xs">
              <UserCheck className="h-4 w-4 text-[#2563eb]" />
              <span>My Student Profile</span>
            </button>
          </Link>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Success / Error Feedback Alerts */}
        {successMessage && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/90 p-4 text-xs text-emerald-800 flex items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span className="font-semibold">{successMessage}</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-[11px] text-emerald-700 hover:bg-emerald-100 rounded-full"
              onClick={() => setSuccessMessage(null)}
            >
              Dismiss
            </Button>
          </div>
        )}

        {errorMessage && <ErrorMessage message={errorMessage} />}

        {/* Live Class Highlight Banner */}
        {nextMeeting ? (
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#60a5fa] p-6 sm:p-7 text-white shadow-xl shadow-blue-500/15">
            <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-white/10 blur-xl pointer-events-none" />
            <div className="absolute -bottom-10 right-1/4 w-36 h-36 rounded-full bg-emerald-300/15 blur-lg pointer-events-none" />

            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400 text-emerald-950 font-black text-[11px] shadow-xs">
                    <span className="h-2 w-2 rounded-full bg-emerald-950 animate-pulse" />
                    NEXT LIVE SESSION
                  </span>
                  <span className="text-xs text-blue-100 font-semibold bg-white/15 px-3 py-1 rounded-full backdrop-blur-xs">
                    {typeof nextMeeting.courseId === 'object' && nextMeeting.courseId !== null
                      ? (nextMeeting.courseId as any).title
                      : 'Online Course Session'}
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-black tracking-tight">{nextMeeting.topic}</h3>
                <div className="flex flex-wrap items-center gap-4 text-xs text-blue-100/90 pt-1">
                  <span className="flex items-center gap-1.5 font-medium">
                    <Clock className="h-3.5 w-3.5 text-blue-200" />
                    {new Date(nextMeeting.startTime).toLocaleString('en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                      timeZone: 'Asia/Colombo',
                    })}
                    {' '}({nextMeeting.durationMinutes} mins)
                  </span>
                  <span>•</span>
                  <span className="font-mono text-xs bg-black/15 px-2.5 py-0.5 rounded-full">
                    Meeting ID: {nextMeeting.zoomMeetingId}
                  </span>
                </div>
              </div>

              {nextMeeting.joinUrl ? (
                <a href={nextMeeting.joinUrl} target="_blank" rel="noopener noreferrer">
                  <button className="bg-white text-[#2563eb] hover:bg-blue-50 font-black text-xs rounded-full px-6 h-11 shadow-lg shadow-blue-950/20 hover:scale-[1.03] active:scale-95 transition-all flex items-center gap-2 shrink-0 cursor-pointer">
                    <Video className="h-4 w-4 text-[#2563eb]" />
                    <span>Join Live Zoom Session</span>
                  </button>
                </a>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Metric Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {studentMetrics.map((m) => {
            const Icon = m.icon;
            return (
              <div
                key={m.title}
                className={`rounded-[1.75rem] border border-slate-200/80 bg-gradient-to-br ${m.cardBg} p-5 shadow-xs hover:shadow-md hover:border-blue-200 transition-all`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">{m.title}</span>
                  <div className={`p-2.5 rounded-2xl ${m.bgIcon} shadow-xs`}>
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-3.5">
                  <p className="text-2xl font-black text-slate-900 tracking-tight">{m.value}</p>
                  <p className="mt-1 text-xs text-slate-500 font-medium truncate">{m.subtitle}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* ========================================================
            ENROLLED COURSES & CURRICULUM SECTION (Integrated into Dashboard)
        ======================================================== */}
        <div className="space-y-4" id="courses">
          {/* Section Header with Capsule Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200/80 pb-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveCourseTab('enrolled')}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  activeCourseTab === 'enrolled'
                    ? 'bg-[#2563eb] text-white shadow-md shadow-blue-500/20'
                    : 'bg-white border border-slate-200/90 text-slate-700 hover:text-[#2563eb] hover:bg-blue-50/50 hover:border-blue-200'
                }`}
              >
                <GraduationCap className="h-4 w-4" />
                <span>My Enrolled Courses ({enrolledItems.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveCourseTab('explore')}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  activeCourseTab === 'explore'
                    ? 'bg-[#2563eb] text-white shadow-md shadow-blue-500/20'
                    : 'bg-white border border-slate-200/90 text-slate-700 hover:text-[#2563eb] hover:bg-blue-50/50 hover:border-blue-200'
                }`}
              >
                <Compass className="h-4 w-4" />
                <span>Explore Online Classes ({availableForSelfEnrollment.length})</span>
              </button>
            </div>

            <div className="flex items-center gap-2 text-[11px] font-semibold text-[#2563eb] bg-blue-50/70 px-4 py-2 rounded-full border border-blue-200/70">
              <Sparkles className="h-3.5 w-3.5 text-[#2563eb]" />
              <span>1st Week Free: Enrolled students study free in days 1–7 of each month.</span>
            </div>
          </div>

          {activeCourseTab === 'enrolled' ? (
            /* TAB 1: ENROLLED COURSES */
            enrolledItems.length === 0 ? (
              <div className="rounded-[2rem] border-2 border-dashed border-slate-200 bg-white p-14 text-center space-y-3">
                <GraduationCap className="mx-auto h-12 w-12 text-blue-200" />
                <h3 className="text-base font-bold text-slate-800">No Active Course Enrollments</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  You are not currently enrolled in any academic courses in the database. You can explore available online courses or register at an institute center.
                </p>
                <div className="pt-2">
                  <button
                    onClick={() => setActiveCourseTab('explore')}
                    className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold rounded-full px-5 h-9.5 shadow-md shadow-blue-500/20 hover:scale-105 transition-all flex items-center gap-2 mx-auto cursor-pointer"
                  >
                    <Compass className="h-4 w-4" />
                    <span>Explore Online Classes</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {enrolledItems.map((item, idx) => {
                  const { course, enrollment } = item;
                  const courseId = course.id || (course as any)._id || `crs-${idx}`;

                  return (
                    <div
                      key={enrollment.id || courseId}
                      className="rounded-[2rem] border border-slate-200/80 bg-white shadow-xs hover:border-blue-300 hover:shadow-md transition-all overflow-hidden flex flex-col justify-between group"
                    >
                      {course.thumbnailUrl && (
                        <div className="relative w-full aspect-video bg-slate-900 border-b border-slate-100">
                          <Image
                            src={course.thumbnailUrl}
                            alt={course.title}
                            fill
                            className="object-cover"
                            sizes="(max-width: 768px) 100vw, 400px"
                          />
                        </div>
                      )}
                      <div className="p-6 pb-4 bg-slate-50/60 border-b border-slate-100">
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="font-mono text-xs font-bold text-[#2563eb] bg-white px-2.5 py-0.5 rounded-full border border-blue-200/70">
                            {course.code}
                          </span>
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                            ENROLLED
                          </span>
                        </div>
                        <h4 className="text-base font-extrabold text-slate-900 leading-snug group-hover:text-[#2563eb] transition-colors">
                          {course.title}
                        </h4>
                        <p className="line-clamp-2 text-xs text-slate-500 mt-1 leading-relaxed">
                          {course.description}
                        </p>
                      </div>

                      <div className="p-6 pt-4 space-y-4">
                        {/* Learning Mode & Delivery Badges */}
                        <div className="flex flex-wrap gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                              enrollment.learningMode === 'physical'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : enrollment.learningMode === 'online'
                                ? 'bg-purple-50 text-purple-700 border-purple-200'
                                : 'bg-blue-50 text-[#2563eb] border-blue-200'
                            }`}
                          >
                            {enrollment.learningMode === 'physical' ? (
                              <Building className="h-3 w-3" />
                            ) : (
                              <Video className="h-3 w-3" />
                            )}
                            Mode:{' '}
                            {enrollment.learningMode === 'physical'
                              ? 'Physical'
                              : enrollment.learningMode === 'online'
                              ? 'Online'
                              : 'Hybrid'}
                          </span>

                          {(course.classDate || course.classTime) && (
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
                              {course.classDate && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[#2563eb] border border-blue-200/70">
                                  <Calendar className="h-3 w-3" />
                                  <span>{course.classDate}</span>
                                </span>
                              )}
                              {course.classTime && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700 border border-slate-200">
                                  <Clock className="h-3 w-3 text-slate-500" />
                                  <span>{course.classTime}</span>
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 text-slate-500">
                              <User className="h-3.5 w-3.5 text-blue-500" />
                              Faculty Teacher
                            </span>
                            <span className="font-bold text-slate-900">
                              {course.assignedTeacher
                                ? `${course.assignedTeacher.firstName} ${course.assignedTeacher.lastName}`
                                : 'Assigned Faculty'}
                            </span>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 text-slate-500">
                              <Calendar className="h-3.5 w-3.5 text-blue-500" />
                              Enrolled Date
                            </span>
                            <span className="font-medium text-slate-700">
                              {new Date(enrollment.enrolledAt).toLocaleDateString('en-GB')}
                            </span>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 text-slate-500">
                              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                              Tuition Fee
                            </span>
                            <span className="font-extrabold text-emerald-600 font-mono">
                              {formatLKR(course.feeLKR || 0)} / mo
                            </span>
                          </div>
                        </div>

                        <div className="pt-2">
                          <Link href={`/student/courses/${courseId}`} className="block w-full">
                            <button className="w-full bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold rounded-full h-10 shadow-md shadow-blue-500/20 hover:shadow-blue-500/35 hover:scale-[1.01] active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer">
                              <BookOpen className="h-3.5 w-3.5" />
                              <span>Enter Course Classroom</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            /* TAB 2: EXPLORE ONLINE CLASSES (SELF-ENROLLMENT) */
            <div className="space-y-5">
              <div className="rounded-2xl border border-blue-200/80 bg-blue-50/60 p-4 text-xs text-blue-950 flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-[#2563eb] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold text-slate-900">Instant Online Self-Enrollment</p>
                  <p className="text-slate-600 leading-relaxed">
                    Students can self-enroll into any <strong>Online Virtual</strong> or <strong>Hybrid</strong> course instantly. For physical classroom batches, please contact your EnglishGate branch center manager.
                  </p>
                </div>
              </div>

              {availableForSelfEnrollment.length === 0 ? (
                <div className="rounded-[2rem] border border-slate-200 bg-white p-14 text-center space-y-2">
                  <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
                  <h3 className="text-base font-bold text-slate-900">
                    You are Enrolled in All Available Online Courses!
                  </h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    There are currently no additional open online courses. Check back soon for new semester schedules.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {availableForSelfEnrollment.map((course) => (
                    <div
                      key={course.id}
                      className="rounded-[2rem] border border-slate-200/80 bg-white shadow-xs hover:border-blue-300 hover:shadow-md transition-all overflow-hidden flex flex-col justify-between group"
                    >
                      {course.thumbnailUrl && (
                        <div className="relative w-full aspect-video bg-slate-900 border-b border-slate-100">
                          <Image
                            src={course.thumbnailUrl}
                            alt={course.title}
                            fill
                            className="object-cover"
                            sizes="(max-width: 768px) 100vw, 400px"
                          />
                        </div>
                      )}
                      <div className="p-6 pb-4 bg-slate-50/60 border-b border-slate-100">
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="font-mono text-xs font-bold text-[#2563eb] bg-white px-2.5 py-0.5 rounded-full border border-blue-200/70">
                            {course.code}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 text-purple-700 border border-purple-200 px-2.5 py-0.5 text-[10px] font-bold">
                            <Video className="h-3 w-3" />
                            {course.deliveryMode}
                          </span>
                        </div>
                        <h4 className="text-base font-extrabold text-slate-900 leading-snug group-hover:text-[#2563eb] transition-colors">
                          {course.title}
                        </h4>
                        <p className="line-clamp-2 text-xs text-slate-500 mt-1 leading-relaxed">
                          {course.description}
                        </p>
                      </div>

                      <div className="p-6 pt-4 space-y-4">
                        <div className="space-y-2 text-xs text-slate-600">
                          <div className="flex items-center justify-between">
                            <span className="text-slate-500">Tuition Fee:</span>
                            <span className="font-bold text-emerald-700 font-mono">
                              {formatLKR(course.feeLKR || 0)} / mo
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-500">Instructor:</span>
                            <span className="font-medium text-slate-900">
                              {course.assignedTeacher
                                ? `${course.assignedTeacher.firstName} ${course.assignedTeacher.lastName}`
                                : 'Assigned Faculty'}
                            </span>
                          </div>
                        </div>

                        <div className="pt-2">
                          <button
                            type="button"
                            onClick={() => handleSelfEnroll(course.id, course.title)}
                            disabled={enrollSubmittingId === course.id}
                            className="w-full bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold rounded-full h-10 shadow-md shadow-blue-500/20 hover:shadow-blue-500/35 hover:scale-[1.01] active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>
                              {enrollSubmittingId === course.id ? 'Enrolling...' : 'Self-Enroll in Course'}
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Tuition & Fee Payment History */}
        <div className="rounded-[1.75rem] border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-5 border-b border-slate-100">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">Tuition & Fee Payment History</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Verified receipts and payments recorded in Sri Lankan Rupees (LKR)
              </p>
            </div>
            <Link
              href="/student/payments"
              className="text-xs font-bold text-[#2563eb] hover:text-[#1d4ed8] flex items-center gap-1 transition-colors"
            >
              <span>View All & Submit Slip</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="pt-4">
            {loading ? (
              <div className="py-8 text-center text-xs font-medium text-slate-400">Loading payment history...</div>
            ) : payments.length === 0 ? (
              <div className="py-10 text-center text-xs font-medium text-slate-400">
                No payment transactions currently recorded in the database.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50/80 text-[11px] font-bold text-slate-700 uppercase tracking-wider rounded-xl">
                    <tr>
                      <th className="px-5 py-3 rounded-l-xl">Receipt No</th>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3">Payment Method</th>
                      <th className="px-5 py-3">Amount (LKR)</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right rounded-r-xl">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {payments.map((p, idx) => (
                      <tr
                        key={p.id || (p as any)._id || p.receiptNumber || `pay-${idx}`}
                        className="hover:bg-blue-50/30 transition-colors"
                      >
                        <td className="px-5 py-3.5 font-mono font-bold text-slate-900">
                          {p.receiptNumber ||
                            (p.id
                              ? p.id.slice(-8).toUpperCase()
                              : (p as any)._id
                              ? String((p as any)._id).slice(-8).toUpperCase()
                              : 'PAYMENT')}
                        </td>
                        <td className="px-5 py-3.5 text-slate-500 font-medium">
                          {new Date(p.createdAt).toLocaleDateString('en-GB')}
                        </td>
                        <td className="px-5 py-3.5 text-slate-600 font-medium capitalize">
                          {p.paymentMethod.replace(/_/g, ' ')}
                        </td>
                        <td className="px-5 py-3.5 font-bold text-slate-900 font-mono">
                          {formatLKR(p.amountLKR)}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                              p.status === 'verified'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : p.status === 'pending'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-slate-100 text-slate-700 border border-slate-200'
                            }`}
                          >
                            {p.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <Link href="/student/payments">
                            <button className="h-7 px-3 text-[11px] font-bold text-[#2563eb] border border-slate-200 rounded-full hover:bg-blue-50 hover:border-blue-200 transition-all cursor-pointer">
                              Receipt
                            </button>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

export default function StudentDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={['STUDENT', 'ADMIN']}>
      <StudentDashboardContent />
    </ProtectedRoute>
  );
}
