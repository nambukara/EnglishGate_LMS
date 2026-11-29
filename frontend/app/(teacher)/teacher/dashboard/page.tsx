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
  Sparkles,
  CheckCircle2,
  GraduationCap,
  Layers,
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
      subtitle: courses.length > 0 ? courses.map((c) => c.code).slice(0, 3).join(', ') : 'No assigned batches',
      icon: BookOpen,
      bgIcon: 'bg-blue-50 text-[#2563eb]',
      cardBg: 'from-white to-blue-50/30',
      badge: `${courses.length} Batches`,
      badgeColor: 'bg-blue-100 text-blue-700',
    },
    {
      title: 'Enrolled Students',
      value: loading ? '...' : `${totalEnrolledStudents} Students`,
      subtitle: courses.length > 0 ? `Across ${courses.length} assigned courses` : 'No active student rosters',
      icon: Users,
      bgIcon: 'bg-emerald-50 text-emerald-600',
      cardBg: 'from-white to-emerald-50/30',
      badge: 'Active Learners',
      badgeColor: 'bg-emerald-100 text-emerald-700',
    },
    {
      title: 'Zoom Live Sessions',
      value: loading ? '...' : `${meetings.length} Scheduled`,
      subtitle: `${upcomingMeetings.length} upcoming classes`,
      icon: Video,
      bgIcon: 'bg-sky-50 text-sky-600',
      cardBg: 'from-white to-sky-50/30',
      badge: 'Live Timetable',
      badgeColor: 'bg-sky-100 text-sky-700',
    },
    {
      title: 'Next Scheduled Class',
      value: loading
        ? '...'
        : nextMeeting
        ? new Date(nextMeeting.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : 'None Scheduled',
      subtitle: nextMeeting ? nextMeeting.topic : 'No pending classes',
      icon: Clock,
      bgIcon: 'bg-amber-50 text-amber-600',
      cardBg: 'from-white to-amber-50/30',
      badge: nextMeeting ? 'Upcoming' : 'Standby',
      badgeColor: 'bg-amber-100 text-amber-700',
    },
  ];

  return (
    <DashboardLayout
      currentRole="TEACHER"
      breadcrumbs={[{ label: 'Faculty Hub' }]}
      title={`Welcome back, ${user ? user.firstName : 'Instructor'}!`}
      subtitle="Manage your hybrid classes, host live Zoom lectures, publish student cloud recordings, and author learning modules."
      isLoading={loading}
      loadingMessage="Loading assigned courses & faculty schedule..."
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/teacher/attendance">
            <button className="bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white text-xs font-bold rounded-full px-5 h-10 shadow-md shadow-blue-500/20 hover:scale-[1.01] active:scale-95 transition-all flex items-center gap-2 cursor-pointer">
              <ClipboardCheck className="h-4 w-4" />
              <span>Mark Attendance</span>
            </button>
          </Link>
          <Link href="/teacher/classes">
            <button className="text-xs font-bold text-slate-700 border border-slate-200/90 bg-white hover:bg-blue-50/50 hover:text-[#2563eb] hover:border-blue-200 rounded-full px-4.5 h-10 transition-all flex items-center gap-2 cursor-pointer shadow-xs">
              <Video className="h-4 w-4 text-[#2563eb]" />
              <span>Zoom Studio</span>
            </button>
          </Link>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Teacher Live Studio Banner (Matching Student Signature Blue Style) */}
        {nextMeeting ? (
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#60a5fa] p-6 sm:p-7 text-white shadow-xl shadow-blue-500/15">
            <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-white/10 blur-xl pointer-events-none" />
            <div className="absolute -bottom-10 right-1/4 w-36 h-36 rounded-full bg-emerald-300/15 blur-lg pointer-events-none" />

            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400 text-emerald-950 font-black text-[11px] shadow-xs">
                    <span className="h-2 w-2 rounded-full bg-emerald-950 animate-pulse" />
                    HOST SESSION READY
                  </span>
                  <span className="text-xs text-blue-100 font-semibold bg-white/15 px-3 py-1 rounded-full backdrop-blur-xs">
                    {typeof nextMeeting.courseId === 'object' && nextMeeting.courseId !== null
                      ? (nextMeeting.courseId as any).title
                      : 'Online Course Session'}
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-black tracking-tight">{nextMeeting.topic}</h3>
                <div className="flex flex-wrap items-center gap-3 text-xs text-blue-100/90 pt-1">
                  <span className="flex items-center gap-1.5 font-medium">
                    <Clock className="h-3.5 w-3.5 text-blue-200" />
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
                  <span>Meeting ID: <span className="font-mono font-bold text-white">{nextMeeting.zoomMeetingId}</span></span>
                  {nextMeeting.passcode && (
                    <>
                      <span>•</span>
                      <span>Passcode: <span className="font-mono font-bold text-white">{nextMeeting.passcode}</span></span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <Link href="/teacher/classes">
                  <button className="bg-white text-[#2563eb] hover:bg-blue-50 font-black text-xs rounded-full px-6 h-11 shadow-lg shadow-blue-950/20 hover:scale-105 active:scale-95 transition-all flex items-center gap-2 cursor-pointer">
                    <ExternalLink className="h-4 w-4 text-[#2563eb]" />
                    <span>Launch Host Zoom</span>
                  </button>
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-[2rem] border border-slate-200/80 bg-white p-5 text-xs text-slate-600 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-xs">
            <div className="flex items-center gap-3.5">
              <div className="p-3 rounded-2xl bg-blue-50 text-[#2563eb] border border-blue-100">
                <Video className="h-5 w-5" />
              </div>
              <div>
                <p className="font-bold text-slate-900 text-sm">No Upcoming Online Classes Scheduled</p>
                <p className="text-slate-500 text-xs mt-0.5">
                  You can schedule a new live Zoom session for your assigned courses directly from the studio.
                </p>
              </div>
            </div>
            <Link href="/teacher/classes">
              <button className="bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white text-xs font-bold rounded-full px-5 h-9.5 shadow-md shadow-blue-500/20 hover:scale-[1.01] active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer shrink-0">
                <PlusCircle className="h-3.5 w-3.5" />
                <span>Schedule Online Class</span>
              </button>
            </Link>
          </div>
        )}

        {/* 4 KPI Metric Cards (Matching Student Dashboard Style) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {teacherMetrics.map((m) => {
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

        {/* My Assigned Courses Section (Matching Student Course Cards) */}
        <div className="rounded-[2rem] border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-[#2563eb]">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">My Assigned Teaching Courses</h3>
                <p className="text-xs text-slate-500">
                  Academic syllabi, curriculum materials, and student rosters assigned to your instructor profile.
                </p>
              </div>
            </div>

            <Link href="/teacher/courses">
              <button className="text-xs font-bold text-[#2563eb] border border-slate-200/90 bg-white hover:bg-blue-50/50 hover:border-blue-200 rounded-full px-4 h-9 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs">
                <span>View All Courses</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </Link>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-slate-400">Loading assigned courses from database...</div>
          ) : courses.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400 space-y-2">
              <BookOpen className="h-10 w-10 mx-auto text-blue-200" />
              <p className="font-bold text-slate-800 text-sm">No courses assigned yet</p>
              <p className="text-slate-400 max-w-sm mx-auto">
                When the administration assigns you to a curriculum or batch, it will appear here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {courses.map((c, idx) => (
                <div
                  key={c.id || (c as any)._id || `tc-crs-${idx}`}
                  className="rounded-2xl border border-slate-200/80 bg-slate-50/40 p-4.5 space-y-3.5 hover:border-blue-200 hover:bg-blue-50/20 transition-all flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold bg-blue-50 text-[#2563eb] px-2.5 py-0.5 rounded-full border border-blue-200/70">
                        {c.code}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                          c.deliveryMode === 'ONLINE'
                            ? 'bg-sky-50 text-sky-700 border border-sky-200/70'
                            : c.deliveryMode === 'HYBRID'
                            ? 'bg-purple-50 text-purple-700 border border-purple-200/70'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                        }`}
                      >
                        {c.deliveryMode}
                      </span>
                    </div>
                    <div>
                      <h4 className="text-sm font-extrabold text-slate-900 line-clamp-1">{c.title}</h4>
                      <p className="text-xs text-slate-500 line-clamp-2 mt-1 leading-relaxed">{c.description}</p>
                    </div>

                    {(c.classDate || c.classTime) && (
                      <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-slate-600">
                        {c.classDate && (
                          <span className="inline-flex items-center gap-1 bg-white px-2.5 py-0.5 rounded-full border border-slate-200/80 font-medium text-slate-700">
                            <Calendar className="h-3 w-3 text-[#2563eb]" />
                            <span>{c.classDate}</span>
                          </span>
                        )}
                        {c.classTime && (
                          <span className="inline-flex items-center gap-1 bg-white px-2.5 py-0.5 rounded-full border border-slate-200/80 font-medium text-slate-700">
                            <Clock className="h-3 w-3 text-slate-400" />
                            <span>{c.classTime}</span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/60">
                    <Link href={`/teacher/courses/${c.id}/content`}>
                      <button className="w-full text-xs font-bold text-slate-700 border border-slate-200 bg-white hover:bg-slate-100 rounded-full h-8 flex items-center justify-center gap-1.5 transition-all cursor-pointer">
                        <BookOpen className="h-3 w-3 text-[#2563eb]" />
                        <span>Curriculum</span>
                      </button>
                    </Link>
                    <Link href={`/teacher/attendance?courseId=${c.id}`}>
                      <button className="w-full text-xs font-bold text-white bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] rounded-full h-8 flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer">
                        <ClipboardCheck className="h-3 w-3" />
                        <span>Attendance</span>
                      </button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Scheduled Online Classes Table */}
        <div className="rounded-[2rem] border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-[#2563eb]">
                <Video className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Upcoming Scheduled Classes</h3>
                <p className="text-xs text-slate-500">
                  Live Zoom synchronization with server-to-server cloud auto-recording.
                </p>
              </div>
            </div>

            <Link href="/teacher/classes">
              <button className="text-xs font-bold text-[#2563eb] border border-slate-200/90 bg-white hover:bg-blue-50/50 hover:border-blue-200 rounded-full px-4 h-9 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs">
                <span>View Class Studio</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </Link>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-slate-400">Loading online classes from database...</div>
          ) : meetings.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400 space-y-2">
              <Calendar className="h-10 w-10 mx-auto text-blue-200" />
              <p className="font-bold text-slate-800 text-sm">No online classes scheduled yet</p>
              <p className="text-slate-400 max-w-sm mx-auto">
                Schedule your next live Zoom session for assigned courses to start lecturing.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="text-[11px] font-bold text-slate-400 uppercase tracking-wider pb-2 border-b border-slate-100">
                  <tr>
                    <th className="py-3 px-3">Lecture Topic</th>
                    <th className="py-3 px-3">Course</th>
                    <th className="py-3 px-3">Schedule (Asia/Colombo)</th>
                    <th className="py-3 px-3">Meeting ID &amp; Passcode</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {meetings.map((z, idx) => (
                    <tr
                      key={z.id || (z as any)._id || z.zoomMeetingId || `zm-${idx}`}
                      className="hover:bg-slate-50/60 transition-colors"
                    >
                      <td className="py-3.5 px-3 font-bold text-slate-900">{z.topic}</td>
                      <td className="py-3.5 px-3 font-semibold text-[#2563eb]">
                        {typeof z.courseId === 'object' && z.courseId !== null
                          ? (z.courseId as any).title
                          : 'Assigned Course'}
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-1.5 text-xs text-slate-700 font-medium">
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
                      <td className="py-3.5 px-3 font-mono text-[11px]">
                        <span className="font-bold text-slate-800">{z.zoomMeetingId}</span>
                        {z.passcode && <span className="text-slate-400 ml-1">({z.passcode})</span>}
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                            z.status === 'LIVE'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80 animate-pulse'
                              : z.status === 'SCHEDULED'
                              ? 'bg-blue-50 text-[#2563eb] border border-blue-200/80'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {z.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        <Link href="/teacher/classes">
                          <button className="h-7 px-3 text-[11px] font-bold text-[#2563eb] border border-slate-200 bg-white rounded-full hover:bg-blue-50 hover:border-blue-200 transition-all cursor-pointer">
                            Enter Studio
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
