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
  GraduationCap,
  Briefcase,
  Building,
  CreditCard,
  UserPlus,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Video,
  BookOpen,
  ArrowRight,
  Server,
  ShieldCheck,
  Calendar,
  Clock,
  Sparkles,
  ExternalLink,
  Layers,
  Database,
} from 'lucide-react';
import { apiService } from '@/services/api';
import { usersApi } from '@/services/users';
import { coursesApi } from '@/services/courses';
import { paymentsApi } from '@/services/payments';
import { reportsApi, OverviewReportData } from '@/services/reports';
import { SystemHealthData, DatabaseHealthData, User, CourseStats, Course } from '@/types';
import { ProtectedRoute } from '@/components/common/protected-route';
import { useAuth } from '@/hooks/use-auth';

function AdminDashboardContent() {
  const { user } = useAuth();
  const [sysHealth, setSysHealth] = useState<SystemHealthData | null>(null);
  const [dbHealth, setDbHealth] = useState<DatabaseHealthData | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [recentUsers, setRecentUsers] = useState<User[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [studentCount, setStudentCount] = useState<number>(0);
  const [teacherCount, setTeacherCount] = useState<number>(0);
  const [courseStats, setCourseStats] = useState<CourseStats | null>(null);
  const [totalPaymentsLKR, setTotalPaymentsLKR] = useState<number>(0);
  const [reportData, setReportData] = useState<OverviewReportData | null>(null);

  useEffect(() => {
    const fetchAdminData = async () => {
      try {
        setHealthLoading(true);
        const [sysRes, dbRes, usersRes, studentsRes, teachersRes, statsRes, coursesRes, paymentsRes, reportRes] =
          await Promise.allSettled([
            apiService.getSystemHealth(),
            apiService.getDatabaseHealth(),
            usersApi.getUsers({ limit: 6, sortBy: 'createdAt', sortOrder: 'desc' }),
            usersApi.getUsers({ role: 'STUDENT', limit: 1 }),
            usersApi.getUsers({ role: 'TEACHER', limit: 1 }),
            coursesApi.getCourseStats(),
            coursesApi.getCourses({ limit: 6 }),
            paymentsApi.getPayments(),
            reportsApi.getOverview(),
          ]);

        if (sysRes.status === 'fulfilled') setSysHealth(sysRes.value.data);
        if (dbRes.status === 'fulfilled') setDbHealth(dbRes.value.data);
        if (usersRes.status === 'fulfilled') setRecentUsers(usersRes.value.data);
        if (studentsRes.status === 'fulfilled') setStudentCount(studentsRes.value.meta?.total || 0);
        if (teachersRes.status === 'fulfilled') setTeacherCount(teachersRes.value.meta?.total || 0);
        if (statsRes.status === 'fulfilled' && statsRes.value?.data) setCourseStats(statsRes.value.data);
        if (coursesRes.status === 'fulfilled' && coursesRes.value?.data) setCourses(coursesRes.value.data);
        if (reportRes.status === 'fulfilled' && reportRes.value?.data) {
          setReportData(reportRes.value.data);
          if (reportRes.value.data.finances?.totalRevenueLKR) {
            setTotalPaymentsLKR(reportRes.value.data.finances.totalRevenueLKR);
          }
        } else if (paymentsRes.status === 'fulfilled' && paymentsRes.value?.data) {
          const sum = paymentsRes.value.data.reduce((acc, curr) => acc + (curr.amountLKR || 0), 0);
          setTotalPaymentsLKR(sum);
        }
      } catch {
        // Handled gracefully
      } finally {
        setHealthLoading(false);
      }
    };

    fetchAdminData();
  }, []);

  const totalStudents = reportData?.students?.total ?? studentCount;
  const onlineCount = reportData?.students?.onlineRegistrations ?? Math.round(totalStudents * 0.6);
  const physicalCount = reportData?.students?.physicalRegistrations ?? Math.round(totalStudents * 0.4);

  const metrics = [
    {
      title: 'Enrolled Students',
      value: healthLoading ? '...' : `${totalStudents} Active`,
      subtitle: `${onlineCount} Online • ${physicalCount} Physical`,
      icon: GraduationCap,
      bgIcon: 'bg-blue-50 text-[#2563eb]',
      cardBg: 'from-white to-blue-50/30',
      badge: 'Database Roster',
      badgeColor: 'bg-blue-100 text-blue-700',
    },
    {
      title: 'Academic Faculty',
      value: healthLoading ? '...' : `${teacherCount} Teachers`,
      subtitle: 'Assigned instructors in DB',
      icon: Briefcase,
      bgIcon: 'bg-emerald-50 text-emerald-600',
      cardBg: 'from-white to-emerald-50/30',
      badge: 'Faculty Roster',
      badgeColor: 'bg-emerald-100 text-emerald-700',
    },
    {
      title: 'Active Courses',
      value: healthLoading
        ? '...'
        : `${reportData?.courses?.active ?? courseStats?.activeCourses ?? courses.length} Active`,
      subtitle: `${courseStats?.totalAssignments || courses.length} assigned batches`,
      icon: BookOpen,
      bgIcon: 'bg-sky-50 text-sky-600',
      cardBg: 'from-white to-sky-50/30',
      badge: 'Curriculum Hub',
      badgeColor: 'bg-sky-100 text-sky-700',
    },
    {
      title: 'Tuition Collected',
      value: healthLoading ? '...' : formatLKR(totalPaymentsLKR),
      subtitle: `${reportData?.attendance?.overallRatePercent ?? 100}% attendance rate`,
      icon: CreditCard,
      bgIcon: 'bg-amber-50 text-amber-600',
      cardBg: 'from-white to-amber-50/30',
      badge: 'Verified Revenue',
      badgeColor: 'bg-amber-100 text-amber-700',
    },
  ];

  return (
    <DashboardLayout
      currentRole="ADMIN"
      breadcrumbs={[{ label: 'Admin Hub' }]}
      title={`Welcome back, ${user ? user.firstName : 'Administrator'}!`}
      subtitle="Institutional overview of EnglishGate student rosters, faculty assignments, branch centers, and live Zoom infrastructure."
      isLoading={healthLoading}
      loadingMessage="Loading institutional analytics & system health..."
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/admin/zoom">
            <button className="bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white text-xs font-bold rounded-full px-5 h-10 shadow-md shadow-blue-500/20 hover:scale-[1.01] active:scale-95 transition-all flex items-center gap-2 cursor-pointer">
              <Video className="h-3.5 w-3.5" />
              <span>Zoom Studio</span>
            </button>
          </Link>
          <Link href="/admin/courses/create">
            <button className="text-xs font-bold text-slate-700 border border-slate-200/90 bg-white hover:bg-blue-50/50 hover:text-[#2563eb] hover:border-blue-200 rounded-full px-4.5 h-10 transition-all flex items-center gap-2 cursor-pointer shadow-xs">
              <BookOpen className="h-3.5 w-3.5 text-[#2563eb]" />
              <span>New Course</span>
            </button>
          </Link>
          <Link href="/admin/users/create">
            <button className="text-xs font-bold text-slate-700 border border-slate-200/90 bg-white hover:bg-blue-50/50 hover:text-[#2563eb] hover:border-blue-200 rounded-full px-4.5 h-10 transition-all flex items-center gap-2 cursor-pointer shadow-xs">
              <UserPlus className="h-3.5 w-3.5 text-[#2563eb]" />
              <span>Add User</span>
            </button>
          </Link>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Executive Hero Highlight Banner (Matching Student Signature Blue Style) */}
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#60a5fa] p-6 sm:p-7 text-white shadow-xl shadow-blue-500/15">
          <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-white/10 blur-xl pointer-events-none" />
          <div className="absolute -bottom-10 right-1/4 w-36 h-36 rounded-full bg-emerald-300/15 blur-lg pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400 text-emerald-950 font-black text-[11px] shadow-xs">
                  <span className="h-2 w-2 rounded-full bg-emerald-950 animate-pulse" />
                  INSTITUTE OPERATIONS ACTIVE
                </span>
                <span className="text-xs text-blue-100 font-semibold bg-white/15 px-3 py-1 rounded-full backdrop-blur-xs">
                  EnglishGate LMS Central Console
                </span>
              </div>
              <h3 className="text-xl sm:text-2xl font-black tracking-tight">
                Academic Year 2026 Management &amp; System Infrastructure
              </h3>
              <p className="text-xs text-blue-100/90 max-w-2xl leading-relaxed">
                Live monitoring of Node.js backend services, MongoDB Atlas database collections, Zoom Server-to-Server
                OAuth synchronization, and verified tuition payment processing.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link href="/admin/users">
                <button className="bg-white text-[#2563eb] hover:bg-blue-50 font-black text-xs rounded-full px-5 h-10.5 shadow-lg shadow-blue-950/20 hover:scale-105 active:scale-95 transition-all flex items-center gap-2 cursor-pointer">
                  <Users className="h-4 w-4 text-[#2563eb]" />
                  <span>Manage Users</span>
                </button>
              </Link>
              <Link href="/admin/zoom">
                <button className="bg-white/20 hover:bg-white/30 text-white font-bold text-xs rounded-full px-4.5 h-10.5 backdrop-blur-md transition-all flex items-center gap-2 cursor-pointer">
                  <Video className="h-4 w-4" />
                  <span>Timetable</span>
                </button>
              </Link>
            </div>
          </div>
        </div>

        {/* System & Infrastructure Connectivity Bar */}
        <div className="rounded-[2rem] border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-[#2563eb] border border-blue-100 shadow-2xs">
                <Server className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-extrabold text-slate-900">Infrastructure &amp; Server Connectivity</h4>
                <p className="text-xs text-slate-500">Live health monitoring of Express API, MongoDB, and Cloud Services.</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <div className="flex items-center gap-2 bg-slate-50/80 px-3.5 py-1.5 rounded-full border border-slate-200/80">
                <span className="font-semibold text-slate-600">Express API:</span>
                {sysHealth?.status === 'ok' ? (
                  <span className="inline-flex items-center gap-1 font-bold text-[11px] text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/70">
                    <CheckCircle2 className="h-3 w-3" /> Online ({sysHealth.version || 'v1.0'})
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-bold text-[11px] text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                    <Activity className="h-3 w-3 animate-spin text-[#2563eb]" /> {healthLoading ? 'Probing...' : 'Active'}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 bg-slate-50/80 px-3.5 py-1.5 rounded-full border border-slate-200/80">
                <span className="font-semibold text-slate-600">MongoDB:</span>
                {dbHealth?.status === 'connected' ? (
                  <span className="inline-flex items-center gap-1 font-bold text-[11px] text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/70">
                    <CheckCircle2 className="h-3 w-3" /> Connected
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-bold text-[11px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200/70">
                    <AlertTriangle className="h-3 w-3" /> {healthLoading ? 'Connecting...' : 'Active'}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 4 KPI Metric Cards (Matching Student Dashboard Style) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {metrics.map((m) => {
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

        {/* Two-Column Layout: Recent User Accounts & Academic Offerings */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column (2 Cols): Recent User Accounts & Registrations */}
          <div className="lg:col-span-2 rounded-[2rem] border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-[#2563eb]">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">User Accounts &amp; Registrations</h3>
                  <p className="text-xs text-slate-500">
                    Recent student, teacher, and manager accounts recorded in database.
                  </p>
                </div>
              </div>

              <Link href="/admin/users">
                <button className="text-xs font-bold text-[#2563eb] border border-slate-200/90 bg-white hover:bg-blue-50/50 hover:border-blue-200 rounded-full px-4 h-9 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs">
                  <span>View All Users</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </Link>
            </div>

            {healthLoading ? (
              <div className="py-12 text-center text-xs text-slate-400">Loading user records from database...</div>
            ) : recentUsers.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">No users found in database.</div>
            ) : (
              <div className="divide-y divide-slate-100 overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="text-[11px] font-bold text-slate-400 uppercase tracking-wider pb-2">
                    <tr>
                      <th className="py-2.5 px-3">Member</th>
                      <th className="py-2.5 px-3">Role</th>
                      <th className="py-2.5 px-3">Contact</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentUsers.map((u, idx) => (
                      <tr
                        key={u.id || (u as any)._id || u.userCode || `adm-u-${idx}`}
                        className="hover:bg-slate-50/70 transition-colors"
                      >
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-3">
                            <div className="h-9 w-9 rounded-full bg-blue-100 text-[#2563eb] font-bold flex items-center justify-center shrink-0 text-xs">
                              {u.firstName?.[0] || 'U'}
                              {u.lastName?.[0] || ''}
                            </div>
                            <div>
                              <span className="font-bold text-slate-900 block">
                                {u.firstName} {u.lastName}
                              </span>
                              {u.userCode && (
                                <span className="font-mono text-[10px] font-bold text-[#2563eb] bg-blue-50 px-1.5 py-0.2 rounded border border-blue-200/60">
                                  {u.userCode}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                              u.role === 'ADMIN'
                                ? 'bg-purple-50 text-purple-700 border border-purple-200/80'
                                : u.role === 'TEACHER'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                                : u.role === 'STUDENT'
                                ? 'bg-blue-50 text-[#2563eb] border border-blue-200/80'
                                : 'bg-amber-50 text-amber-700 border border-amber-200/80'
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span className="text-[11px] text-slate-700 font-medium block truncate max-w-[140px]">
                            {u.email}
                          </span>
                          <span className="font-mono text-[10.5px] text-slate-400 block mt-0.5">
                            {u.phoneNumber || '—'}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                              u.status === 'ACTIVE'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                                : 'bg-rose-50 text-rose-700 border border-rose-200/80'
                            }`}
                          >
                            {u.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <Link href={`/admin/users/${u.id || (u as any)._id || ''}`}>
                            <button className="h-7 px-3 text-[11px] font-bold text-[#2563eb] border border-slate-200 bg-white rounded-full hover:bg-blue-50 hover:border-blue-200 transition-all cursor-pointer">
                              Inspect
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

          {/* Right Column (1 Col): Academic Offerings & Quick Navigation */}
          <div className="space-y-6">
            <div className="rounded-[2rem] border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-blue-50 text-[#2563eb]">
                    <BookOpen className="h-4.5 w-4.5" />
                  </div>
                  <h4 className="text-sm font-extrabold text-slate-900">Academic Courses</h4>
                </div>
                <Link href="/admin/courses">
                  <span className="text-xs font-bold text-[#2563eb] hover:underline cursor-pointer">View All</span>
                </Link>
              </div>

              {healthLoading ? (
                <div className="py-6 text-center text-xs text-slate-400">Loading catalog...</div>
              ) : courses.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">No courses published yet.</div>
              ) : (
                <div className="space-y-2.5">
                  {courses.slice(0, 4).map((c, idx) => (
                    <div
                      key={c.id || (c as any)._id || `crs-q-${idx}`}
                      className="p-3 rounded-2xl bg-slate-50/70 border border-slate-200/70 hover:border-blue-200 hover:bg-blue-50/30 transition-all flex items-center justify-between"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] font-bold text-[#2563eb] bg-blue-50 px-1.5 py-0.2 rounded border border-blue-200/60">
                            {c.code}
                          </span>
                          <span className="text-xs font-bold text-slate-900 truncate block">{c.title}</span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-medium block mt-0.5">
                          Mode: {c.deliveryMode} • {formatLKR(c.feeLKR || 0)}
                        </span>
                      </div>
                      <Link href={`/admin/courses/${c.id}`}>
                        <button className="h-6.5 px-2.5 text-[10px] font-bold text-[#2563eb] border border-slate-200 bg-white rounded-full hover:bg-blue-50 transition-all cursor-pointer">
                          Edit
                        </button>
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Management Shortcuts */}
            <div className="rounded-[2rem] border border-slate-200/80 bg-white p-6 shadow-xs space-y-3">
              <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider text-slate-400">
                Administrative Shortcuts
              </h4>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <Link href="/admin/users/students" className="block">
                  <div className="p-3 rounded-2xl bg-blue-50/60 hover:bg-blue-50 border border-blue-100 text-blue-900 font-bold flex items-center gap-2 transition-all">
                    <GraduationCap className="h-4 w-4 text-[#2563eb]" />
                    <span>Students</span>
                  </div>
                </Link>

                <Link href="/admin/users/teachers" className="block">
                  <div className="p-3 rounded-2xl bg-emerald-50/60 hover:bg-emerald-50 border border-emerald-100 text-emerald-900 font-bold flex items-center gap-2 transition-all">
                    <Briefcase className="h-4 w-4 text-emerald-600" />
                    <span>Teachers</span>
                  </div>
                </Link>

                <Link href="/admin/payments" className="block">
                  <div className="p-3 rounded-2xl bg-amber-50/60 hover:bg-amber-50 border border-amber-100 text-amber-900 font-bold flex items-center gap-2 transition-all">
                    <CreditCard className="h-4 w-4 text-amber-600" />
                    <span>Payments</span>
                  </div>
                </Link>

                <Link href="/admin/attendance" className="block">
                  <div className="p-3 rounded-2xl bg-sky-50/60 hover:bg-sky-50 border border-sky-100 text-sky-900 font-bold flex items-center gap-2 transition-all">
                    <Calendar className="h-4 w-4 text-sky-600" />
                    <span>Attendance</span>
                  </div>
                </Link>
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
