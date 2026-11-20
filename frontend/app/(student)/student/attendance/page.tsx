'use client';

import React, { useState, useEffect } from 'react';
import {
  ClipboardCheck,
  CheckCircle2,
  Clock,
  XCircle,
  Calendar,
  BookOpen,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { ProtectedRoute } from '@/components/common/protected-route';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { LoadingIndicator } from '@/components/common/loading-indicator';
import { attendanceService, StudentSelfAttendanceResponse } from '@/services/attendance';

export default function StudentAttendancePage() {
  const [data, setData] = useState<StudentSelfAttendanceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAttendance = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await attendanceService.getMyAttendance();
      setData(res.data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to retrieve attendance history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAttendance();
  }, []);

  const summary = data?.summary || {
    totalSessions: 0,
    presentCount: 0,
    lateCount: 0,
    absentCount: 0,
    excusedCount: 0,
    attendanceRate: 100,
  };

  return (
    <ProtectedRoute allowedRoles={['STUDENT']}>
      <DashboardLayout
        currentRole="STUDENT"
        title="My Course Attendance Record"
        subtitle="Track your participation across live online Zoom sessions and physical classroom lectures."
        breadcrumbs={[
          { label: 'Student Hub', href: '/student/dashboard' },
          { label: 'Attendance Record' },
        ]}
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={loadAttendance}
            disabled={loading}
            className="text-xs gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </Button>
        }
      >
        <div className="space-y-6">
          {/* Summary KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-1 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Total Sessions
              </span>
              <p className="text-2xl font-black text-slate-900">{summary.totalSessions}</p>
              <span className="text-[10px] text-slate-500">Recorded Classes</span>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-1 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                Present
              </span>
              <p className="text-2xl font-black text-emerald-900">{summary.presentCount}</p>
              <span className="text-[10px] text-emerald-700 font-medium">Attended On Time</span>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-1 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
                Late
              </span>
              <p className="text-2xl font-black text-amber-900">{summary.lateCount}</p>
              <span className="text-[10px] text-amber-700 font-medium">Joined Delayed</span>
            </div>

            <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4 space-y-1 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700">
                Absent
              </span>
              <p className="text-2xl font-black text-rose-900">{summary.absentCount}</p>
              <span className="text-[10px] text-rose-700 font-medium">Missed Classes</span>
            </div>

            <div className="col-span-2 sm:col-span-1 rounded-xl border border-blue-200 bg-blue-50/50 p-4 space-y-1 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
                Attendance Rate
              </span>
              <p className="text-2xl font-black text-blue-950">{summary.attendanceRate}%</p>
              <div className="w-full bg-blue-200 h-1.5 rounded-full overflow-hidden mt-1">
                <div
                  className="bg-blue-600 h-full rounded-full transition-all duration-300"
                  style={{ width: `${summary.attendanceRate}%` }}
                />
              </div>
            </div>
          </div>

          {/* Attendance Log Table */}
          <Card className="border-slate-200 bg-white shadow-xs">
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="text-base font-bold text-slate-900">
                Class Participation History
              </CardTitle>
              <CardDescription className="text-xs">
                Verified attendance records recorded by your assigned teachers and center managers.
              </CardDescription>
            </CardHeader>

            <CardContent className="p-0">
              {loading ? (
                <div className="py-16">
                  <LoadingIndicator message="Loading your attendance records..." />
                </div>
              ) : error ? (
                <div className="p-8 text-center text-xs text-rose-600">{error}</div>
              ) : !data || data.records.length === 0 ? (
                <div className="py-16 text-center text-slate-400 space-y-2">
                  <ClipboardCheck className="h-10 w-10 text-slate-300 mx-auto" />
                  <p className="text-xs font-bold text-slate-700">No attendance records yet</p>
                  <p className="text-[11px] text-slate-400">
                    Your attendance entries marked by faculty will appear here.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {data.records.map((r, i) => (
                    <div
                      key={r.id || i}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-sm text-slate-900">
                            {r.courseTitle}
                          </span>
                          <Badge variant="outline" className="font-mono text-[10px]">
                            {r.courseCode}
                          </Badge>
                          <Badge variant="secondary" className="text-[10px]">
                            {r.sessionType}
                          </Badge>
                        </div>
                        <p className="text-xs text-slate-500 font-mono">
                          Session Date: <strong className="text-slate-800">{r.date}</strong>
                          {r.notes && (
                            <span className="ml-2 italic text-slate-400 font-sans">
                              &bull; {r.notes}
                            </span>
                          )}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Badge
                          variant={
                            r.status === 'PRESENT'
                              ? 'success'
                              : r.status === 'LATE'
                                ? 'warning'
                                : r.status === 'ABSENT'
                                  ? 'destructive'
                                  : 'info'
                          }
                          className="text-xs font-bold px-2.5 py-1"
                        >
                          {r.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}

