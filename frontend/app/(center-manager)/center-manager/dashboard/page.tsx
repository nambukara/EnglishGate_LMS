'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatLKR } from '@/lib/currency';
import {
  Users,
  Video,
  CreditCard,
  Clock,
  BookOpen,
  ArrowRight,
  UserPlus,
  ClipboardCheck,
  Calendar,
  Mail,
  Phone,
  Receipt,
  GraduationCap,
  Sparkles,
  CheckCircle2,
  Building,
} from 'lucide-react';
import { ProtectedRoute } from '@/components/common/protected-route';
import { useAuth } from '@/hooks/use-auth';
import { coursesApi } from '@/services/courses';
import { zoomService } from '@/services/zoom';
import { usersApi } from '@/services/users';
import { paymentsApi, PaymentRecord } from '@/services/payments';
import { Course, ZoomMeeting, User } from '@/types';

function CenterManagerDashboardContent() {
  const { user } = useAuth();

  const [courses, setCourses] = useState<Course[]>([]);
  const [meetings, setMeetings] = useState<ZoomMeeting[]>([]);
  const [recentStudents, setRecentStudents] = useState<User[]>([]);
  const [recentPayments, setRecentPayments] = useState<PaymentRecord[]>([]);
  const [studentCount, setStudentCount] = useState<number>(0);
  const [totalPaymentsLKR, setTotalPaymentsLKR] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadCenterData() {
      setLoading(true);
      try {
        const [coursesRes, meetingsRes, studentsRes, paymentsRes] = await Promise.allSettled([
          coursesApi.getCourses({ limit: 10 }),
          zoomService.getMeetings(),
          usersApi.getUsers({ role: 'STUDENT', limit: 5, sortBy: 'createdAt', sortOrder: 'desc' }),
          paymentsApi.getPayments(),
        ]);

        if (coursesRes.status === 'fulfilled' && coursesRes.value?.data) {
          setCourses(coursesRes.value.data);
        }
        if (meetingsRes.status === 'fulfilled' && meetingsRes.value) {
          setMeetings(meetingsRes.value);
        }
        if (studentsRes.status === 'fulfilled') {
          setStudentCount(studentsRes.value.meta?.total || 0);
          setRecentStudents(studentsRes.value.data || []);
        }
        if (paymentsRes.status === 'fulfilled' && paymentsRes.value?.data) {
          const list = paymentsRes.value.data || [];
          const sum = list.reduce((acc, curr) => acc + (curr.amountLKR || 0), 0);
          setTotalPaymentsLKR(sum);
          setRecentPayments(list.slice(0, 5));
        }
      } catch {
        // Handled gracefully
      } finally {
        setLoading(false);
      }
    }

    loadCenterData();
  }, []);

  const centerMetrics = [
    {
      title: 'Registered Students',
      value: loading ? '...' : `${studentCount} Students`,
      subtitle: 'Learner accounts in database',
      icon: GraduationCap,
      bgIcon: 'bg-blue-50 text-[#2563eb]',
      cardBg: 'from-white to-blue-50/30',
      badge: 'Database Roster',
      badgeColor: 'bg-blue-100 text-blue-700',
    },
    {
      title: 'Academic Courses',
      value: loading ? '...' : `${courses.length} Courses`,
      subtitle: 'Curriculum catalog in database',
      icon: BookOpen,
      bgIcon: 'bg-emerald-50 text-emerald-600',
      cardBg: 'from-white to-emerald-50/30',
      badge: 'Branch Catalog',
      badgeColor: 'bg-emerald-100 text-emerald-700',
    },
    {
      title: 'Scheduled Classes',
      value: loading ? '...' : `${meetings.length} Sessions`,
      subtitle: 'Zoom sessions in database',
      icon: Video,
      bgIcon: 'bg-sky-50 text-sky-600',
      cardBg: 'from-white to-sky-50/30',
      badge: 'Live Timetable',
      badgeColor: 'bg-sky-100 text-sky-700',
    },
    {
      title: 'Recorded Collections',
      value: loading ? '...' : formatLKR(totalPaymentsLKR),
      subtitle: 'Tuition verified in database',
      icon: CreditCard,
      bgIcon: 'bg-amber-50 text-amber-600',
      cardBg: 'from-white to-amber-50/30',
      badge: 'Verified Revenue',
      badgeColor: 'bg-amber-100 text-amber-700',
    },
  ];

  return (
    <DashboardLayout
      currentRole="CENTER_MANAGER"
      breadcrumbs={[{ label: 'Branch Hub' }]}
      title={`Welcome back, ${user ? user.firstName : 'Manager'}!`}
      subtitle="Oversee registered student learners, academic courses, live online sessions, and recorded tuition fees directly from the database."
      isLoading={loading}
      loadingMessage="Loading branch metrics & student records..."
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/center-manager/students">
            <button className="bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white text-xs font-bold rounded-full px-5 h-10 shadow-md shadow-blue-500/20 hover:scale-[1.01] active:scale-95 transition-all flex items-center gap-2 cursor-pointer">
              <UserPlus className="h-4 w-4" />
              <span>Register Student</span>
            </button>
          </Link>
          <Link href="/center-manager/attendance">
            <button className="text-xs font-bold text-slate-700 border border-slate-200/90 bg-white hover:bg-blue-50/50 hover:text-[#2563eb] hover:border-blue-200 rounded-full px-4.5 h-10 transition-all flex items-center gap-2 cursor-pointer shadow-xs">
              <ClipboardCheck className="h-4 w-4 text-[#2563eb]" />
              <span>Mark Attendance</span>
            </button>
          </Link>
          <Link href="/center-manager/payments">
            <button className="text-xs font-bold text-slate-700 border border-slate-200/90 bg-white hover:bg-blue-50/50 hover:text-[#2563eb] hover:border-blue-200 rounded-full px-4.5 h-10 transition-all flex items-center gap-2 cursor-pointer shadow-xs">
              <CreditCard className="h-4 w-4 text-[#2563eb]" />
              <span>Tuition &amp; Receipts</span>
            </button>
          </Link>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Branch Hero Highlight Banner (Matching Student Signature Blue Style) */}
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#60a5fa] p-6 sm:p-7 text-white shadow-xl shadow-blue-500/15">
          <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-white/10 blur-xl pointer-events-none" />
          <div className="absolute -bottom-10 right-1/4 w-36 h-36 rounded-full bg-emerald-300/15 blur-lg pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400 text-emerald-950 font-black text-[11px] shadow-xs">
                  <span className="h-2 w-2 rounded-full bg-emerald-950 animate-pulse" />
                  BRANCH OPERATIONS DESK
                </span>
                <span className="text-xs text-blue-100 font-semibold bg-white/15 px-3 py-1 rounded-full backdrop-blur-xs">
                  EnglishGate Admissions &amp; Attendance
                </span>
              </div>
              <h3 className="text-xl sm:text-2xl font-black tracking-tight">
                Daily Student Registration, Class Deliveries &amp; Fee Receipts
              </h3>
              <p className="text-xs text-blue-100/90 max-w-2xl leading-relaxed">
                Seamless real-time synchronization between on-campus student admissions, verified tuition payments, and
                faculty-hosted online Zoom lecture classrooms.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link href="/center-manager/students">
                <button className="bg-white text-[#2563eb] hover:bg-blue-50 font-black text-xs rounded-full px-5 h-10.5 shadow-lg shadow-blue-950/20 hover:scale-105 active:scale-95 transition-all flex items-center gap-2 cursor-pointer">
                  <UserPlus className="h-4 w-4 text-[#2563eb]" />
                  <span>Admit Student</span>
                </button>
              </Link>
              <Link href="/center-manager/payments">
                <button className="bg-white/20 hover:bg-white/30 text-white font-bold text-xs rounded-full px-4.5 h-10.5 backdrop-blur-md transition-all flex items-center gap-2 cursor-pointer">
                  <Receipt className="h-4 w-4" />
                  <span>Payments</span>
                </button>
              </Link>
            </div>
          </div>
        </div>

        {/* 4 KPI Metric Cards (Matching Student Dashboard Style) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {centerMetrics.map((m) => {
            const Icon = m.icon;
            return (
              <div
                key={m.title}
                className="rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white to-slate-50/50 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">{m.title}</span>
                  <div className={`p-2.5 rounded-2xl ${m.bgIcon} shadow-2xs`}>
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
                <div className="mt-4">
                  <p className="text-2xl font-black text-slate-900 tracking-tight">{m.value}</p>
                  <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500">
                    <span className="truncate max-w-[160px]">{m.subtitle}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${m.badgeColor}`}>
                      {m.badge}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Two-Column Grid: Recent Students & Recent Payments */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Card 1: Recent Student Admissions */}
          <div className="rounded-[2rem] border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-[#2563eb]">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Recent Student Registrations</h3>
                  <p className="text-xs text-slate-500">Latest student accounts recorded in database.</p>
                </div>
              </div>
              <Link href="/center-manager/students">
                <button className="text-xs font-bold text-[#2563eb] border border-slate-200/90 bg-white hover:bg-blue-50/50 hover:border-blue-200 rounded-full px-3.5 h-8.5 transition-all flex items-center gap-1 cursor-pointer shadow-xs">
                  <span>View All</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              </Link>
            </div>

            {loading ? (
              <div className="py-10 text-center text-xs text-slate-400">Loading student records...</div>
            ) : recentStudents.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">No students registered yet in database.</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentStudents.map((s, idx) => (
                  <div
                    key={s.id || (s as any)._id || `stu-${idx}`}
                    className="py-3 hover:bg-slate-50/60 rounded-xl px-2 transition-colors flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-full bg-blue-100 text-[#2563eb] font-bold flex items-center justify-center shrink-0 text-xs">
                        {s.firstName?.[0] || 'S'}
                        {s.lastName?.[0] || ''}
                      </div>
                      <div>
                        <span className="font-bold text-slate-900 block">
                          {s.firstName} {s.lastName}
                        </span>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 font-mono mt-0.5">
                          <span className="text-[#2563eb] font-bold">{s.userCode || '-'}</span>
                          <span>•</span>
                          <span>{s.phoneNumber || s.email}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          s.status === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {s.status}
                      </span>
                      <span className="text-[10px] text-slate-400 block mt-1">
                        {s.createdAt ? new Date(s.createdAt).toLocaleDateString('en-GB') : '-'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Card 2: Recent Tuition Payments Recorded */}
          <div className="rounded-[2rem] border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                  <Receipt className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Recent Tuition Payments</h3>
                  <p className="text-xs text-slate-500">Latest payment receipts logged in database.</p>
                </div>
              </div>
              <Link href="/center-manager/payments">
                <button className="text-xs font-bold text-[#2563eb] border border-slate-200/90 bg-white hover:bg-blue-50/50 hover:border-blue-200 rounded-full px-3.5 h-8.5 transition-all flex items-center gap-1 cursor-pointer shadow-xs">
                  <span>View All</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              </Link>
            </div>

            {loading ? (
              <div className="py-10 text-center text-xs text-slate-400">Loading payment ledger...</div>
            ) : recentPayments.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">No payment records logged in database.</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentPayments.map((p, idx) => {
                  const studentObj = typeof p.studentId === 'object' ? p.studentId : null;
                  const studentUser = studentObj?.userId;
                  const studentName = studentUser
                    ? `${studentUser.firstName} ${studentUser.lastName}`
                    : 'Registered Student';

                  return (
                    <div
                      key={p.id || (p as any)._id || `pmt-${idx}`}
                      className="py-3 hover:bg-slate-50/60 rounded-xl px-2 transition-colors flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-mono font-bold text-slate-900 block">
                          {p.receiptNumber || 'RCP-RECORDED'}
                        </span>
                        <span className="text-slate-700 text-[11px] block mt-0.5">{studentName}</span>
                        <span className="text-slate-400 text-[10px] uppercase font-semibold">
                          {p.paymentMethod?.replace(/_/g, ' ') || 'Cash at Counter'}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="font-mono font-bold text-emerald-700 text-sm block">
                          {formatLKR(p.amountLKR || 0)}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-block mt-0.5 ${
                            p.status === 'verified'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                              : 'bg-amber-50 text-amber-700 border border-amber-200/80'
                          }`}
                        >
                          {p.status?.toUpperCase() || 'RECORDED'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Scheduled Zoom Online Classes */}
        <div className="rounded-[2rem] border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-[#2563eb]">
                <Video className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Upcoming Live &amp; Online Classes</h3>
                <p className="text-xs text-slate-500">Live timetable and scheduled video sessions in database.</p>
              </div>
            </div>

            <Link href="/center-manager/classes">
              <button className="text-xs font-bold text-[#2563eb] border border-slate-200/90 bg-white hover:bg-blue-50/50 hover:border-blue-200 rounded-full px-4 h-9 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs">
                <span>Full Timetable</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </Link>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-slate-400">Loading class schedule...</div>
          ) : meetings.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400 space-y-2">
              <Video className="h-10 w-10 mx-auto text-blue-200" />
              <p className="font-bold text-slate-800 text-sm">No scheduled sessions in database</p>
              <p className="text-slate-400 text-xs">Online Zoom classes scheduled by faculty will appear here.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="text-[11px] font-bold text-slate-400 uppercase tracking-wider pb-2 border-b border-slate-100">
                  <tr>
                    <th className="py-3 px-3">Topic &amp; Class</th>
                    <th className="py-3 px-3">Scheduled Start</th>
                    <th className="py-3 px-3">Duration</th>
                    <th className="py-3 px-3">Meeting ID</th>
                    <th className="py-3 px-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {meetings.slice(0, 5).map((m, idx) => {
                    const start = new Date(m.startTime);
                    const isLive = m.status === 'LIVE';

                    return (
                      <tr
                        key={m.id || (m as any)._id || m.zoomMeetingId || `zm-${idx}`}
                        className="hover:bg-slate-50/60 transition-colors"
                      >
                        <td className="py-3 px-3">
                          <span className="font-bold text-slate-900 block">{m.topic}</span>
                          <span className="text-[11px] text-[#2563eb] font-semibold">
                            {typeof m.courseId === 'object' && m.courseId !== null
                              ? (m.courseId as any).title
                              : 'Course Session'}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-900">
                          <div className="flex items-center gap-1.5 text-xs text-slate-700">
                            <Calendar className="h-3.5 w-3.5 text-slate-400" />
                            <span>
                              {start.toLocaleDateString('en-US', {
                                weekday: 'short',
                                month: 'short',
                                day: 'numeric',
                                timeZone: 'Asia/Colombo',
                              })}{' '}
                              at{' '}
                              {start.toLocaleTimeString('en-US', {
                                hour: '2-digit',
                                minute: '2-digit',
                                timeZone: 'Asia/Colombo',
                              })}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-700">{m.durationMinutes} mins</td>
                        <td className="py-3 px-3 font-mono text-slate-600">{m.zoomMeetingId}</td>
                        <td className="py-3 px-3 text-right">
                          <span
                            className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                              isLive
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80 animate-pulse'
                                : m.status === 'SCHEDULED'
                                ? 'bg-blue-50 text-[#2563eb] border border-blue-200/80'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {m.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Academic Courses Catalog */}
        <div className="rounded-[2rem] border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-[#2563eb]">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Institute Academic Offerings</h3>
                <p className="text-xs text-slate-500">Course curriculum allocations recorded in database.</p>
              </div>
            </div>

            <Link href="/center-manager/courses">
              <button className="text-xs font-bold text-[#2563eb] border border-slate-200/90 bg-white hover:bg-blue-50/50 hover:border-blue-200 rounded-full px-4 h-9 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs">
                <span>View Full Catalog</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </Link>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-slate-400">Loading branch course allocations...</div>
          ) : courses.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400 space-y-2">
              <BookOpen className="h-10 w-10 mx-auto text-blue-200" />
              <p className="font-bold text-slate-800 text-sm">No courses in database yet</p>
              <p className="text-slate-400 text-xs">
                Once administrator publishes courses in the system, they will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="text-[11px] font-bold text-slate-400 uppercase tracking-wider pb-2 border-b border-slate-100">
                  <tr>
                    <th className="py-3 px-3">Course Code &amp; Title</th>
                    <th className="py-3 px-3">Delivery Mode</th>
                    <th className="py-3 px-3">Duration</th>
                    <th className="py-3 px-3">Tuition Fee (LKR)</th>
                    <th className="py-3 px-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {courses.map((b, idx) => (
                    <tr
                      key={b.id || (b as any)._id || b.code || `crs-${idx}`}
                      className="hover:bg-slate-50/60 transition-colors"
                    >
                      <td className="py-3 px-3">
                        <span className="font-mono text-[10px] font-bold text-[#2563eb] bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200/60 inline-block mb-1">
                          {b.code}
                        </span>
                        <span className="font-bold text-slate-900 block">{b.title}</span>
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-800">{b.deliveryMode}</td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5 text-slate-500">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          <span>{b.duration || 'Semester'}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-bold text-slate-900 font-mono">{formatLKR(b.feeLKR || 0)}</td>
                      <td className="py-3 px-3 text-right">
                        <span
                          className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                            b.status === 'ACTIVE'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {b.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

export default function CenterManagerDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={['CENTER_MANAGER', 'ADMIN']}>
      <CenterManagerDashboardContent />
    </ProtectedRoute>
  );
}
