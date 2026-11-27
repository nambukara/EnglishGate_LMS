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
          <button
            onClick={loadAttendance}
            disabled={loading}
            className="text-xs font-bold text-slate-700 border border-indigo-200/80 bg-white hover:bg-indigo-50/50 rounded-full px-4 h-9.5 transition-all flex items-center gap-2 cursor-pointer shadow-xs disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-[#2563eb] ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        }
      >
        <div className="space-y-6">
          {/* Summary KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="rounded-[1.75rem] border border-indigo-100 bg-white p-5 space-y-1 shadow-sm shadow-blue-500/5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Total Sessions
              </span>
              <p className="text-2xl font-black text-slate-900 tracking-tight">{summary.totalSessions}</p>
              <span className="text-[11px] text-slate-500 font-medium">Recorded Classes</span>
            </div>

            <div className="rounded-[1.75rem] border border-emerald-100 bg-emerald-50/40 p-5 space-y-1 shadow-sm shadow-blue-500/5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 block">
                Present
              </span>
              <p className="text-2xl font-black text-emerald-950 tracking-tight">{summary.presentCount}</p>
              <span className="text-[11px] text-emerald-700 font-medium">Attended Sessions</span>
            </div>

            <div className="rounded-[1.75rem] border border-rose-100 bg-rose-50/40 p-5 space-y-1 shadow-sm shadow-blue-500/5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 block">
                Absent
              </span>
              <p className="text-2xl font-black text-rose-950 tracking-tight">{summary.absentCount}</p>
              <span className="text-[11px] text-rose-700 font-medium">Missed Sessions</span>
            </div>

            <div className="rounded-[1.75rem] border border-indigo-100 bg-indigo-50/40 p-5 space-y-1 shadow-sm shadow-blue-500/5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#2563eb] block">
                Attendance Rate
              </span>
              <p className="text-2xl font-black text-slate-900 tracking-tight">{summary.attendanceRate}%</p>
              <div className="w-full bg-indigo-200/60 h-2 rounded-full overflow-hidden mt-1.5">
                <div
                  className="bg-gradient-to-r from-[#2563eb] to-[#3b82f6] h-full rounded-full transition-all duration-300"
                  style={{ width: `${summary.attendanceRate}%` }}
                />
              </div>
            </div>
          </div>

          {/* Attendance Log Card */}
          <div className="rounded-[2rem] border border-indigo-100/70 bg-white p-6 shadow-sm shadow-blue-500/5">
            <div className="pb-4 border-b border-slate-100">
              <h3 className="text-base font-extrabold text-slate-900">
                Class Participation History
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Verified attendance records recorded by your assigned teachers and center managers.
              </p>
            </div>

            <div className="pt-2">
              {loading ? (
                <div className="py-16">
                  <LoadingIndicator message="Loading your attendance records..." />
                </div>
              ) : error ? (
                <div className="p-8 text-center text-xs text-rose-600 font-medium">{error}</div>
              ) : !data || data.records.length === 0 ? (
                <div className="py-16 text-center text-slate-400 space-y-2">
                  <ClipboardCheck className="h-10 w-10 text-indigo-200 mx-auto" />
                  <p className="text-sm font-bold text-slate-700">No attendance records yet</p>
                  <p className="text-xs text-slate-400">
                    Your attendance entries marked by faculty will appear here.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {data.records.map((r, i) => (
                    <div
                      key={r.id || i}
                      className="py-4 px-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-indigo-50/20 rounded-2xl transition-colors"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-extrabold text-sm text-slate-900">
                            {r.courseTitle}
                          </span>
                          <span className="font-mono text-[10px] font-bold text-[#2563eb] bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-100">
                            {r.courseCode}
                          </span>
                          <span className="text-[10px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                            {r.sessionType}
                          </span>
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
                        <span
                          className={`text-xs font-bold px-3 py-1 rounded-full ${
                            r.status === 'PRESENT'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : r.status === 'LATE'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : r.status === 'ABSENT'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                          }`}
                        >
                          {r.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
