'use client';

import React from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import {
  Video,
  BookOpen,
  Users,
  UserCheck,
  PlusCircle,
  ExternalLink,
  Clock,
  FileCheck,
} from 'lucide-react';
import { ProtectedRoute } from '@/components/common/protected-route';
import { useAuth } from '@/hooks/use-auth';

function TeacherDashboardContent() {
  const { user } = useAuth();

  const teacherMetrics = [
    { title: 'My Active Batches', value: '4 Batches', subtitle: 'Hybrid & Physical classes', icon: BookOpen, color: 'text-blue-700 bg-blue-50' },
    { title: 'Zoom Live Sessions', value: '6 Scheduled', subtitle: 'Next session at 6:00 PM', icon: Video, color: 'text-emerald-700 bg-emerald-50' },
    { title: 'Assigned Learners', value: '68 Students', subtitle: 'Attendance rate 95%', icon: Users, color: 'text-purple-700 bg-purple-50' },
    { title: 'Study Materials', value: '18 Lessons', subtitle: 'PDFs, Worksheets, Audio', icon: FileCheck, color: 'text-amber-700 bg-amber-50' },
  ];

  const upcomingZoomClasses = [
    {
      id: 'zm-01',
      topic: 'IELTS Speaking Section 2 & 3 Interactive Drill',
      course: 'IELTS Academic Masterclass',
      time: 'Today, 6:00 PM - 7:30 PM',
      meetingId: '849 2039 1192',
      passcode: 'EG2026',
      status: 'Ready to Start',
    },
    {
      id: 'zm-02',
      topic: 'Executive Presentation Delivery & Idiomatic Phrases',
      course: 'Executive Spoken English',
      time: 'Tomorrow, 7:00 PM - 8:30 PM',
      meetingId: '822 5543 9012',
      passcode: 'EG2026',
      status: 'Scheduled',
    },
  ];

  return (
    <DashboardLayout
      currentRole="TEACHER"
      breadcrumbs={[{ label: 'Teacher Portal' }]}
      title={`Welcome, ${user ? user.firstName : 'Teacher'}`}
      subtitle="Manage your hybrid lectures, live Zoom rooms, student inquiries, and materials."
      action={
        <div className="flex gap-2">
          <Link href="/teacher/profile">
            <Button variant="outline" size="sm">
              <UserCheck className="h-4 w-4 mr-1.5" />
              My Profile
            </Button>
          </Link>
          <Button size="sm">
            <PlusCircle className="h-4 w-4 mr-1.5" />
            Schedule Zoom Lecture
          </Button>
        </div>
      }
    >
      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {teacherMetrics.map((m) => {
          const Icon = m.icon;
          return (
            <Card key={m.title}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">{m.title}</span>
                  <div className={`p-2 rounded-md ${m.color}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-3">
                  <p className="text-2xl font-bold text-slate-900">{m.value}</p>
                  <p className="mt-1 text-xs text-slate-500">{m.subtitle}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Upcoming Zoom Live Sessions */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Upcoming Zoom Live Lectures</CardTitle>
            <CardDescription>Direct integration with EnglishGate Zoom classroom sessions</CardDescription>
          </div>
          <Badge variant="default">Zoom Integration Ready</Badge>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lecture Topic</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Schedule & Duration</TableHead>
                <TableHead>Meeting ID & Passcode</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {upcomingZoomClasses.map((z) => (
                <TableRow key={z.id}>
                  <TableCell className="font-semibold text-slate-900">{z.topic}</TableCell>
                  <TableCell>{z.course}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5 text-xs text-slate-600">
                      <Clock className="h-3.5 w-3.5 text-blue-600" />
                      {z.time}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-xs font-mono">
                      <span>{z.meetingId}</span>
                      <span className="text-slate-400 ml-1">({z.passcode})</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={z.status === 'Ready to Start' ? 'success' : 'secondary'}>
                      {z.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant={z.status === 'Ready to Start' ? 'primary' : 'outline'}>
                      <ExternalLink className="h-3.5 w-3.5 mr-1" />
                      Start Class
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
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

