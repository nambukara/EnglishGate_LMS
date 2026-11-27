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
} from 'lucide-react';
import { apiService } from '@/services/api';
import { usersApi } from '@/services/users';
import { coursesApi } from '@/services/courses';
import { paymentsApi, PaymentRecord } from '@/services/payments';
import { reportsApi, OverviewReportData } from '@/services/reports';
import { SystemHealthData, DatabaseHealthData, User, CourseStats } from '@/types';
import { ProtectedRoute } from '@/components/common/protected-route';

function AdminDashboardContent() {
  const [sysHealth, setSysHealth] = useState<SystemHealthData | null>(null);
  const [dbHealth, setDbHealth] = useState<DatabaseHealthData | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [recentUsers, setRecentUsers] = useState<User[]>([]);
  const [studentCount, setStudentCount] = useState<number>(0);
  const [teacherCount, setTeacherCount] = useState<number>(0);
  const [courseStats, setCourseStats] = useState<CourseStats | null>(null);
  const [totalPaymentsLKR, setTotalPaymentsLKR] = useState<number>(0);
  const [reportData, setReportData] = useState<OverviewReportData | null>(null);

  useEffect(() => {
    const fetchHealthAndUsers = async () => {
      try {
        setHealthLoading(true);
        const [sysRes, dbRes, usersRes, studentsRes, teachersRes, statsRes, paymentsRes, reportRes] =
          await Promise.allSettled([
            apiService.getSystemHealth(),
            apiService.getDatabaseHealth(),
            usersApi.getUsers({ limit: 6 }),
            usersApi.getUsers({ role: 'STUDENT', limit: 1 }),
            usersApi.getUsers({ role: 'TEACHER', limit: 1 }),
            coursesApi.getCourseStats(),
            paymentsApi.getPayments(),
            reportsApi.getOverview(),
          ]);

        if (sysRes.status === 'fulfilled') setSysHealth(sysRes.value.data);
        if (dbRes.status === 'fulfilled') setDbHealth(dbRes.value.data);
        if (usersRes.status === 'fulfilled') setRecentUsers(usersRes.value.data);
        if (studentsRes.status === 'fulfilled') setStudentCount(studentsRes.value.meta?.total || 0);
        if (teachersRes.status === 'fulfilled') setTeacherCount(teachersRes.value.meta?.total || 0);
        if (statsRes.status === 'fulfilled' && statsRes.value?.data) setCourseStats(statsRes.value.data);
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

    fetchHealthAndUsers();
  }, []);

  const metrics = [
    {
      title: 'Enrolled Students',
      value: healthLoading ? '...' : `${reportData?.students?.total ?? studentCount}`,
      subtitle: reportData
        ? `${reportData.students.onlineRegistrations} Online • ${reportData.students.physicalRegistrations} Physical`
        : 'Registered in database',
      icon: GraduationCap,
      badge: `${reportData?.students?.total ?? studentCount} Total`,
      gradient: 'from-[#2563eb] to-[#3b82f6]',
    },
    {
      title: 'Academic Faculty',
      value: healthLoading ? '...' : `${teacherCount}`,
      subtitle: 'Assigned teachers in DB',
      icon: Briefcase,
      badge: `${teacherCount} Teachers`,
      gradient: 'from-emerald-600 to-teal-600',
    },
    {
      title: 'Active Courses',
      value: healthLoading
        ? '...'
        : `${reportData?.courses?.active ?? courseStats?.activeCourses ?? 0} / ${reportData?.courses?.total ?? courseStats?.totalCourses ?? 0}`,
      subtitle: `${courseStats?.totalAssignments || 0} Faculty assignments`,
      icon: Building,
      badge: 'Database Catalog',
      gradient: 'from-[#2563eb] to-[#3b82f6]',
    },
    {
      title: 'Tuition Collected',
      value: healthLoading ? '...' : formatLKR(totalPaymentsLKR),
      subtitle: `${reportData?.attendance?.overallRatePercent ?? 100}% attendance rate`,
      icon: CreditCard,
      badge: 'Verified Revenue',
      gradient: 'from-amber-600 to-orange-600',
    },
  ];

  return (
    <DashboardLayout
      currentRole="ADMIN"
      breadcrumbs={[{ label: 'Admin Dashboard' }]}
      title="Institute Administrative Console"
      subtitle="Institutional overview of EnglishGate student rosters, faculty assignments, branch centers, and live Zoom infrastructure."
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/admin/zoom">
            <button className="bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white text-xs font-bold rounded-full px-5 h-9.5 shadow-md shadow-blue-500/20 hover:scale-[1.01] active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer">
              <Video className="h-3.5 w-3.5" />
              <span>Zoom Integration</span>
            </button>
          </Link>
          <Link href="/admin/courses/create">
            <button className="text-xs font-bold text-slate-700 border border-blue-200/80 bg-white hover:bg-blue-50/50 rounded-full px-4 h-9.5 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs">
              <BookOpen className="h-3.5 w-3.5 text-[#2563eb]" />
              <span>New Course</span>
            </button>
          </Link>
          <Link href="/admin/users/create">
            <button className="text-xs font-bold text-slate-700 border border-blue-200/80 bg-white hover:bg-blue-50/50 rounded-full px-4 h-9.5 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs">
              <UserPlus className="h-3.5 w-3.5 text-[#2563eb]" />
              <span>Add User</span>
            </button>
          </Link>
        </div>
      }
    >
      {/* Infrastructure & Zoom Diagnostics Card */}
      <Card className="rounded-[2rem] border border-blue-100/70 bg-gradient-to-r from-blue-50/40 via-white to-blue-50/20 shadow-sm shadow-blue-500/5">
        <CardContent className="p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563eb] to-[#3b82f6] text-white shadow-md shadow-blue-500/20">
                <Server className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">Infrastructure & System Connectivity</h4>
                <p className="text-xs text-slate-500">Live monitoring of Node/Express backend, MongoDB Atlas, and Zoom API.</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-xl border border-slate-200/80 shadow-2xs">
                <span className="font-semibold text-slate-600">API Status:</span>
                {sysHealth?.status === 'ok' ? (
                  <Badge variant="success" className="gap-1 text-[10px]">
                    <CheckCircle2 className="h-3 w-3" /> Online ({sysHealth.version})
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="gap-1 text-[10px]">
                    <Activity className="h-3 w-3 animate-spin" /> {healthLoading ? 'Connecting...' : 'Active / Local'}
                  </Badge>
                )}
              </div>

              <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-xl border border-slate-200/80 shadow-2xs">
                <span className="font-semibold text-slate-600">Database:</span>
                {dbHealth?.status === 'connected' ? (
                  <Badge variant="success" className="gap-1 text-[10px]">
                    <CheckCircle2 className="h-3 w-3" /> Connected
                  </Badge>
                ) : (
                  <Badge variant="warning" className="gap-1 text-[10px]">
                    <AlertTriangle className="h-3 w-3" /> {healthLoading ? 'Probing...' : 'Ready'}
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <Card key={m.title} className="hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">{m.title}</span>
                  <div className={`p-2 rounded-xl bg-gradient-to-br ${m.gradient} text-white shadow-2xs`}>
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-3">
                  <p className="text-2xl font-extrabold text-slate-900 tracking-tight">{m.value}</p>
                  <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                    <span>{m.subtitle}</span>
                    <Badge variant="secondary" className="text-[10px] py-0">{m.badge}</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Recent User Directory Table */}
      <Card className="rounded-[2rem] border border-blue-100/70 bg-white shadow-sm shadow-blue-500/5">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <CardTitle className="text-base font-bold text-slate-900">User Accounts & Registrations</CardTitle>
            <CardDescription className="text-xs text-slate-500">Real-time view of student, faculty teacher, and manager accounts</CardDescription>
          </div>
          <Link href="/admin/users">
            <button className="text-xs font-bold text-[#2563eb] border border-blue-200 bg-blue-50/50 hover:bg-blue-100/60 rounded-full px-4 h-8.5 transition-all flex items-center gap-1.5 cursor-pointer">
              <span>View Full Directory</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50/80 text-[11px] font-semibold text-slate-700 uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">User ID & Name</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Phone (Sri Lanka)</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {recentUsers.length > 0 ? (
                  recentUsers.map((u, idx) => (
                    <tr key={u.id || (u as any)._id || u.userCode || `adm-u-${idx}`} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          {u.userCode && (
                            <span className="font-mono text-[10px] font-bold text-blue-900 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200/60">
                              {u.userCode}
                            </span>
                          )}
                          <span className="font-bold text-slate-900">
                            {u.firstName} {u.lastName}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-slate-500 font-mono text-[11px]">{u.email}</td>
                      <td className="px-5 py-3.5 font-mono text-[11px] text-slate-600">{u.phoneNumber}</td>
                      <td className="px-5 py-3.5">
                        <Badge
                          variant={
                            u.role === 'ADMIN'
                              ? 'default'
                              : u.role === 'TEACHER'
                              ? 'secondary'
                              : u.role === 'STUDENT'
                              ? 'success'
                              : 'warning'
                          }
                          className="text-[10px]"
                        >
                          {u.role}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge
                          variant={
                            u.status === 'ACTIVE'
                              ? 'success'
                              : u.status === 'SUSPENDED'
                              ? 'destructive'
                              : 'secondary'
                          }
                          className="text-[10px]"
                        >
                          {u.status}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link href="/admin/users" className="text-xs font-semibold text-blue-900 hover:underline">
                          Inspect →
                        </Link>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="text-center text-xs text-slate-500 py-10">
                      No accounts found. Use <code className="bg-slate-100 px-1.5 py-0.5 rounded font-mono">npm run seed:admin</code> or register users to populate.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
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
