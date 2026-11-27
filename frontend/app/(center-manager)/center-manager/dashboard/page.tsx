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
      icon: Users,
      gradient: 'from-[#2563eb] to-[#3b82f6]',
    },
    {
      title: 'Academic Courses',
      value: loading ? '...' : `${courses.length} Courses`,
      subtitle: 'Curriculum catalog in database',
      icon: BookOpen,
      gradient: 'from-[#2563eb] to-[#3b82f6]',
    },
    {
      title: 'Scheduled Classes',
      value: loading ? '...' : `${meetings.length} Sessions`,
      subtitle: 'Zoom sessions in database',
      icon: Video,
      gradient: 'from-emerald-600 to-teal-600',
    },
    {
      title: 'Recorded Collections',
      value: loading ? '...' : formatLKR(totalPaymentsLKR),
      subtitle: 'Tuition verified in database',
      icon: CreditCard,
      gradient: 'from-amber-600 to-orange-600',
    },
  ];

  return (
    <DashboardLayout
      currentRole="CENTER_MANAGER"
      breadcrumbs={[{ label: 'Center Manager' }]}
      title={`Branch Operations — ${user ? user.firstName : 'Manager'}`}
      subtitle="Oversee registered student learners, academic courses, live online sessions, and recorded tuition fees directly from the database."
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/center-manager/students">
            <button className="bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white text-xs font-bold rounded-full px-5 h-9.5 shadow-md shadow-blue-500/20 hover:scale-[1.01] active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer">
              <UserPlus className="h-3.5 w-3.5" />
              <span>Register New Student</span>
            </button>
          </Link>
          <Link href="/center-manager/attendance">
            <Button size="sm" variant="outline" className="text-xs gap-1.5 border-emerald-300 text-emerald-800 hover:bg-emerald-50">
              <ClipboardCheck className="h-3.5 w-3.5 text-emerald-600" />
              <span>Mark Attendance</span>
            </Button>
          </Link>
          <Link href="/center-manager/payments">
            <Button size="sm" variant="outline" className="text-xs gap-1.5 border-slate-200">
              <CreditCard className="h-3.5 w-3.5" />
              <span>Tuition & Receipts</span>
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

      {/* Two-Column Grid: Recent Students & Recent Payments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 1: Recent Student Admissions */}
        <Card className="shadow-xs border-blue-100/70 rounded-[2rem]">
          <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                <GraduationCap className="h-4 w-4 text-blue-900" />
                <span>Recent Student Registrations</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Latest student accounts registered in database
              </CardDescription>
            </div>
            <Link href="/center-manager/students">
              <Button variant="ghost" size="sm" className="h-7 text-xs text-blue-900 hover:text-blue-950 gap-1 px-2">
                <span>View All</span>
                <ArrowRight className="h-3 w-3" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="py-8 text-center text-xs text-slate-400">Loading student records...</div>
            ) : recentStudents.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">No students registered yet in database.</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentStudents.map((s, idx) => (
                  <div key={s.id || (s as any)._id || `stu-${idx}`} className="p-3.5 hover:bg-slate-50/70 transition-colors flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5">
                      <div className="h-8 w-8 rounded-full bg-blue-100 text-blue-900 font-bold flex items-center justify-center shrink-0 text-xs">
                        {s.firstName?.[0] || 'S'}
                        {s.lastName?.[0] || ''}
                      </div>
                      <div>
                        <span className="font-bold text-slate-900 block">
                          {s.firstName} {s.lastName}
                        </span>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 font-mono mt-0.5">
                          <span className="text-blue-900 font-bold">{s.userCode || '-'}</span>
                          <span>&bull;</span>
                          <span>{s.phoneNumber || s.email}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge variant={s.status === 'ACTIVE' ? 'success' : 'secondary'} className="text-[10px]">
                        {s.status}
                      </Badge>
                      <span className="text-[10px] text-slate-400 block mt-1">
                        {s.createdAt ? new Date(s.createdAt).toLocaleDateString('en-GB') : '-'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Card 2: Recent Tuition Payments Recorded */}
        <Card className="shadow-xs border-blue-100/70 rounded-[2rem]">
          <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                <Receipt className="h-4 w-4 text-emerald-700" />
                <span>Recent Tuition Payments</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Latest payment transactions recorded in database
              </CardDescription>
            </div>
            <Link href="/center-manager/payments">
              <Button variant="ghost" size="sm" className="h-7 text-xs text-blue-900 hover:text-blue-950 gap-1 px-2">
                <span>View All</span>
                <ArrowRight className="h-3 w-3" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="py-8 text-center text-xs text-slate-400">Loading payment ledger...</div>
            ) : recentPayments.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">No payment records logged in database.</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentPayments.map((p, idx) => {
                  const studentObj = typeof p.studentId === 'object' ? p.studentId : null;
                  const studentUser = studentObj?.userId;
                  const studentName = studentUser
                    ? `${studentUser.firstName} ${studentUser.lastName}`
                    : 'Registered Student';

                  return (
                    <div key={p.id || (p as any)._id || `pmt-${idx}`} className="p-3.5 hover:bg-slate-50/70 transition-colors flex items-center justify-between text-xs">
                      <div>
                        <span className="font-mono font-bold text-blue-950 block">
                          {p.receiptNumber || 'RCP-RECORDED'}
                        </span>
                        <span className="text-slate-700 text-[11px] block mt-0.5">
                          {studentName}
                        </span>
                        <span className="text-slate-400 text-[10px] uppercase font-semibold">
                          {p.paymentMethod?.replace(/_/g, ' ') || 'Cash at Counter'}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="font-mono font-bold text-emerald-700 text-sm block">
                          {formatLKR(p.amountLKR || 0)}
                        </span>
                        <Badge
                          variant={
                            p.status === 'verified'
                              ? 'success'
                              : p.status === 'pending'
                              ? 'warning'
                              : 'secondary'
                          }
                          className="text-[10px] mt-0.5"
                        >
                          {p.status?.toUpperCase() || 'RECORDED'}
                        </Badge>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Scheduled Zoom Online Classes */}
      <Card className="shadow-xs border-blue-100/70 rounded-[2rem]">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <CardTitle className="text-sm font-bold flex items-center gap-1.5">
              <Video className="h-4 w-4 text-indigo-700" />
              <span>Upcoming Live & Online Classes</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Live timetable and scheduled video sessions in database
            </CardDescription>
          </div>
          <Link href="/center-manager/classes">
            <Button variant="outline" size="sm" className="text-xs gap-1.5 h-8">
              <span>Full Timetable</span>
              <ArrowRight className="h-3 w-3" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="py-8 text-center text-xs text-slate-500">Loading class schedule...</div>
          ) : meetings.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400 space-y-1">
              <Video className="h-6 w-6 mx-auto text-slate-300" />
              <p className="font-semibold text-slate-700">No scheduled sessions in database</p>
              <p className="text-slate-400 text-[11px]">Online Zoom classes scheduled by faculty will appear here.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50/80 text-[11px] font-semibold text-slate-700 uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-2.5">Topic & Class</th>
                    <th className="px-5 py-2.5">Scheduled Start</th>
                    <th className="px-5 py-2.5">Duration</th>
                    <th className="px-5 py-2.5">Meeting ID</th>
                    <th className="px-5 py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {meetings.slice(0, 5).map((m, idx) => {
                    const start = new Date(m.startTime);
                    const isLive = m.status === 'LIVE';

                    return (
                      <tr key={m.id || (m as any)._id || m.zoomMeetingId || `zm-${idx}`} className="hover:bg-slate-50/50">
                        <td className="px-5 py-3">
                          <span className="font-bold text-slate-900 block">{m.topic}</span>
                          <span className="text-[11px] text-blue-900 font-medium">
                            {typeof m.courseId === 'object' && m.courseId !== null
                              ? (m.courseId as any).title
                              : 'Course Session'}
                          </span>
                        </td>
                        <td className="px-5 py-3 font-medium text-slate-900">
                          <div className="flex items-center gap-1.5">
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
                        <td className="px-5 py-3 font-medium text-slate-700">{m.durationMinutes} mins</td>
                        <td className="px-5 py-3 font-mono text-slate-600">{m.zoomMeetingId}</td>
                        <td className="px-5 py-3 text-right">
                          <Badge
                            variant={isLive ? 'success' : m.status === 'SCHEDULED' ? 'default' : 'secondary'}
                            className="text-[10px]"
                          >
                            {m.status}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Academic Courses Catalog */}
      <Card className="shadow-xs border-blue-100/70 rounded-[2rem]">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <CardTitle className="text-sm font-bold flex items-center gap-1.5">
              <BookOpen className="h-4 w-4 text-blue-900" />
              <span>Institute Academic Offerings</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Course curriculum allocations recorded in database
            </CardDescription>
          </div>
          <Link href="/center-manager/courses">
            <Button variant="outline" size="sm" className="text-xs gap-1.5 h-8">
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
              <p className="font-semibold text-slate-700">No courses in database yet</p>
              <p className="text-slate-400 max-w-sm mx-auto">
                Once administrator publishes courses in the system, they will appear here.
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
