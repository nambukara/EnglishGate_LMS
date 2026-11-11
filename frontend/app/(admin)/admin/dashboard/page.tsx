'use client';

import React, { useState, useEffect } from 'react';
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
  Users,
  GraduationCap,
  Briefcase,
  Building,
  CreditCard,
  UserPlus,
  Activity,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { apiService } from '@/services/api';
import { usersApi } from '@/services/users';
import { SystemHealthData, DatabaseHealthData, User } from '@/types';
import { ProtectedRoute } from '@/components/common/protected-route';

function AdminDashboardContent() {
  const [sysHealth, setSysHealth] = useState<SystemHealthData | null>(null);
  const [dbHealth, setDbHealth] = useState<DatabaseHealthData | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [recentUsers, setRecentUsers] = useState<User[]>([]);

  useEffect(() => {
    const fetchHealthAndUsers = async () => {
      try {
        setHealthLoading(true);
        const [sysRes, dbRes, usersRes] = await Promise.allSettled([
          apiService.getSystemHealth(),
          apiService.getDatabaseHealth(),
          usersApi.getUsers({ limit: 5 }),
        ]);

        if (sysRes.status === 'fulfilled') setSysHealth(sysRes.value.data);
        if (dbRes.status === 'fulfilled') setDbHealth(dbRes.value.data);
        if (usersRes.status === 'fulfilled') setRecentUsers(usersRes.value.data);
      } catch {
        // Handled gracefully
      } finally {
        setHealthLoading(false);
      }
    };

    fetchHealthAndUsers();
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
      badge: 'Full faculty',
      color: 'text-emerald-700 bg-emerald-50',
    },
    {
      title: 'Center Branches',
      value: '3 Centers',
      subtitle: 'Colombo, Kandy, Gampaha',
      icon: Building,
      badge: 'Active Operations',
      color: 'text-purple-700 bg-purple-50',
    },
    {
      title: 'Monthly Collection',
      value: formatLKR(1860000),
      subtitle: 'Fees received in LKR',
      icon: CreditCard,
      badge: 'Term 1 • 2026',
      color: 'text-amber-700 bg-amber-50',
    },
  ];

  return (
    <DashboardLayout
      currentRole="ADMIN"
      breadcrumbs={[{ label: 'Admin Dashboard' }]}
      title="Institute Administration"
      subtitle="Overview of EnglishGate users, faculty, branch centers, and system security."
      action={
        <div className="flex gap-2">
          <Link href="/admin/users">
            <Button variant="outline" size="sm">
              <Users className="h-4 w-4 mr-1.5" />
              Manage All Users
            </Button>
          </Link>
          <Link href="/admin/users/create">
            <Button size="sm">
              <UserPlus className="h-4 w-4 mr-1.5" />
              Create Staff / User
            </Button>
          </Link>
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

      {/* Recent User Directory Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recent Accounts & Registrations</CardTitle>
            <CardDescription>Real-time view of recently created student and staff accounts</CardDescription>
          </div>
          <Link href="/admin/users">
            <Button variant="outline" size="sm">
              View Full Directory
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User ID / Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Phone Number (SL)</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Account Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentUsers.length > 0 ? (
                recentUsers.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="font-semibold">
                      {u.firstName} {u.lastName}
                    </TableCell>
                    <TableCell className="text-xs text-slate-600">{u.email}</TableCell>
                    <TableCell className="font-mono text-xs">{u.phoneNumber}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          u.role === 'ADMIN'
                            ? 'default'
                            : u.role === 'TEACHER'
                              ? 'secondary'
                              : u.role === 'STUDENT'
                                ? 'success'
                                : 'warning'
                        }
                      >
                        {u.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          u.status === 'ACTIVE'
                            ? 'success'
                            : u.status === 'SUSPENDED'
                              ? 'destructive'
                              : 'secondary'
                        }
                      >
                        {u.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-sm text-slate-500 py-6">
                    Connect backend or seed initial accounts using <code className="text-xs font-mono bg-slate-100 px-1 py-0.5 rounded">npm run seed:admin</code>.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}

export default function AdminDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={['ADMIN']}>
      <AdminDashboardContent />
    </ProtectedRoute>
  );
}

