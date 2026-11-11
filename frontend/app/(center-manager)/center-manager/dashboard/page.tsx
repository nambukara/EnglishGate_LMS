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
  Building,
  Users,
  Calendar,
  CreditCard,
  PlusCircle,
  MapPin,
  Clock,
  UserCheck,
} from 'lucide-react';
import { ProtectedRoute } from '@/components/common/protected-route';
import { useAuth } from '@/hooks/use-auth';

function CenterManagerDashboardContent() {
  const { user } = useAuth();

  const centerMetrics = [
    { title: 'Branch Location', value: 'Colombo Branch', subtitle: 'Branch Code: EG-CMB-01', icon: MapPin, color: 'text-blue-700 bg-blue-50' },
    { title: 'Active Classrooms', value: '6 Rooms', subtitle: 'Halls A1 - B3 in use', icon: Building, color: 'text-purple-700 bg-purple-50' },
    { title: 'Physical Students', value: '94 Learners', subtitle: 'Checked-in this week', icon: Users, color: 'text-emerald-700 bg-emerald-50' },
    { title: 'Counter Cash Today', value: formatLKR(142500), subtitle: 'Physical slip & cash receipts', icon: CreditCard, color: 'text-amber-700 bg-amber-50' },
  ];

  const physicalBatches = [
    {
      code: 'BAT-CMB-IEL-01',
      program: 'IELTS Academic Weekend Intensive',
      room: 'Lecture Hall A1 (Floor 2)',
      time: 'Sat & Sun 08:30 AM - 12:30 PM',
      teacher: 'Dr. Wickramasinghe',
      enrolled: 28,
      capacity: 30,
      status: 'In Session',
    },
    {
      code: 'BAT-CMB-SPK-02',
      program: 'Executive Spoken English Evening',
      room: 'Interactive Room B2',
      time: 'Mon & Wed 05:30 PM - 07:30 PM',
      teacher: 'Mr. David Silva',
      enrolled: 22,
      capacity: 25,
      status: 'Scheduled',
    },
    {
      code: 'BAT-CMB-FND-03',
      program: 'Grammar Foundation Batch C',
      room: 'Multimedia Lab 1',
      time: 'Tuesday 04:00 PM - 06:00 PM',
      teacher: 'Ms. Nimanthi Dias',
      enrolled: 20,
      capacity: 20,
      status: 'Full',
    },
  ];

  return (
    <DashboardLayout
      currentRole="CENTER_MANAGER"
      breadcrumbs={[{ label: 'Center Manager' }]}
      title={`Branch Operations — ${user ? user.firstName : 'Manager'}`}
      subtitle="Overseeing physical classrooms, weekend batches, counter collections, and on-premise logistics."
      action={
        <div className="flex gap-2">
          <Link href="/center-manager/students">
            <Button variant="outline" size="sm">
              <Users className="h-4 w-4 mr-1.5" />
              Branch Students
            </Button>
          </Link>
          <Link href="/center-manager/profile">
            <Button variant="outline" size="sm">
              <UserCheck className="h-4 w-4 mr-1.5" />
              Branch Profile
            </Button>
          </Link>
          <Link href="/admin/users/create">
            <Button size="sm">
              <PlusCircle className="h-4 w-4 mr-1.5" />
              Register Student
            </Button>
          </Link>
        </div>
      }
    >
      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {centerMetrics.map((m) => {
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

      {/* Physical Batches Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Physical Classroom Batches</CardTitle>
            <CardDescription>Colombo Center room allocations and occupancy rates</CardDescription>
          </div>
          <Badge variant="default">Term 1 • 2026</Badge>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Batch Code</TableHead>
                <TableHead>Program</TableHead>
                <TableHead>Allocated Hall</TableHead>
                <TableHead>Schedule</TableHead>
                <TableHead>Instructor</TableHead>
                <TableHead>Occupancy</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {physicalBatches.map((b) => (
                <TableRow key={b.code}>
                  <TableCell className="font-mono text-xs font-semibold">{b.code}</TableCell>
                  <TableCell className="font-medium">{b.program}</TableCell>
                  <TableCell className="text-xs text-slate-700">{b.room}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5 text-xs text-slate-600">
                      <Clock className="h-3.5 w-3.5 text-blue-600" />
                      {b.time}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs">{b.teacher}</TableCell>
                  <TableCell>
                    <span className="text-xs font-semibold text-slate-800">
                      {b.enrolled} / {b.capacity}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        b.status === 'In Session'
                          ? 'success'
                          : b.status === 'Full'
                            ? 'destructive'
                            : 'secondary'
                      }
                    >
                      {b.status}
                    </Badge>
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

export default function CenterManagerDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={['CENTER_MANAGER', 'ADMIN']}>
      <CenterManagerDashboardContent />
    </ProtectedRoute>
  );
}

