'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Video,
  BookOpen,
  Users,
  PlusCircle,
  ExternalLink,
  Clock,
  FileCheck,
  ArrowRight,
  Calendar,
  ClipboardCheck,
} from 'lucide-react';
import { ProtectedRoute } from '@/components/common/protected-route';
import { useAuth } from '@/hooks/use-auth';
import { coursesApi } from '@/services/courses';
import { enrollmentsApi } from '@/services/enrollments';
import { zoomService } from '@/services/zoom';
import { Course, ZoomMeeting } from '@/types';

function TeacherDashboardContent() {
  const { user } = useAuth();

  const [courses, setCourses] = useState<Course[]>([]);
  const [meetings, setMeetings] = useState<ZoomMeeting[]>([]);
  const [totalEnrolledStudents, setTotalEnrolledStudents] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadTeacherData() {
      setLoading(true);
      try {
        const [coursesRes, meetingsRes] = await Promise.allSettled([
          coursesApi.getMyAssignedCourses(),
          zoomService.getMeetings(),
        ]);

        let assignedCourses: Course[] = [];
        if (coursesRes.status === 'fulfilled' && coursesRes.value?.data) {
          assignedCourses = coursesRes.value.data;
          setCourses(assignedCourses);
        }
        if (meetingsRes.status === 'fulfilled' && meetingsRes.value) {
          setMeetings(meetingsRes.value);
        }

        // Count enrolled students across assigned courses
        if (assignedCourses.length > 0) {
          const studentCountPromises = assignedCourses.map(async (c) => {
            try {
              const res = await enrollmentsApi.getCourseEnrolledStudents(c.id);
              return Array.isArray(res.data) ? res.data.length : 0;
            } catch {
              return 0;
            }
          });
          const counts = await Promise.all(studentCountPromises);
          const total = counts.reduce((acc: number, curr: number) => acc + curr, 0);
          setTotalEnrolledStudents(total);
        } else {
          setTotalEnrolledStudents(0);
        }
      } catch {
        // Handled gracefully
      } finally {
        setLoading(false);
      }
    }

    loadTeacherData();
  }, []);

  const now = new Date();
  const upcomingMeetings = meetings
    .filter((m) => {
      const end = new Date(new Date(m.startTime).getTime() + m.durationMinutes * 60000);
      return end >= now && m.status !== 'CANCELLED' && m.status !== 'COMPLETED';
    })
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  const nextMeeting = upcomingMeetings[0] || null;

  const teacherMetrics = [
    {
      title: 'Assigned Courses',
      value: loading ? '...' : `${courses.length} Courses`,
      subtitle: courses.length > 0 ? courses.map((c) => c.code).slice(0, 3).join(', ') : 'No assigned courses',
      icon: BookOpen,
      gradient: 'from-blue-600 to-indigo-600',
    },
    {
      title: 'Total Enrolled Students',
      value: loading ? '...' : `${totalEnrolledStudents} Students`,
      subtitle: courses.length > 0 ? `Across ${courses.length} assigned courses` : 'No active batches',
      icon: Users,
      gradient: 'from-emerald-600 to-teal-600',
    },
    {
      title: 'Zoom Live Sessions',
      value: loading ? '...' : `${meetings.length} Total`,
      subtitle: `${upcomingMeetings.length} upcoming classes`,
      icon: Video,
      gradient: 'from-purple-600 to-indigo-600',
    },
    {
      title: 'Next Scheduled Class',
      value: loading
        ? '...'
        : nextMeeting
        ? new Date(nextMeeting.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : 'None',
      subtitle: nextMeeting ? nextMeeting.topic : 'No pending classes',
      icon: Clock,
      gradient: 'from-amber-600 to-orange-600',
    },
  ];

  return (
    <DashboardLayout
      currentRole="TEACHER"
      breadcrumbs={[{ label: 'Teacher Portal' }]}
      title={`Faculty Dashboard, ${user ? user.firstName : 'Instructor'}`}
      subtitle="Manage your hybrid classes, host live Zoom lectures, publish student cloud recordings, and author learning modules."
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/teacher/attendance">
            <button className="bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white text-xs font-bold rounded-full px-4.5 h-9.5 shadow-md shadow-blue-500/20 hover:shadow-blue-500/35 hover:scale-[1.01] active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer">
              <ClipboardCheck className="h-3.5 w-3.5" />
              <span>Mark Attendance</span>
            </button>
          </Link>
          <Link href="/teacher/classes">
            <button className="text-xs font-bold text-slate-700 border border-indigo-200/80 bg-white hover:bg-indigo-50/50 rounded-full px-4 h-9.5 transition-all flex items-center gap-1.5 cursor-pointer">
              <Video className="h-3.5 w-3.5 text-[#2563eb]" />
              <span>Zoom Classes</span>
            </button>
          </Link>
        </div>
      }
    >
      {/* Teacher Live Studio Banner */}
      {nextMeeting ? (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#60a5fa] p-6 rounded-3xl text-white shadow-xl shadow-blue-500/15">
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Badge className="bg-emerald-500 text-white border-transparent text-[10px] font-bold gap-1 animate-pulse">
                  <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  HOST SESSION READY
                </Badge>
                <span className="text-xs text-blue-200">
                  {typeof nextMeeting.courseId === 'object' && nextMeeting.courseId !== null
                    ? (nextMeeting.courseId as any).title
                    : 'Online Course Session'}
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold tracking-tight">{nextMeeting.topic}</h3>
              <p className="text-xs text-blue-100/90 pt-0.5">
                Scheduled for {new Date(nextMeeting.startTime).toLocaleString('en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                  timeZone: 'Asia/Colombo',
                })} ({nextMeeting.durationMinutes} mins) • Passcode: {nextMeeting.passcode || 'Secured'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Link href="/teacher/classes">
                <Button size="md" className="bg-white text-[#2563eb] hover:bg-indigo-50 font-black text-xs gap-1.5 rounded-full px-5 h-10 shadow-lg shadow-blue-950/20 hover:scale-105 active:scale-95 transition-all">
                  <ExternalLink className="h-4 w-4 text-blue-900" />
                  Launch Host Zoom
                </Button>
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 text-xs text-slate-600 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-blue-50 text-blue-900">
              <Video className="h-5 w-5" />
            </div>
            <div>
              <p className="font-bold text-slate-800">No Upcoming Online Classes Scheduled</p>
              <p className="text-slate-500">
                You can schedule a new Zoom lecture for your assigned courses using the button below.
              </p>
            </div>
          </div>
          <Link href="/teacher/classes">
            <Button size="sm" className="bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white shadow-md shadow-blue-500/20 text-xs gap-1">
              <PlusCircle className="h-3.5 w-3.5" />
              Schedule Online Class
            </Button>
          </Link>
        </div>
      )}

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {teacherMetrics.map((m) => {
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

      {/* My Assigned Courses */}
      <Card className="shadow-xs border-slate-200/90">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-blue-900" />
              <span>My Assigned Courses</span>
            </CardTitle>
            <CardDescription>
              Academic syllabi and batches assigned to your instructor profile by EnglishGate administration
            </CardDescription>
          </div>
          <Link href="/teacher/courses">
            <Button variant="outline" size="sm" className="text-xs gap-1.5">
              <span>View All Courses</span>
              <ArrowRight className="h-3 w-3" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          {loading ? (
            <div className="py-8 text-center text-xs text-slate-500">Loading assigned courses from database...</div>
          ) : courses.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400 space-y-2">
              <BookOpen className="h-8 w-8 mx-auto text-slate-300" />
              <p className="font-semibold text-slate-700">No courses assigned yet</p>
              <p className="text-slate-400 max-w-sm mx-auto">
                When the administration assigns you to a curriculum or batch, it will appear here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {courses.map((c, idx) => (
                <div
                  key={c.id || (c as any)._id || `tc-crs-${idx}`}
                  className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 hover:border-blue-300 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold bg-blue-50 text-blue-900 px-2 py-0.5 rounded border border-blue-100">
                      {c.code}
                    </span>
                    <Badge variant={c.deliveryMode === 'ONLINE' ? 'secondary' : 'default'} className="text-[10px]">
                      {c.deliveryMode === 'ONLINE' ? 'Online' : 'Physical'}
                    </Badge>
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 line-clamp-1">{c.title}</h4>
                    <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">{c.description}</p>
                  </div>
                  {(c.classDate || c.classTime) && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-600">
                      {c.classDate && (
                        <span className="inline-flex items-center gap-1 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-100 font-medium">
                          <Calendar className="h-3 w-3 text-blue-800" />
                          <span>{c.classDate}</span>
                        </span>
                      )}
                      {c.classTime && (
                        <span className="inline-flex items-center gap-1 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-100 font-medium">
                          <Clock className="h-3 w-3 text-slate-500" />
                          <span>{c.classTime}</span>
                        </span>
                      )}
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                    <Link href={`/teacher/courses/${c.id}/content`}>
                      <Button size="sm" variant="outline" className="w-full text-[11px] h-7 gap-1 text-slate-700">
                        <BookOpen className="h-3 w-3" />
                        Curriculum
                      </Button>
                    </Link>
                    <Link href={`/teacher/attendance?courseId=${c.id}`}>
                      <Button size="sm" className="w-full text-[11px] h-7 gap-1 bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white shadow-md shadow-blue-500/20">
                        <ClipboardCheck className="h-3 w-3" />
                        Attendance
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Upcoming Zoom Live Sessions */}
      <Card className="shadow-xs border-slate-200/90">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle className="text-base font-bold">Upcoming Scheduled Classes</CardTitle>
            <CardDescription>
              Direct Server-to-Server OAuth Zoom synchronization with cloud auto-recording
            </CardDescription>
          </div>
          <Link href="/teacher/classes">
            <Button variant="outline" size="sm" className="text-xs gap-1.5">
              <span>View Class Studio</span>
              <ArrowRight className="h-3 w-3" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="py-8 text-center text-xs text-slate-500">Loading online classes from database...</div>
          ) : meetings.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400 space-y-2">
              <Calendar className="h-8 w-8 mx-auto text-slate-300" />
              <p className="font-semibold text-slate-700">No online classes scheduled yet</p>
              <p className="text-slate-400 max-w-sm mx-auto">
                Schedule your next live Zoom session for assigned courses to start lecturing.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50/80 text-[11px] font-semibold text-slate-700 uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3">Lecture Topic</th>
                    <th className="px-5 py-3">Course</th>
                    <th className="px-5 py-3">Schedule (Asia/Colombo)</th>
                    <th className="px-5 py-3">Meeting ID & Passcode</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {meetings.map((z, idx) => (
                    <tr key={z.id || (z as any)._id || z.zoomMeetingId || `zm-${idx}`} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-5 py-3.5 font-bold text-slate-900">{z.topic}</td>
                      <td className="px-5 py-3.5 font-medium text-blue-900">
                        {typeof z.courseId === 'object' && z.courseId !== null
                          ? (z.courseId as any).title
                          : 'Course'}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1.5 text-xs text-slate-600">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          <span>
                            {new Date(z.startTime).toLocaleString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                              timeZone: 'Asia/Colombo',
                            })}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-[11px]">
                        <span>{z.zoomMeetingId}</span>
                        {z.passcode && <span className="text-slate-400 ml-1">({z.passcode})</span>}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge
                          variant={z.status === 'LIVE' ? 'success' : z.status === 'SCHEDULED' ? 'default' : 'secondary'}
                          className="text-[10px]"
                        >
                          {z.status}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link href="/teacher/classes">
                          <Button size="sm" variant="outline" className="text-xs h-8 gap-1">
                            <ExternalLink className="h-3 w-3" />
                            Studio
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

export default function TeacherDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={['TEACHER', 'ADMIN']}>
      <TeacherDashboardContent />
    </ProtectedRoute>
  );
}
