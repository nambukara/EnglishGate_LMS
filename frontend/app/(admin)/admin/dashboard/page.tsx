'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { ProtectedRoute } from '@/components/common/protected-route';
import { formatLKR } from '@/lib/currency';
import { reportsApi, OverviewReportData } from '@/services/reports';
import { paymentsApi, PaymentStats } from '@/services/payments';
import { usersApi } from '@/services/users';
import { coursesApi } from '@/services/courses';
import { apiService } from '@/services/api';
import { zoomService } from '@/services/zoom';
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
  FileText,
  Video,
  Activity,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  Building,
  Sparkles,
  Layers,
} from 'lucide-react';

function AdminDashboardContent() {
  const [overview, setOverview] = useState<OverviewReportData | null>(null);
  const [stats, setStats] = useState<PaymentStats | null>(null);
  const [recentUsers, setRecentUsers] = useState<User[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [facultyCount, setFacultyCount] = useState<number>(0);
  const [systemHealth, setSystemHealth] = useState<{
    api: string;
    apiOk: boolean;
    db: string;
    dbOk: boolean;
    zoom: string;
    zoomOk: boolean;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadLmsSummary = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const [overviewRes, statsRes, usersRes, teachersRes, coursesRes, healthRes, dbHealthRes, zoomStatusRes] =
        await Promise.allSettled([
          reportsApi.getOverview(),
          paymentsApi.getStats(),
          usersApi.getUsers({ limit: 6, sortBy: 'createdAt', sortOrder: 'desc' }),
          usersApi.getUsers({ role: 'TEACHER', limit: 1 }),
          coursesApi.getCourses({ limit: 6 }),
          apiService.getSystemHealth(),
          apiService.getDatabaseHealth(),
          zoomService.getIntegrationStatus(),
        ]);

      if (overviewRes.status === 'fulfilled' && overviewRes.value?.data) {
        setOverview(overviewRes.value.data);
      } else if (overviewRes.status === 'rejected') {
        setErrorMessage('Some dashboard metrics could not be loaded from the database. Please retry.');
      }
      if (statsRes.status === 'fulfilled' && statsRes.value?.data) {
        setStats(statsRes.value.data);
      }
      if (usersRes.status === 'fulfilled' && usersRes.value?.data) {
        setRecentUsers(usersRes.value.data);
      }
      if (teachersRes.status === 'fulfilled' && (teachersRes.value as any)?.meta?.total !== undefined) {
        setFacultyCount((teachersRes.value as any).meta.total);
      } else if (teachersRes.status === 'fulfilled' && teachersRes.value?.data) {
        setFacultyCount(teachersRes.value.data.length);
      }
      if (coursesRes.status === 'fulfilled' && coursesRes.value?.data) {
        setCourses(coursesRes.value.data);
      }

      const apiOk = healthRes.status === 'fulfilled' && healthRes.value?.data?.status === 'ok';
      const dbStatusRaw =
        dbHealthRes.status === 'fulfilled' && dbHealthRes.value?.data?.status
          ? dbHealthRes.value.data.status
          : 'disconnected';
      const dbOk = dbStatusRaw === 'connected';
      const zoomStatusRaw =
        zoomStatusRes.status === 'fulfilled' && zoomStatusRes.value?.status
          ? zoomStatusRes.value.status
          : 'UNAVAILABLE';
      const zoomOk = zoomStatusRaw === 'CONNECTED';

      setSystemHealth({
        api: apiOk ? 'Operational' : 'Unavailable',
        apiOk,
        db: dbOk ? 'Connected' : dbStatusRaw,
        dbOk,
        zoom: zoomStatusRaw.replace(/_/g, ' '),
        zoomOk,
      });
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to load LMS summary data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLmsSummary();
  }, [loadLmsSummary]);

  return (
    <DashboardLayout
      currentRole="ADMIN"
      breadcrumbs={[{ label: 'Institutional Summary' }]}
      title="Institutional LMS Overview"
      subtitle="Comprehensive operational summary of students, faculty, academic courses, tuition finances, and system operations."
      isLoading={loading}
      loadingMessage="Loading institutional LMS summary..."
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/admin/users/create">
            <button className="text-xs font-bold text-slate-700 border border-slate-200/90 bg-white hover:bg-blue-50/50 hover:text-[#2563eb] hover:border-blue-200 rounded-full px-4 h-9.5 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs">
              <UserPlus className="h-3.5 w-3.5 text-[#2563eb]" />
              <span>Add User</span>
            </button>
          </Link>
          <Link href="/admin/courses/create">
            <button className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold rounded-full px-4.5 h-9.5 shadow-md shadow-blue-500/20 hover:scale-[1.01] active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer">
              <Plus className="h-4 w-4" />
              <span>Create Course</span>
            </button>
          </Link>
        </div>
      }
    >
      <div className="space-y-6">
        {errorMessage && <ErrorMessage message={errorMessage} />}

        {/* 6 HIGH-LEVEL KPI METRIC CARDS */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
          {/* Card 1: Students */}
          <div className="rounded-[1.75rem] border border-slate-200/80 bg-white p-5 shadow-xs flex flex-col justify-between hover:border-blue-200 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Students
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
                {overview?.students.onlineRegistrations ?? 0} Online • {overview?.students.physicalRegistrations ?? 0} Physical
              </div>
            </div>
          </div>

          {/* Card 2: Faculty */}
          <div className="rounded-[1.75rem] border border-slate-200/80 bg-white p-5 shadow-xs flex flex-col justify-between hover:border-purple-200 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Faculty
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                <Users className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-black text-slate-900 tracking-tight">
                {facultyCount || 0}
              </div>
              <div className="mt-1 text-[11px] text-purple-600 font-medium">
                Assigned Lecturers
              </div>
            </div>
          </div>

          {/* Card 3: Courses */}
          <div className="rounded-[1.75rem] border border-slate-200/80 bg-white p-5 shadow-xs flex flex-col justify-between hover:border-emerald-200 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Courses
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
                Of {overview?.courses.total ?? 0} Total Curriculums
              </div>
            </div>
          </div>

          {/* Card 4: Revenue */}
          <div className="rounded-[1.75rem] border border-slate-200/80 bg-white p-5 shadow-xs flex flex-col justify-between hover:border-emerald-200 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Tuition Revenue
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

          {/* Card 5: Attendance */}
          <div className="rounded-[1.75rem] border border-slate-200/80 bg-white p-5 shadow-xs flex flex-col justify-between hover:border-sky-200 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Attendance
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                <CalendarCheck className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-black text-slate-900 tracking-tight">
                {overview?.attendance?.totalSessionsMarked
                  ? `${overview.attendance.overallRatePercent}%`
                  : '—'}
              </div>
              <div className="mt-1 text-[11px] text-slate-500 font-medium">
                {overview?.attendance.presentRecords ?? 0} Present Records
              </div>
            </div>
          </div>

          {/* Card 6: Subscriptions */}
          <div className="rounded-[1.75rem] border border-slate-200/80 bg-white p-5 shadow-xs flex flex-col justify-between hover:border-amber-200 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Subscriptions
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <ShieldCheck className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-black text-slate-900 tracking-tight">
                {overview?.subscriptions.activeCount ?? 0}
              </div>
              <div className="mt-1 text-[11px] text-amber-700 font-medium">
                Active Monthly Passes
              </div>
            </div>
          </div>
        </div>

        {/* TWO-COLUMN EXECUTIVE SUMMARY */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: RECENT USERS & ACTIVE COURSES (7 or 8 COLS) */}
          <div className="lg:col-span-8 space-y-6">
            {/* Recent Registrations Table */}
            <div className="rounded-[2rem] border border-slate-200/80 bg-white p-6 sm:p-7 shadow-xs">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-xl bg-blue-50 text-[#2563eb] flex items-center justify-center">
                    <Users className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      Recent User Registrations
                    </h3>
                    <p className="text-xs text-slate-500">
                      Latest students, faculty, and center managers registered on the platform.
                    </p>
                  </div>
                </div>
                <Link
                  href="/admin/users"
                  className="text-xs font-bold text-[#2563eb] hover:text-[#1d4ed8] flex items-center gap-1 group"
                >
                  <span>View All Users</span>
                  <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>

              {recentUsers.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  No user registration records found.
                </div>
              ) : (
                <div className="overflow-x-auto mt-4">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        <th className="pb-3 px-2">User Details</th>
                        <th className="pb-3 px-2">Role</th>
                        <th className="pb-3 px-2">User Code</th>
                        <th className="pb-3 px-2">Status</th>
                        <th className="pb-3 px-2 text-right">Joined</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {recentUsers.map((u) => {
                        const roleColor =
                          u.role === 'ADMIN'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : u.role === 'CENTER_MANAGER'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : u.role === 'TEACHER'
                                ? 'bg-purple-50 text-purple-700 border-purple-200'
                                : 'bg-blue-50 text-[#2563eb] border-blue-200';

                        return (
                          <tr key={u.id} className="hover:bg-slate-50/60 transition-colors">
                            <td className="py-3 px-2">
                              <div className="flex items-center gap-2.5">
                                <div className="h-8 w-8 rounded-full bg-slate-100 border border-slate-200/80 flex items-center justify-center font-bold text-xs text-slate-700 uppercase shrink-0">
                                  {u.firstName?.[0] || 'U'}
                                </div>
                                <div className="min-w-0">
                                  <div className="font-bold text-slate-900 truncate">
                                    {u.firstName} {u.lastName}
                                  </div>
                                  <div className="text-[11px] text-slate-500 truncate">
                                    {u.email}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-2">
                              <span
                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${roleColor}`}
                              >
                                {u.role?.replace('_', ' ')}
                              </span>
                            </td>
                            <td className="py-3 px-2 font-mono text-[11px] font-semibold text-slate-700">
                              {u.userCode || '—'}
                            </td>
                            <td className="py-3 px-2">
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                {u.status || 'Active'}
                              </span>
                            </td>
                            <td className="py-3 px-2 text-right text-[11px] text-slate-500">
                              {u.createdAt
                                ? new Date(u.createdAt).toLocaleDateString('en-US', {
                                    month: 'short',
                                    day: 'numeric',
                                  })
                                : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Academic Courses Overview */}
            <div className="rounded-[2rem] border border-slate-200/80 bg-white p-6 sm:p-7 shadow-xs">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <BookOpen className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      Institutional Courses Catalog
                    </h3>
                    <p className="text-xs text-slate-500">
                      Curriculum courses, lecture teachers, and tuition pricing.
                    </p>
                  </div>
                </div>
                <Link
                  href="/admin/courses"
                  className="text-xs font-bold text-[#2563eb] hover:text-[#1d4ed8] flex items-center gap-1 group"
                >
                  <span>All Courses</span>
                  <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>

              {courses.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  No courses registered in the system.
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
                        </div>

                        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                          <span className="font-mono font-bold text-slate-900">
                            {formatLKR(course.feeLKR || 0)} <span className="text-[10px] text-slate-400 font-normal">/ mo</span>
                          </span>
                          <Link
                            href={`/admin/courses/${course.id}`}
                            className="text-[11px] font-bold text-[#2563eb] hover:underline"
                          >
                            Details →
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: FINANCIAL SNAPSHOT, SYSTEM HEALTH & QUICK ACTIONS (4 COLS) */}
          <div className="lg:col-span-4 space-y-6">
            {/* Tuition Revenue Breakdown */}
            <div className="rounded-[2rem] border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="h-7 w-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <CreditCard className="h-3.5 w-3.5" />
                  </div>
                  <h3 className="font-extrabold text-slate-900 text-sm">
                    Tuition & Collections
                  </h3>
                </div>
                <Link
                  href="/admin/payments"
                  className="text-[11px] font-bold text-[#2563eb] hover:underline flex items-center gap-1"
                >
                  <span>Ledger</span>
                  <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>

              <div className="space-y-3 text-xs">
                <div className="rounded-2xl bg-emerald-50/50 border border-emerald-100 p-4">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 block">
                    Verified Revenue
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
                    <span className="text-slate-500">Cash at Centers:</span>
                    <span className="font-mono font-bold text-slate-800">
                      {formatLKR(stats?.cashCollectedLKR ?? 0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">Bank Transfers:</span>
                    <span className="font-mono font-bold text-slate-800">
                      {formatLKR(stats?.bankTransferLKR ?? 0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5">
                    <span className="text-slate-500">Pending Verification:</span>
                    <span className="font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                      {stats?.totalPendingCount ?? 0} slips
                    </span>
                  </div>
                </div>

                {(stats?.totalPendingCount || 0) > 0 && (
                  <Link href="/admin/payments" className="block pt-1">
                    <div className="w-full text-center py-2 px-3 rounded-xl bg-amber-50 hover:bg-amber-100/80 border border-amber-200 text-amber-900 font-bold text-xs transition-colors flex items-center justify-center gap-1.5">
                      <span>Review {stats?.totalPendingCount} Pending Slips</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </div>
                  </Link>
                )}
              </div>
            </div>

            {/* Quick Management Actions */}
            <div className="rounded-[2rem] border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                <div className="h-7 w-7 rounded-lg bg-blue-50 text-[#2563eb] flex items-center justify-center">
                  <Sparkles className="h-3.5 w-3.5" />
                </div>
                <h3 className="font-extrabold text-slate-900 text-sm">
                  Quick Administration
                </h3>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href="/admin/users"
                  className="p-3 rounded-2xl border border-slate-200/80 hover:border-blue-300 hover:bg-blue-50/40 transition-all flex flex-col gap-1.5 group"
                >
                  <Users className="h-4 w-4 text-[#2563eb]" />
                  <span className="text-xs font-bold text-slate-800 group-hover:text-[#2563eb]">
                    User Roster
                  </span>
                  <span className="text-[10px] text-slate-500">Manage accounts</span>
                </Link>

                <Link
                  href="/admin/courses"
                  className="p-3 rounded-2xl border border-slate-200/80 hover:border-blue-300 hover:bg-blue-50/40 transition-all flex flex-col gap-1.5 group"
                >
                  <BookOpen className="h-4 w-4 text-[#2563eb]" />
                  <span className="text-xs font-bold text-slate-800 group-hover:text-[#2563eb]">
                    Curriculums
                  </span>
                  <span className="text-[10px] text-slate-500">Modules & fees</span>
                </Link>

                <Link
                  href="/admin/zoom"
                  className="p-3 rounded-2xl border border-slate-200/80 hover:border-blue-300 hover:bg-blue-50/40 transition-all flex flex-col gap-1.5 group"
                >
                  <Video className="h-4 w-4 text-purple-600" />
                  <span className="text-xs font-bold text-slate-800 group-hover:text-purple-600">
                    Zoom Live
                  </span>
                  <span className="text-[10px] text-slate-500">Classrooms</span>
                </Link>

                <Link
                  href="/admin/attendance"
                  className="p-3 rounded-2xl border border-slate-200/80 hover:border-blue-300 hover:bg-blue-50/40 transition-all flex flex-col gap-1.5 group"
                >
                  <CalendarCheck className="h-4 w-4 text-emerald-600" />
                  <span className="text-xs font-bold text-slate-800 group-hover:text-emerald-600">
                    Attendance
                  </span>
                  <span className="text-[10px] text-slate-500">Sessions & logs</span>
                </Link>
              </div>
            </div>

            {/* System Infrastructure Health */}
            <div className="rounded-[2rem] border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                <div className="h-7 w-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Activity className="h-3.5 w-3.5" />
                </div>
                <h3 className="font-extrabold text-slate-900 text-sm">
                  System Health & Services
                </h3>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="flex items-center gap-2 font-medium text-slate-700">
                    <CheckCircle2 className={`h-4 w-4 ${systemHealth?.apiOk ? 'text-emerald-500' : 'text-rose-500'}`} />
                    <span>LMS Core API</span>
                  </div>
                  <span className={`font-bold text-[11px] uppercase ${systemHealth?.apiOk ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {systemHealth?.api || 'Checking...'}
                  </span>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="flex items-center gap-2 font-medium text-slate-700">
                    <CheckCircle2 className={`h-4 w-4 ${systemHealth?.dbOk ? 'text-emerald-500' : 'text-rose-500'}`} />
                    <span>MongoDB Database</span>
                  </div>
                  <span className={`font-bold text-[11px] uppercase ${systemHealth?.dbOk ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {systemHealth?.db || 'Checking...'}
                  </span>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="flex items-center gap-2 font-medium text-slate-700">
                    <CheckCircle2 className={`h-4 w-4 ${systemHealth?.zoomOk ? 'text-emerald-500' : 'text-amber-500'}`} />
                    <span>Zoom Video Bridge</span>
                  </div>
                  <span className={`font-bold text-[11px] uppercase ${systemHealth?.zoomOk ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {systemHealth?.zoom || 'Checking...'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

export default function AdminDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={['ADMIN']}>
      <AdminDashboardContent />
    </ProtectedRoute>
  );
}
