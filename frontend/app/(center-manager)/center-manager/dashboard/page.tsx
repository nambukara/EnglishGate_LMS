'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { ProtectedRoute } from '@/components/common/protected-route';
import { formatLKR } from '@/lib/currency';
import { reportsApi, OverviewReportData } from '@/services/reports';
import { paymentsApi, PaymentStats, PaymentRecord } from '@/services/payments';
import { usersApi } from '@/services/users';
import { coursesApi } from '@/services/courses';
import { Course, User } from '@/types';
import { ErrorMessage } from '@/components/common/error-message';
import {
  GraduationCap,
  Users,
  BookOpen,
  CreditCard,
  CalendarCheck,
  ShieldCheck,
  ArrowRight,
  Plus,
  UserPlus,
  ClipboardCheck,
  Calendar,
  Clock,
  ArrowUpRight,
  Building,
  Sparkles,
  Layers,
  AlertCircle,
  FileCheck,
} from 'lucide-react';

function CenterManagerDashboardContent() {
  const [overview, setOverview] = useState<OverviewReportData | null>(null);
  const [stats, setStats] = useState<PaymentStats | null>(null);
  const [recentStudents, setRecentStudents] = useState<User[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [recentPayments, setRecentPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadManagerSummary = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const [overviewRes, statsRes, studentsRes, coursesRes, paymentsRes] =
        await Promise.allSettled([
          reportsApi.getOverview(),
          paymentsApi.getStats(),
          usersApi.getUsers({ role: 'STUDENT', limit: 6, sortBy: 'createdAt', sortOrder: 'desc' }),
          coursesApi.getCourses({ limit: 6 }),
          paymentsApi.getPayments(),
        ]);

      if (overviewRes.status === 'fulfilled' && overviewRes.value?.data) {
        setOverview(overviewRes.value.data);
      }
      if (statsRes.status === 'fulfilled' && statsRes.value?.data) {
        setStats(statsRes.value.data);
      }
      if (studentsRes.status === 'fulfilled' && studentsRes.value?.data) {
        setRecentStudents(studentsRes.value.data);
      }
      if (coursesRes.status === 'fulfilled' && coursesRes.value?.data) {
        setCourses(coursesRes.value.data);
      }
      if (paymentsRes.status === 'fulfilled' && paymentsRes.value?.data) {
        setRecentPayments(paymentsRes.value.data.slice(0, 5));
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to load branch operational summary.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadManagerSummary();
  }, [loadManagerSummary]);

  return (
    <DashboardLayout
      currentRole="CENTER_MANAGER"
      breadcrumbs={[{ label: 'Branch Operations' }]}
      title="Branch Operations Overview"
      subtitle="Operational summary of center student rosters, course curriculums, attendance tracking, and tuition collections."
      isLoading={loading}
      loadingMessage="Loading branch operational summary..."
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/center-manager/attendance">
            <button className="text-xs font-bold text-slate-700 border border-slate-200/90 bg-white hover:bg-blue-50/50 hover:text-[#2563eb] hover:border-blue-200 rounded-full px-4 h-9.5 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs">
              <ClipboardCheck className="h-4 w-4 text-[#2563eb]" />
              <span>Mark Attendance</span>
            </button>
          </Link>
          <Link href="/center-manager/students">
            <button className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold rounded-full px-4.5 h-9.5 shadow-md shadow-blue-500/20 hover:scale-[1.01] active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer">
              <UserPlus className="h-4 w-4" />
              <span>Register Student</span>
            </button>
          </Link>
        </div>
      }
    >
      <div className="space-y-6">
        {errorMessage && <ErrorMessage message={errorMessage} />}

        {/* 5 BRANCH KPI METRIC CARDS */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
          {/* Card 1: Registered Students */}
          <div className="rounded-[1.75rem] border border-slate-200/80 bg-white p-5 shadow-xs flex flex-col justify-between hover:border-blue-200 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Branch Students
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-[#2563eb]">
                <GraduationCap className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-black text-slate-900 tracking-tight">
                {overview?.students.total ?? 0}
              </div>
              <div className="mt-1 text-[11px] text-slate-500 font-medium">
                {overview?.students.physicalRegistrations ?? 0} Physical • {overview?.students.onlineRegistrations ?? 0} Online
              </div>
            </div>
          </div>

          {/* Card 2: Branch Courses */}
          <div className="rounded-[1.75rem] border border-slate-200/80 bg-white p-5 shadow-xs flex flex-col justify-between hover:border-emerald-200 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Active Courses
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <BookOpen className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-black text-slate-900 tracking-tight">
                {overview?.courses.active ?? 0}
              </div>
              <div className="mt-1 text-[11px] text-slate-500 font-medium">
                Curriculum Batches
              </div>
            </div>
          </div>

          {/* Card 3: Tuition Collections */}
          <div className="rounded-[1.75rem] border border-slate-200/80 bg-white p-5 shadow-xs flex flex-col justify-between hover:border-emerald-200 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Collections (LKR)
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <CreditCard className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-lg font-black text-slate-900 tracking-tight font-mono truncate">
                {formatLKR(overview?.finances.totalRevenueLKR ?? 0)}
              </div>
              <div className="mt-1 text-[11px] text-emerald-600 font-medium">
                {overview?.finances.verifiedPaymentCount ?? 0} Verified Receipts
              </div>
            </div>
          </div>

          {/* Card 4: Attendance Rate */}
          <div className="rounded-[1.75rem] border border-slate-200/80 bg-white p-5 shadow-xs flex flex-col justify-between hover:border-sky-200 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Attendance Rate
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                <CalendarCheck className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-black text-slate-900 tracking-tight">
                {overview?.attendance.overallRatePercent ?? 100}%
              </div>
              <div className="mt-1 text-[11px] text-slate-500 font-medium">
                {overview?.attendance.presentRecords ?? 0} Present Marks
              </div>
            </div>
          </div>

          {/* Card 5: Pending Verification */}
          <div className="rounded-[1.75rem] border border-slate-200/80 bg-white p-5 shadow-xs flex flex-col justify-between hover:border-amber-200 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Pending Slips
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <FileCheck className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-black text-slate-900 tracking-tight">
                {stats?.totalPendingCount ?? 0}
              </div>
              <div className="mt-1 text-[11px] text-amber-700 font-medium">
                Awaiting Verification
              </div>
            </div>
          </div>
        </div>

        {/* TWO-COLUMN OPERATIONAL SUMMARY */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: BRANCH STUDENTS & COURSES (8 COLS) */}
          <div className="lg:col-span-8 space-y-6">
            {/* Recent Branch Students Table */}
            <div className="rounded-[2rem] border border-slate-200/80 bg-white p-6 sm:p-7 shadow-xs">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-xl bg-blue-50 text-[#2563eb] flex items-center justify-center">
                    <GraduationCap className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      Recent Student Admissions
                    </h3>
                    <p className="text-xs text-slate-500">
                      Roster of recent students enrolled at this branch center.
                    </p>
                  </div>
                </div>
                <Link
                  href="/center-manager/students"
                  className="text-xs font-bold text-[#2563eb] hover:text-[#1d4ed8] flex items-center gap-1 group"
                >
                  <span>Manage Students</span>
                  <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>

              {recentStudents.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  No student registration records found.
                </div>
              ) : (
                <div className="overflow-x-auto mt-4">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        <th className="pb-3 px-2">Student Name</th>
                        <th className="pb-3 px-2">Student ID</th>
                        <th className="pb-3 px-2">Contact Details</th>
                        <th className="pb-3 px-2">Status</th>
                        <th className="pb-3 px-2 text-right">Admitted</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {recentStudents.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-3 px-2">
                            <div className="flex items-center gap-2.5">
                              <div className="h-8 w-8 rounded-full bg-blue-50 border border-blue-200/80 flex items-center justify-center font-bold text-xs text-[#2563eb] uppercase shrink-0">
                                {s.firstName?.[0] || 'S'}
                              </div>
                              <div className="min-w-0">
                                <div className="font-bold text-slate-900 truncate">
                                  {s.firstName} {s.lastName}
                                </div>
                                <div className="text-[11px] text-slate-500 truncate">
                                  {s.email}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-2 font-mono text-[11px] font-semibold text-[#2563eb]">
                            {s.userCode || '—'}
                          </td>
                          <td className="py-3 px-2 text-[11px] text-slate-600">
                            {s.phoneNumber || '—'}
                          </td>
                          <td className="py-3 px-2">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                              {s.status || 'Active'}
                            </span>
                          </td>
                          <td className="py-3 px-2 text-right text-[11px] text-slate-500">
                            {s.createdAt
                              ? new Date(s.createdAt).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                })
                              : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Branch Courses Roster */}
            <div className="rounded-[2rem] border border-slate-200/80 bg-white p-6 sm:p-7 shadow-xs">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <BookOpen className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      Branch Academic Courses
                    </h3>
                    <p className="text-xs text-slate-500">
                      Class batches, assigned lecturers, and lecture schedules.
                    </p>
                  </div>
                </div>
                <Link
                  href="/center-manager/courses"
                  className="text-xs font-bold text-[#2563eb] hover:text-[#1d4ed8] flex items-center gap-1 group"
                >
                  <span>All Courses</span>
                  <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>

              {courses.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  No courses listed for this center.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                  {courses.map((course) => {
                    const teacherName = course.assignedTeacher
                      ? `${course.assignedTeacher.firstName} ${course.assignedTeacher.lastName}`
                      : 'Lecturer Unassigned';

                    return (
                      <div
                        key={course.id}
                        className="rounded-2xl border border-slate-200/80 p-4 hover:border-blue-200 transition-all flex flex-col justify-between bg-slate-50/30"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[11px] font-bold text-[#2563eb] bg-blue-50 border border-blue-200/80 px-2.5 py-0.5 rounded-full">
                              {course.code}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border uppercase tracking-wider ${
                                course.deliveryMode === 'ONLINE'
                                  ? 'bg-purple-50 text-purple-700 border-purple-200'
                                  : course.deliveryMode === 'HYBRID'
                                    ? 'bg-sky-50 text-sky-700 border-sky-200'
                                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              }`}
                            >
                              {course.deliveryMode || 'Physical'}
                            </span>
                          </div>

                          <h4 className="font-extrabold text-slate-900 text-sm leading-snug line-clamp-1">
                            {course.title}
                          </h4>

                          <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                            <Users className="h-3 w-3 text-slate-400" />
                            <span>{teacherName}</span>
                          </p>

                          {(course.classDate || course.classTime) && (
                            <p className="text-[10px] text-slate-500 flex items-center gap-1">
                              <Calendar className="h-3 w-3 text-[#2563eb]" />
                              <span>{[course.classDate, course.classTime].filter(Boolean).join(' at ')}</span>
                            </p>
                          )}
                        </div>

                        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                          <span className="font-mono font-bold text-slate-900">
                            {formatLKR(course.feeLKR || 0)} <span className="text-[10px] text-slate-400 font-normal">/ mo</span>
                          </span>
                          <Link
                            href={`/center-manager/attendance`}
                            className="text-[11px] font-bold text-[#2563eb] hover:underline flex items-center gap-1"
                          >
                            <span>Attendance</span>
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: TUITION RECEIPTS, QUICK ACTIONS & BRANCH GUIDELINES (4 COLS) */}
          <div className="lg:col-span-4 space-y-6">
            {/* Branch Collections Snapshot */}
            <div className="rounded-[2rem] border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="h-7 w-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <CreditCard className="h-3.5 w-3.5" />
                  </div>
                  <h3 className="font-extrabold text-slate-900 text-sm">
                    Tuition & Receipts
                  </h3>
                </div>
                <Link
                  href="/center-manager/payments"
                  className="text-[11px] font-bold text-[#2563eb] hover:underline flex items-center gap-1"
                >
                  <span>Ledger</span>
                  <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>

              <div className="space-y-3 text-xs">
                <div className="rounded-2xl bg-emerald-50/50 border border-emerald-100 p-4">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 block">
                    Total Collections
                  </span>
                  <div className="text-xl font-black text-emerald-950 font-mono mt-0.5">
                    {formatLKR(overview?.finances.totalRevenueLKR ?? 0)}
                  </div>
                  <div className="text-[11px] text-emerald-700 mt-1">
                    {overview?.finances.verifiedPaymentCount ?? 0} confirmed tuition transactions
                  </div>
                </div>

                <div className="space-y-2 pt-1 text-[11px]">
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">Cash Received at Center:</span>
                    <span className="font-mono font-bold text-slate-800">
                      {formatLKR(stats?.cashCollectedLKR ?? 0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">Direct Bank Transfers:</span>
                    <span className="font-mono font-bold text-slate-800">
                      {formatLKR(stats?.bankTransferLKR ?? 0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5">
                    <span className="text-slate-500">Pending Slips:</span>
                    <span className="font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                      {stats?.totalPendingCount ?? 0} slips
                    </span>
                  </div>
                </div>

                {(stats?.totalPendingCount || 0) > 0 && (
                  <Link href="/center-manager/payments" className="block pt-1">
                    <div className="w-full text-center py-2 px-3 rounded-xl bg-amber-50 hover:bg-amber-100/80 border border-amber-200 text-amber-900 font-bold text-xs transition-colors flex items-center justify-center gap-1.5">
                      <span>Review {stats?.totalPendingCount} Pending Slips</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </div>
                  </Link>
                )}
              </div>
            </div>

            {/* Quick Operations Shortcuts */}
            <div className="rounded-[2rem] border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                <div className="h-7 w-7 rounded-lg bg-blue-50 text-[#2563eb] flex items-center justify-center">
                  <Sparkles className="h-3.5 w-3.5" />
                </div>
                <h3 className="font-extrabold text-slate-900 text-sm">
                  Manager Quick Actions
                </h3>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href="/center-manager/students"
                  className="p-3 rounded-2xl border border-slate-200/80 hover:border-blue-300 hover:bg-blue-50/40 transition-all flex flex-col gap-1.5 group"
                >
                  <Users className="h-4 w-4 text-[#2563eb]" />
                  <span className="text-xs font-bold text-slate-800 group-hover:text-[#2563eb]">
                    Student Roster
                  </span>
                  <span className="text-[10px] text-slate-500">Register & update</span>
                </Link>

                <Link
                  href="/center-manager/attendance"
                  className="p-3 rounded-2xl border border-slate-200/80 hover:border-blue-300 hover:bg-blue-50/40 transition-all flex flex-col gap-1.5 group"
                >
                  <ClipboardCheck className="h-4 w-4 text-emerald-600" />
                  <span className="text-xs font-bold text-slate-800 group-hover:text-emerald-600">
                    Mark Attendance
                  </span>
                  <span className="text-[10px] text-slate-500">Class sessions</span>
                </Link>

                <Link
                  href="/center-manager/payments"
                  className="p-3 rounded-2xl border border-slate-200/80 hover:border-blue-300 hover:bg-blue-50/40 transition-all flex flex-col gap-1.5 group"
                >
                  <CreditCard className="h-4 w-4 text-purple-600" />
                  <span className="text-xs font-bold text-slate-800 group-hover:text-purple-600">
                    Tuition Fees
                  </span>
                  <span className="text-[10px] text-slate-500">Receipts & ledger</span>
                </Link>

                <Link
                  href="/center-manager/courses"
                  className="p-3 rounded-2xl border border-slate-200/80 hover:border-blue-300 hover:bg-blue-50/40 transition-all flex flex-col gap-1.5 group"
                >
                  <BookOpen className="h-4 w-4 text-[#2563eb]" />
                  <span className="text-xs font-bold text-slate-800 group-hover:text-[#2563eb]">
                    Course Batches
                  </span>
                  <span className="text-[10px] text-slate-500">Classrooms</span>
                </Link>
              </div>
            </div>

            {/* Operational Policies Notice */}
            <div className="rounded-[2rem] border border-blue-100 bg-blue-50/40 p-5 text-xs text-slate-700 space-y-2">
              <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                <ShieldCheck className="h-4 w-4 text-[#2563eb]" />
                <span>Center Manager Guidelines</span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                • Verify student bank deposit slips promptly to keep learning portal subscriptions active.
              </p>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                • Students can only pay once per course each billing month.
              </p>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                • Mark physical classroom attendance accurately during each scheduled class.
              </p>
            </div>
          </div>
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
