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
import { formatLKR } from '@/lib/currency';
import {
  BookOpen,
  Video,
  FileText,
  CreditCard,
  Download,
  ExternalLink,
  CheckCircle2,
  UserCheck,
} from 'lucide-react';
import { ProtectedRoute } from '@/components/common/protected-route';
import { useAuth } from '@/hooks/use-auth';

function StudentDashboardContent() {
  const { user } = useAuth();

  const studentMetrics = [
    { title: 'Enrolled Courses', value: '2 Courses', subtitle: 'IELTS Academic + Spoken', icon: BookOpen, color: 'text-blue-700 bg-blue-50' },
    { title: 'Next Zoom Class', value: 'Today 6:00 PM', subtitle: 'Speaking Section 2 & 3', icon: Video, color: 'text-emerald-700 bg-emerald-50' },
    { title: 'Class Attendance', value: '96%', subtitle: '12 / 13 sessions attended', icon: CheckCircle2, color: 'text-purple-700 bg-purple-50' },
    { title: 'Pending Tuition (LKR)', value: formatLKR(0), subtitle: 'All fees settled', icon: CreditCard, color: 'text-amber-700 bg-amber-50' },
  ];

  const myCourses = [
    {
      code: 'EG-IELTS-01',
      title: 'IELTS Academic Masterclass (Band 7.5+ Target)',
      teacher: 'Dr. Aruni Wickramasinghe',
      mode: 'Hybrid (Weekend physical + Zoom)',
      progress: 65,
      nextSession: 'Saturday 9:00 AM (Colombo Center)',
    },
    {
      code: 'EG-SPOKEN-02',
      title: 'Executive Professional English & Fluency',
      teacher: 'Mr. David Silva',
      mode: 'Online Zoom',
      progress: 40,
      nextSession: 'Today 6:00 PM (Zoom Live)',
    },
  ];

  const paymentHistory = [
    { receipt: 'REC-2026-0891', date: '01 Feb 2026', course: 'IELTS Academic Masterclass', amount: 28500, method: 'Bank Transfer (Sampath Bank)', status: 'Verified' },
    { receipt: 'REC-2026-0422', date: '15 Jan 2026', course: 'Executive Spoken English', amount: 18000, method: 'Center Counter (Colombo)', status: 'Verified' },
  ];

  return (
    <DashboardLayout
      currentRole="STUDENT"
      breadcrumbs={[{ label: 'Student Hub' }]}
      title={`Welcome back, ${user ? user.firstName : 'Student'}`}
      subtitle="Access your registered EnglishGate hybrid classes, live Zoom rooms, and coursework."
      action={
        <Link href="/student/profile">
          <Button variant="outline" size="sm">
            <UserCheck className="h-4 w-4 mr-1.5" />
            My Student Profile
          </Button>
        </Link>
      }
    >
      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {studentMetrics.map((m) => {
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

      {/* Enrolled Courses */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {myCourses.map((c) => (
          <Card key={c.code} className="hover:border-blue-300 transition-colors">
            <CardHeader>
              <div className="flex items-center justify-between">
                <Badge variant="outline">{c.code}</Badge>
                <Badge variant="default">{c.mode}</Badge>
              </div>
              <CardTitle className="text-lg mt-2">{c.title}</CardTitle>
              <CardDescription>Instructor: {c.teacher}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex justify-between text-xs text-slate-600 mb-1">
                  <span>Course Progress</span>
                  <span className="font-semibold">{c.progress}% Completed</span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full bg-blue-900 rounded-full" style={{ width: `${c.progress}%` }}></div>
                </div>
              </div>

              <div className="rounded-lg bg-slate-50 p-3 text-xs flex items-center justify-between">
                <span className="text-slate-600">Next Class:</span>
                <span className="font-semibold text-slate-900">{c.nextSession}</span>
              </div>

              <div className="flex gap-2">
                <Button size="sm" className="flex-1">
                  <Video className="h-3.5 w-3.5 mr-1.5" />
                  Join Live Zoom
                </Button>
                <Button size="sm" variant="outline">
                  <FileText className="h-3.5 w-3.5 mr-1.5" />
                  Materials
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Payment Receipts in LKR */}
      <Card>
        <CardHeader>
          <CardTitle>Tuition & Fee Payment History</CardTitle>
          <CardDescription>All institute payments verified and recorded in Sri Lankan Rupees (LKR)</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Receipt No</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Payment Method</TableHead>
                <TableHead>Amount (LKR)</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Receipt</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paymentHistory.map((p) => (
                <TableRow key={p.receipt}>
                  <TableCell className="font-mono text-xs font-semibold">{p.receipt}</TableCell>
                  <TableCell className="text-xs text-slate-600">{p.date}</TableCell>
                  <TableCell className="font-medium">{p.course}</TableCell>
                  <TableCell className="text-xs text-slate-600">{p.method}</TableCell>
                  <TableCell className="font-bold text-blue-950">{formatLKR(p.amount)}</TableCell>
                  <TableCell>
                    <Badge variant="success">{p.status}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm">
                      <Download className="h-3.5 w-3.5 mr-1" />
                      PDF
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

export default function StudentDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={['STUDENT', 'ADMIN']}>
      <StudentDashboardContent />
    </ProtectedRoute>
  );
}

