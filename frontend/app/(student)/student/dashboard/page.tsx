'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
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
} from 'lucide-react';
import { ProtectedRoute } from '@/components/common/protected-route';
import { useAuth } from '@/hooks/use-auth';
import { coursesApi } from '@/services/courses';
import { enrollmentsApi } from '@/services/enrollments';
import { zoomService } from '@/services/zoom';
import { paymentsApi, PaymentRecord } from '@/services/payments';
import { Course, ZoomMeeting } from '@/types';

function StudentDashboardContent() {
  const { user } = useAuth();

  const [courses, setCourses] = useState<Course[]>([]);
  const [meetings, setMeetings] = useState<ZoomMeeting[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStudentData() {
      setLoading(true);
      try {
        const [enrolledRes, coursesRes, meetingsRes, paymentsRes] = await Promise.allSettled([
          enrollmentsApi.getMyEnrolledCourses(),
          coursesApi.getCourses(),
          zoomService.getMeetings(),
          paymentsApi.getPayments(),
        ]);

        if (enrolledRes.status === 'fulfilled' && enrolledRes.value?.data) {
          setCourses(enrolledRes.value.data.map((item) => item.course));
        } else {
          setCourses([]);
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
    }

    loadStudentData();
  }, []);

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
      value: loading ? '...' : `${courses.length} Active`,
      subtitle: courses.length > 0 ? courses.map((c) => c.code).slice(0, 2).join(', ') : 'No active enrollments',
      icon: BookOpen,
      bgIcon: 'bg-indigo-50 text-[#2563eb]',
      cardBg: 'from-white to-indigo-50/30',
      badgeColor: 'bg-indigo-100 text-indigo-700',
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
      bgIcon: 'bg-purple-50 text-purple-600',
      cardBg: 'from-white to-purple-50/30',
      badgeColor: 'bg-purple-100 text-purple-700',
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
      subtitle="Access your registered EnglishGate courses, learning materials, attendance history, and verified tuition receipts."
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/student/courses">
            <button className="bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white text-xs font-bold rounded-full px-5 h-10 shadow-md shadow-blue-500/20 hover:shadow-blue-500/35 hover:scale-[1.01] active:scale-95 transition-all flex items-center gap-2 cursor-pointer">
              <BookOpen className="h-4 w-4" />
              <span>My Enrolled Courses</span>
            </button>
          </Link>
          <Link href="/student/profile">
            <button className="text-xs font-bold text-slate-700 border border-indigo-200/80 bg-white hover:bg-indigo-50/50 rounded-full px-4.5 h-10 transition-all flex items-center gap-2 cursor-pointer shadow-xs">
              <UserCheck className="h-4 w-4 text-[#2563eb]" />
              <span>My Profile</span>
            </button>
          </Link>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Live Class Highlight Banner */}
        {nextMeeting ? (
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#60a5fa] p-6 sm:p-7 text-white shadow-xl shadow-blue-500/15">
            {/* Background decorative soft shapes */}
            <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-white/10 blur-xl pointer-events-none" />
            <div className="absolute -bottom-10 right-1/4 w-36 h-36 rounded-full bg-emerald-300/15 blur-lg pointer-events-none" />

            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400/90 text-emerald-950 font-black text-[11px] shadow-xs">
                    <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
                    NEXT LIVE SESSION
                  </span>
                  <span className="text-xs text-indigo-100 font-semibold bg-white/15 px-3 py-1 rounded-full backdrop-blur-xs">
                    {typeof nextMeeting.courseId === 'object' && nextMeeting.courseId !== null
                      ? (nextMeeting.courseId as any).title
                      : 'Online Course Session'}
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-black tracking-tight">{nextMeeting.topic}</h3>
                <div className="flex flex-wrap items-center gap-4 text-xs text-indigo-100/90 pt-1">
                  <span className="flex items-center gap-1.5 font-medium">
                    <Clock className="h-3.5 w-3.5 text-indigo-200" />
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
                  <span className="font-mono text-xs bg-black/10 px-2.5 py-0.5 rounded-full">
                    Meeting ID: {nextMeeting.zoomMeetingId}
                  </span>
                </div>
              </div>

              {nextMeeting.joinUrl ? (
                <a href={nextMeeting.joinUrl} target="_blank" rel="noopener noreferrer">
                  <button className="bg-white text-[#2563eb] hover:bg-indigo-50 font-black text-xs rounded-full px-6 h-11 shadow-lg shadow-blue-950/20 hover:scale-[1.03] active:scale-95 transition-all flex items-center gap-2 shrink-0 cursor-pointer">
                    <Video className="h-4 w-4 text-[#2563eb]" />
                    <span>Join Live Zoom Session</span>
                  </button>
                </a>
              ) : (
                <Link href="/student/courses">
                  <button className="bg-white text-[#2563eb] hover:bg-indigo-50 font-bold text-xs rounded-full px-5 h-10 shadow-md shrink-0 flex items-center gap-2 cursor-pointer">
                    <BookOpen className="h-4 w-4 text-[#2563eb]" />
                    <span>View Course</span>
                  </button>
                </Link>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-[1.75rem] border border-indigo-100 bg-white p-5 text-xs text-slate-600 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm shadow-blue-500/5">
            <div className="flex items-center gap-3.5">
              <div className="p-3 rounded-2xl bg-indigo-50 text-[#2563eb] shrink-0">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <p className="font-bold text-slate-800 text-sm">Your Learning Hub</p>
                <p className="text-slate-500 mt-0.5">
                  Browse your enrolled courses, download PDF study notes, and view teacher lecture updates.
                </p>
              </div>
            </div>
            <Link href="/student/courses" className="shrink-0">
              <button className="text-xs font-bold text-[#2563eb] border border-indigo-200/90 bg-indigo-50/50 hover:bg-indigo-100/60 rounded-full px-4.5 h-9 transition-all cursor-pointer">
                Browse Courses
              </button>
            </Link>
          </div>
        )}

        {/* Metric Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {studentMetrics.map((m) => {
            const Icon = m.icon;
            return (
              <div
                key={m.title}
                className={`rounded-[1.75rem] border border-indigo-100/70 bg-gradient-to-br ${m.cardBg} p-5 shadow-sm shadow-blue-500/5 hover:shadow-md hover:shadow-blue-500/10 transition-all`}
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

        {/* Enrolled Courses Header & Cards */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">Enrolled Courses & Curriculums</h3>
              <p className="text-xs text-slate-500">Access study materials, modules, and track syllabus progress.</p>
            </div>
            <Link
              href="/student/courses"
              className="text-xs font-bold text-[#2563eb] hover:text-[#1d4ed8] flex items-center gap-1 transition-colors"
            >
              <span>View All Courses</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs font-medium text-slate-400">Loading courses from database...</div>
          ) : courses.length === 0 ? (
            <div className="rounded-[1.75rem] border-2 border-dashed border-indigo-100 bg-white p-12 text-center space-y-2">
              <BookOpen className="h-10 w-10 mx-auto text-indigo-200" />
              <p className="text-sm font-bold text-slate-800">No active course enrollments</p>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                You are not currently enrolled in any academic courses in the database. Contact the administrator to get enrolled.
              </p>
              <div className="pt-2">
                <Link href="/student/courses">
                  <button className="bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white text-xs font-bold rounded-full px-5 h-9 shadow-md shadow-blue-500/20 hover:scale-105 transition-all">
                    Explore Courses
                  </button>
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {courses.map((c, idx) => (
                <div
                  key={c.id || (c as any)._id || c.code || `crs-${idx}`}
                  className="rounded-[1.75rem] border border-indigo-100/70 bg-white p-6 shadow-sm shadow-blue-500/5 hover:shadow-md hover:border-indigo-200 transition-all flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] font-bold text-[#2563eb] bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-100">
                        {c.code}
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
                        {c.deliveryMode}
                      </span>
                    </div>

                    <div>
                      <h4 className="text-base font-extrabold text-slate-900">{c.title}</h4>
                      <p className="text-xs text-slate-500 line-clamp-2 mt-1 leading-relaxed">
                        {c.description}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-indigo-50/40 border border-indigo-100/60 p-3 text-xs flex items-center justify-between">
                      <span className="text-slate-500 font-medium">Duration:</span>
                      <span className="font-bold text-slate-800">
                        {c.duration || (c.durationWeeks ? `${c.durationWeeks} Weeks` : 'Standard Curriculum')}
                      </span>
                    </div>

                    {(c.classDate || c.classTime) && (
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium pt-0.5">
                        {c.classDate && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[#2563eb] border border-indigo-100">
                            <Calendar className="h-3 w-3" />
                            <span>{c.classDate}</span>
                          </span>
                        )}
                        {c.classTime && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700 border border-slate-200">
                            <Clock className="h-3 w-3 text-slate-500" />
                            <span>{c.classTime}</span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="pt-5">
                    <Link href={`/student/courses/${c.id}`} className="w-full block">
                      <button className="w-full bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white text-xs font-bold rounded-full h-10 shadow-md shadow-blue-500/20 hover:shadow-blue-500/35 hover:scale-[1.01] active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer">
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>Enter Course Classroom</span>
                      </button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Payment Receipts in LKR */}
        <div className="rounded-[1.75rem] border border-indigo-100/70 bg-white p-6 shadow-sm shadow-blue-500/5">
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
                  <thead className="bg-indigo-50/40 text-[11px] font-bold text-slate-700 uppercase tracking-wider rounded-xl">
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
                      <tr key={p.id || (p as any)._id || p.receiptNumber || `pay-${idx}`} className="hover:bg-indigo-50/20 transition-colors">
                        <td className="px-5 py-3.5 font-mono font-bold text-slate-900">
                          {p.receiptNumber || (p.id ? p.id.slice(-8).toUpperCase() : (p as any)._id ? String((p as any)._id).slice(-8).toUpperCase() : 'PAYMENT')}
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
                            <button className="h-7 px-3 text-[11px] font-bold text-[#2563eb] border border-indigo-200 rounded-full hover:bg-indigo-50 transition-all cursor-pointer">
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
