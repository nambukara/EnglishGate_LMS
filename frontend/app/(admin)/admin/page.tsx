'use client';

import React, { useState, useEffect } from 'react';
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
  Users,
  GraduationCap,
  Briefcase,
  Building,
  CreditCard,
  PlusCircle,
  Activity,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { apiService } from '@/services/api';
import { SystemHealthData, DatabaseHealthData } from '@/types';

export default function AdminDashboardPage() {
  const [sysHealth, setSysHealth] = useState<SystemHealthData | null>(null);
  const [dbHealth, setDbHealth] = useState<DatabaseHealthData | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);

  useEffect(() => {
    const fetchHealth = async () => {
      try {
        setHealthLoading(true);
        const [sysRes, dbRes] = await Promise.allSettled([
          apiService.getSystemHealth(),
          apiService.getDatabaseHealth(),
        ]);

        if (sysRes.status === 'fulfilled') setSysHealth(sysRes.value.data);
        if (dbRes.status === 'fulfilled') setDbHealth(dbRes.value.data);
      } catch {
        // Backend might be offline during initial client setup
      } finally {
        setHealthLoading(false);
      }
    };

    fetchHealth();
  }, []);

  const metrics = [
    {
      title: 'Enrolled Students',
      value: '204',
      subtitle: 'Hybrid & Physical classes',
      icon: GraduationCap,
      badge: '+12 this week',
      color: 'text-blue-700 bg-blue-50',
    },
    {
      title: 'Academic Teachers',
      value: '31',
      subtitle: 'Physical + Zoom instructors',
      icon: Briefcase,
      badge: 'Full staff',
      color: 'text-emerald-700 bg-emerald-50',
    },
    {
      title: 'Center Branches',
      value: '3 Centers',
      subtitle: 'Colombo, Kandy, Gampaha',
      icon: Building,
      badge: 'Operational',
      color: 'text-purple-700 bg-purple-50',
    },
    {
      title: 'Monthly Collection',
      value: formatLKR(1860000),
      subtitle: 'Fees received in LKR',
      icon: CreditCard,
      badge: 'Current Term',
      color: 'text-amber-700 bg-amber-50',
    },
  ];

  const studentSample = [
    { id: 'EG-STU-001', name: 'Kasun Jayawardena', course: 'IELTS Academic Masterclass', mode: 'Hybrid', feeStatus: 'Paid', feeLKR: 28500 },
    { id: 'EG-STU-002', name: 'Dilani Samarasinghe', course: 'Executive Spoken English', mode: 'Online (Zoom)', feeStatus: 'Paid', feeLKR: 18000 },
    { id: 'EG-STU-003', name: 'Naveen Mendis', course: 'Foundation Grammar Acceleration', mode: 'Physical (Colombo)', feeStatus: 'Pending', feeLKR: 14500 },
    { id: 'EG-STU-004', name: 'Anuki Fernando', course: 'IELTS General Training', mode: 'Hybrid', feeStatus: 'Paid', feeLKR: 28500 },
    { id: 'EG-STU-005', name: 'Buddhika Perera', course: 'Advanced Business English', mode: 'Physical (Kandy)', feeStatus: 'Paid', feeLKR: 22000 },
  ];

  return (
    <DashboardLayout
      currentRole="admin"
      breadcrumbs={[{ label: 'Admin Dashboard' }]}
      title="Institute Administration"
      subtitle="Overview of EnglishGate students, faculty, branch centers, and LKR revenues."
      action={
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            Generate Report
          </Button>
          <Button size="sm">
            <PlusCircle className="h-4 w-4 mr-1.5" />
            Add New Course
          </Button>
        </div>
      }
    >
      {/* Backend & Database Health Status Card */}
      <Card className="border-blue-200 bg-gradient-to-r from-blue-50/50 to-white">
        <CardContent className="p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-900 text-white">
                <Activity className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">API & Database Infrastructure Status</h4>
                <p className="text-xs text-slate-500">Live monitoring of Node/Express backend and MongoDB connection.</p>
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-slate-700">API Health:</span>
                {sysHealth?.status === 'ok' ? (
                  <Badge variant="success" className="gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Online ({sysHealth.version})
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="gap-1">
                    <Activity className="h-3 w-3 animate-spin" /> {healthLoading ? 'Checking...' : 'Standby / Local'}
                  </Badge>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-slate-700">MongoDB:</span>
                {dbHealth?.status === 'connected' ? (
                  <Badge variant="success" className="gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Connected
                  </Badge>
                ) : (
                  <Badge variant="warning" className="gap-1">
                    <AlertTriangle className="h-3 w-3" /> {healthLoading ? 'Probing...' : 'Ready / Configured'}
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {metrics.map((m) => {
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

      {/* Recent Student Registrations Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recent Student Registrations</CardTitle>
            <CardDescription>Sample data from the current student roster of 200+ learners</CardDescription>
          </div>
          <Button variant="outline" size="sm">
            View All Students
          </Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student ID</TableHead>
                <TableHead>Full Name</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Learning Mode</TableHead>
                <TableHead>Fee (LKR)</TableHead>
                <TableHead>Payment Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {studentSample.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-mono text-xs font-semibold">{s.id}</TableCell>
                  <TableCell className="font-medium">{s.name}</TableCell>
                  <TableCell>{s.course}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{s.mode}</Badge>
                  </TableCell>
                  <TableCell className="font-semibold text-slate-800">{formatLKR(s.feeLKR)}</TableCell>
                  <TableCell>
                    <Badge variant={s.feeStatus === 'Paid' ? 'success' : 'warning'}>
                      {s.feeStatus}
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

