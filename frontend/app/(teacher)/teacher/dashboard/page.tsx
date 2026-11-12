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
} from 'lucide-react';
import { ProtectedRoute } from '@/components/common/protected-route';
import { useAuth } from '@/hooks/use-auth';
import { coursesApi } from '@/services/courses';
import { zoomService } from '@/services/zoom';
import { Course, ZoomMeeting } from '@/types';

function TeacherDashboardContent() {
  const { user } = useAuth();

  const [courses, setCourses] = useState<Course[]>([]);
  const [meetings, setMeetings] = useState<ZoomMeeting[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadTeacherData() {
      setLoading(true);
      try {
        const [coursesRes, meetingsRes] = await Promise.allSettled([
          coursesApi.getMyAssignedCourses(),
          zoomService.getMeetings(),
        ]);

        if (coursesRes.status === 'fulfilled' && coursesRes.value?.data) {
          setCourses(coursesRes.value.data);
        }
        if (meetingsRes.status === 'fulfilled' && meetingsRes.value) {
          setMeetings(meetingsRes.value);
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
      subtitle: courses.length > 0 ? courses.map((c) => c.code).slice(0, 2).join(', ') : 'No assigned courses',
      icon: BookOpen,
      gradient: 'from-blue-600 to-indigo-600',
    },
    {
      title: 'Zoom Live Sessions',
      value: loading ? '...' : `${meetings.length} Total`,
      subtitle: `${upcomingMeetings.length} upcoming classes`,
      icon: Video,
      gradient: 'from-emerald-600 to-teal-600',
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
      gradient: 'from-purple-600 to-indigo-600',
    },
    {
      title: 'Faculty Status',
      value: 'Active',
      subtitle: user?.userCode ? `Teacher ID: ${user.userCode}` : 'Faculty Member',
      icon: FileCheck,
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
        <div className="flex items-center gap-2">
          <Link href="/teacher/classes">
            <Button size="sm" className="bg-blue-900 hover:bg-blue-800 text-white text-xs gap-1.5 shadow-sm">
              <PlusCircle className="h-3.5 w-3.5" />
              Schedule Online Class
            </Button>
          </Link>
          <Link href="/teacher/courses">
            <Button variant="outline" size="sm" className="text-xs gap-1.5">
              <BookOpen className="h-3.5 w-3.5" />
              Curriculum & PDFs
            </Button>
          </Link>
        </div>
      }
    >
      {/* Teacher Live Studio Banner */}
      {nextMeeting ? (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 p-6 text-white shadow-md">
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
                <Button size="md" className="bg-white text-blue-950 hover:bg-slate-100 font-bold text-xs gap-1.5 shadow-md">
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
            <Button size="sm" className="bg-blue-900 hover:bg-blue-800 text-white text-xs gap-1">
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
