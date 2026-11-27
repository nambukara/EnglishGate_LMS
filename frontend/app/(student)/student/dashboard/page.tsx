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
      subtitle: courses.length > 0 ? `${courses.map((c) => c.code).slice(0, 2).join(', ')}` : 'No active enrollments',
      icon: BookOpen,
      gradient: 'from-blue-600 to-indigo-600',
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
      gradient: 'from-emerald-600 to-teal-600',
    },
    {
      title: 'Online Classes',
      value: loading ? '...' : `${meetings.length} Scheduled`,
      subtitle: `${upcomingMeetings.length} upcoming sessions`,
      icon: Calendar,
      gradient: 'from-purple-600 to-indigo-600',
    },
    {
      title: 'Payment Records',
      value: loading ? '...' : `${payments.length} Recorded`,
      subtitle: 'Verified database receipts',
      icon: CreditCard,
      gradient: 'from-amber-600 to-orange-600',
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
            <button className="bg-gradient-to-r from-[#5f68eb] to-[#7c84f6] text-white text-xs font-bold rounded-full px-4.5 h-9.5 shadow-md shadow-indigo-500/20 hover:shadow-indigo-500/35 hover:scale-[1.01] active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer">
              <BookOpen className="h-3.5 w-3.5" />
              <span>My Enrolled Courses</span>
            </button>
          </Link>
          <Link href="/student/profile">
            <button className="text-xs font-bold text-slate-700 border border-indigo-200/80 bg-white hover:bg-indigo-50/50 rounded-full px-4 h-9.5 transition-all flex items-center gap-1.5 cursor-pointer">
              <UserCheck className="h-3.5 w-3.5" />
              <span>My Profile</span>
            </button>
          </Link>
        </div>
      }
    >
      {/* Live Class Highlight Banner */}
      {nextMeeting ? (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#5f68eb] via-[#717af4] to-[#7f88f8] p-6 rounded-3xl text-white shadow-xl shadow-indigo-500/15">
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Badge className="bg-emerald-500 text-white border-transparent text-[10px] font-bold gap-1 animate-pulse">
                  <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  NEXT LIVE SESSION
                </Badge>
                <span className="text-xs text-blue-200 font-medium">
                  {typeof nextMeeting.courseId === 'object' && nextMeeting.courseId !== null
                    ? (nextMeeting.courseId as any).title
                    : 'Online Course Session'}
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold tracking-tight">{nextMeeting.topic}</h3>
              <div className="flex flex-wrap items-center gap-4 text-xs text-blue-100/90 pt-1">
                <span className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-blue-300" />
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
                <span className="font-mono text-xs">Meeting ID: {nextMeeting.zoomMeetingId}</span>
              </div>
            </div>

            {nextMeeting.joinUrl ? (
              <a href={nextMeeting.joinUrl} target="_blank" rel="noopener noreferrer">
                <Button size="md" className="bg-white text-[#5c65e8] hover:bg-indigo-50 font-black text-xs gap-1.5 rounded-full px-5 h-10 shadow-lg shadow-indigo-950/20 hover:scale-105 active:scale-95 transition-all shrink-0">
                  <Video className="h-4 w-4 text-[#0c2340]" />
                  Join Live Zoom Session
                </Button>
              </a>
            ) : (
              <Link href="/student/courses">
                <Button size="md" className="bg-white text-[#0c2340] hover:bg-slate-100 font-bold text-xs gap-1.5 shadow-md shrink-0">
                  <BookOpen className="h-4 w-4 text-[#0c2340]" />
                  View Course
                </Button>
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 text-xs text-slate-600 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-blue-50 text-[#0c2340]">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <p className="font-bold text-slate-800">Your Learning Dashboard</p>
              <p className="text-slate-500">
                Browse your enrolled courses, download PDF materials, and view lecture updates.
              </p>
            </div>
          </div>
          <Link href="/student/courses">
            <Button size="sm" variant="outline" className="text-xs font-medium">
              Browse Courses
            </Button>
          </Link>
        </div>
      )}

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {studentMetrics.map((m) => {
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

      {/* Enrolled Courses Header & Cards */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Enrolled Courses & Curriculums</h3>
            <p className="text-xs text-slate-500">Access study materials, modules, and track syllabus progress.</p>
          </div>
          <Link href="/student/courses" className="text-xs font-semibold text-blue-900 hover:underline flex items-center gap-1">
            <span>View All Courses</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {loading ? (
          <div className="py-8 text-center text-xs text-slate-500">Loading courses from database...</div>
        ) : courses.length === 0 ? (
          <Card className="border-dashed border-slate-200">
            <CardContent className="py-10 text-center space-y-2">
              <BookOpen className="h-8 w-8 mx-auto text-slate-300" />
              <p className="text-sm font-semibold text-slate-800">No active course enrollments</p>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                You are not currently enrolled in any academic courses in the database. Contact the administrator to get enrolled.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {courses.map((c, idx) => (
              <Card key={c.id || (c as any)._id || c.code || `crs-${idx}`} className="hover:shadow-md transition-shadow flex flex-col justify-between">
                <CardHeader className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className="font-mono text-[10px]">
                      {c.code}
                    </Badge>
                    <Badge variant="default" className="text-[10px]">
                      {c.deliveryMode}
                    </Badge>
                  </div>
                  <div>
                    <CardTitle className="text-base font-bold">{c.title}</CardTitle>
                    <CardDescription className="text-xs text-slate-500 pt-0.5 line-clamp-2">
                      {c.description}
                    </CardDescription>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4 pt-0">
                  <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 text-xs flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Duration:</span>
                    <span className="font-bold text-slate-900">
                      {c.duration || (c.durationWeeks ? `${c.durationWeeks} Weeks` : 'Standard Curriculum')}
                    </span>
                  </div>

                  {(c.classDate || c.classTime) && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
                      {c.classDate && (
                        <span className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-0.5 text-blue-900 border border-blue-100">
                          <Calendar className="h-3 w-3 text-blue-800" />
                          <span>{c.classDate}</span>
                        </span>
                      )}
                      {c.classTime && (
                        <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-slate-700 border border-slate-200">
                          <Clock className="h-3 w-3 text-slate-600" />
                          <span>{c.classTime}</span>
                        </span>
                      )}
                    </div>
                  )}

                  <div className="pt-1">
                    <Link href={`/student/courses/${c.id}`} className="w-full">
                      <Button size="sm" className="w-full bg-[#0c2340] hover:bg-blue-900 text-white text-xs gap-1.5 font-semibold">
                        <BookOpen className="h-3.5 w-3.5" />
                        Enter Course Classroom
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Payment Receipts in LKR */}
      <Card className="shadow-xs border-slate-200/90">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base font-bold">Tuition & Fee Payment History</CardTitle>
              <CardDescription>
                Verified receipts and payments recorded in Sri Lankan Rupees (LKR)
              </CardDescription>
            </div>
            <Link
              href="/student/payments"
              className="text-xs font-semibold text-blue-900 hover:underline flex items-center gap-1"
            >
              <span>View All & Submit Slip</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="py-8 text-center text-xs text-slate-500">Loading payment history...</div>
          ) : payments.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No payment transactions currently recorded in the database.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50/80 text-[11px] font-semibold text-slate-700 uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3">Receipt No</th>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Payment Method</th>
                    <th className="px-5 py-3">Amount (LKR)</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {payments.map((p, idx) => (
                    <tr key={p.id || (p as any)._id || p.receiptNumber || `pay-${idx}`} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-5 py-3.5 font-mono font-bold text-slate-900">
                        {p.receiptNumber || (p.id ? p.id.slice(-8).toUpperCase() : (p as any)._id ? String((p as any)._id).slice(-8).toUpperCase() : 'PAYMENT')}
                      </td>
                      <td className="px-5 py-3.5 text-slate-500">
                        {new Date(p.createdAt).toLocaleDateString('en-GB')}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600 capitalize">
                        {p.paymentMethod.replace(/_/g, ' ')}
                      </td>
                      <td className="px-5 py-3.5 font-bold text-blue-950">
                        {formatLKR(p.amountLKR)}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge
                          variant={p.status === 'verified' ? 'success' : p.status === 'pending' ? 'warning' : 'secondary'}
                          className="text-[10px]"
                        >
                          {p.status.toUpperCase()}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link href="/student/payments">
                          <Button size="sm" variant="outline" className="h-6 px-2 text-[10px] font-semibold text-blue-900 border-slate-200">
                            Receipt
                          </Button>
                        </Link>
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

export default function StudentDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={['STUDENT', 'ADMIN']}>
      <StudentDashboardContent />
    </ProtectedRoute>
  );
}
