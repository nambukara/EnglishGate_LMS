'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatLKR } from '@/lib/currency';
import {
  Building,
  Users,
  Video,
  CreditCard,
  MapPin,
  Clock,
  BookOpen,
  ArrowRight,
} from 'lucide-react';
import { ProtectedRoute } from '@/components/common/protected-route';
import { useAuth } from '@/hooks/use-auth';
import { coursesApi } from '@/services/courses';
import { zoomService } from '@/services/zoom';
import { usersApi } from '@/services/users';
import { paymentsApi } from '@/services/payments';
import { Course, ZoomMeeting } from '@/types';

function CenterManagerDashboardContent() {
  const { user } = useAuth();
  const managerProfile = user?.profile as { centerName?: string; branchCode?: string; address?: string } | undefined;

  const [courses, setCourses] = useState<Course[]>([]);
  const [meetings, setMeetings] = useState<ZoomMeeting[]>([]);
  const [studentCount, setStudentCount] = useState<number>(0);
  const [totalPaymentsLKR, setTotalPaymentsLKR] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadCenterData() {
      setLoading(true);
      try {
        const [coursesRes, meetingsRes, studentsRes, paymentsRes] = await Promise.allSettled([
          coursesApi.getCourses(),
          zoomService.getMeetings(),
          usersApi.getUsers({ role: 'STUDENT', limit: 1 }),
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
        }
        if (paymentsRes.status === 'fulfilled' && paymentsRes.value?.data) {
          const sum = paymentsRes.value.data.reduce((acc, curr) => acc + (curr.amountLKR || 0), 0);
          setTotalPaymentsLKR(sum);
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
      title: 'Branch Campus',
      value: managerProfile?.centerName || 'Branch Campus',
      subtitle: `Code: ${managerProfile?.branchCode || 'EG-BRANCH'}`,
      icon: MapPin,
      gradient: 'from-blue-600 to-indigo-600',
    },
    {
      title: 'Active Courses',
      value: loading ? '...' : `${courses.length} Courses`,
      subtitle: 'Academic offerings in DB',
      icon: Building,
      gradient: 'from-purple-600 to-indigo-600',
    },
    {
      title: 'Registered Students',
      value: loading ? '...' : `${studentCount} Learners`,
      subtitle: 'Enrolled across batches',
      icon: Users,
      gradient: 'from-emerald-600 to-teal-600',
    },
    {
      title: 'Counter Collection',
      value: loading ? '...' : formatLKR(totalPaymentsLKR),
      subtitle: 'Recorded in database',
      icon: CreditCard,
      gradient: 'from-amber-600 to-orange-600',
    },
  ];

  return (
    <DashboardLayout
      currentRole="CENTER_MANAGER"
      breadcrumbs={[{ label: 'Center Manager' }]}
      title={`Branch Operations — ${user ? user.firstName : 'Manager'}`}
      subtitle="Overseeing physical branch classrooms, weekend batches, counter collections, room allocations, and online session timetables."
      action={
        <div className="flex items-center gap-2">
          <Link href="/center-manager/payments">
            <Button size="sm" className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs gap-1.5 shadow-sm">
              <CreditCard className="h-3.5 w-3.5" />
              Tuition & Payments
            </Button>
          </Link>
          <Link href="/center-manager/classes">
            <Button variant="outline" size="sm" className="text-xs gap-1.5 border-slate-200">
              <Video className="h-3.5 w-3.5" />
              Online Timetable
            </Button>
          </Link>
          <Link href="/center-manager/students">
            <Button variant="outline" size="sm" className="text-xs gap-1.5 border-slate-200">
              <Users className="h-3.5 w-3.5" />
              Branch Students
            </Button>
          </Link>
        </div>
      }
    >
      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {centerMetrics.map((m) => {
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
                  <p className="mt-1 text-xs text-slate-500 font-medium truncate">{m.subtitle}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Classroom Allocation & Branch Courses Table */}
      <Card className="shadow-xs border-slate-200/90">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle className="text-base font-bold">Branch Academic Offerings</CardTitle>
            <CardDescription>
              Courses and curriculum allocations recorded in institute database
            </CardDescription>
          </div>
          <Link href="/center-manager/courses">
            <Button variant="outline" size="sm" className="text-xs gap-1.5">
              <span>View Full Catalog</span>
              <ArrowRight className="h-3 w-3" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="py-8 text-center text-xs text-slate-500">Loading branch course allocations...</div>
          ) : courses.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400 space-y-2">
              <BookOpen className="h-8 w-8 mx-auto text-slate-300" />
              <p className="font-semibold text-slate-700">No courses allocated to this center yet</p>
              <p className="text-slate-400 max-w-sm mx-auto">
                Once the administrator publishes courses, they will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50/80 text-[11px] font-semibold text-slate-700 uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3">Course Code & Title</th>
                    <th className="px-5 py-3">Delivery Mode</th>
                    <th className="px-5 py-3">Duration</th>
                    <th className="px-5 py-3">Tuition Fee (LKR)</th>
                    <th className="px-5 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {courses.map((b, idx) => (
                    <tr key={b.id || (b as any)._id || b.code || `crs-${idx}`} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-5 py-3.5">
                        <span className="font-mono text-[10px] font-bold text-blue-900 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200/60 block w-fit mb-1">
                          {b.code}
                        </span>
                        <span className="font-bold text-slate-900">{b.title}</span>
                      </td>
                      <td className="px-5 py-3.5 font-medium text-slate-800">{b.deliveryMode}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1.5 text-slate-500">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          <span>{b.duration}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-bold text-blue-950">
                        {formatLKR(b.feeLKR || 0)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Badge
                          variant={
                            b.status === 'ACTIVE'
                              ? 'success'
                              : b.status === 'DRAFT'
                              ? 'warning'
                              : 'secondary'
                          }
                          className="text-[10px]"
                        >
                          {b.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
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
