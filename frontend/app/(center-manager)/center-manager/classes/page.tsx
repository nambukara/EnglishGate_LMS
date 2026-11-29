'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Video,
  Calendar,
  Clock,
  RefreshCw,
  Search,
  BookOpen,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ProtectedRoute } from '@/components/common/protected-route';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { zoomService } from '@/services/zoom';
import { ZoomMeeting } from '@/types';

export default function CenterManagerClassesPage() {
  const [meetings, setMeetings] = useState<ZoomMeeting[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await zoomService.getMeetings();
      setMeetings(data || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load branch class schedule.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredMeetings = meetings.filter((m) =>
    m.topic.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.zoomMeetingId.includes(searchQuery)
  );

  return (
    <ProtectedRoute allowedRoles={['CENTER_MANAGER', 'ADMIN']}>
      <DashboardLayout
        currentRole="CENTER_MANAGER"
        title="Branch Online Classes Timetable"
        subtitle="Read-only institutional schedule of live Zoom classes and sessions across centers."
        breadcrumbs={[
          { label: 'Center Operations', href: '/center-manager/dashboard' },
          { label: 'Live Classes' },
        ]}
        isLoading={isLoading}
        loadingMessage="Loading branch class timetables..."
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            disabled={isLoading}
            className="text-xs gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh Timetable
          </Button>
        }
      >
        <div className="space-y-6">
          {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      {/* Search Filter */}
      <div className="flex justify-between items-center">
        <div className="relative w-72">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <Input
            placeholder="Search topic or course..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 h-8 text-xs bg-white"
          />
        </div>
        <span className="text-xs text-slate-500 font-medium">
          Showing {filteredMeetings.length} scheduled sessions
        </span>
      </div>

      {/* Schedule Table */}
      <Card className="border-slate-200 shadow-sm">
        <CardContent className="p-0">
          {filteredMeetings.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-500">
              No online classes recorded in the schedule.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-[11px] font-semibold text-slate-700 uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Course & Topic</th>
                    <th className="px-4 py-3">Scheduled Date & Time</th>
                    <th className="px-4 py-3">Duration</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Meeting ID</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredMeetings.map((m, idx) => {
                    const start = new Date(m.startTime);
                    const isLive = m.status === 'LIVE';

                    return (
                      <tr key={m.id || (m as any)._id || m.zoomMeetingId || `cm-zm-${idx}`} className="hover:bg-slate-50/50">
                        <td className="px-4 py-3">
                          <span className="font-bold text-slate-900 block">{m.topic}</span>
                          <span className="text-[11px] text-blue-900 font-medium flex items-center gap-1 mt-0.5">
                            <BookOpen className="h-3 w-3" />
                            {typeof m.courseId === 'object' && m.courseId !== null
                              ? (m.courseId as any).title
                              : 'Course Class'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5 font-medium text-slate-900">
                            <Calendar className="h-3.5 w-3.5 text-slate-400" />
                            {start.toLocaleDateString('en-US', {
                              weekday: 'short',
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                              timeZone: 'Asia/Colombo',
                            })}
                          </div>
                          <div className="flex items-center gap-1.5 text-slate-500 text-[11px] mt-0.5">
                            <Clock className="h-3 w-3 text-slate-400" />
                            {start.toLocaleTimeString('en-US', {
                              hour: '2-digit',
                              minute: '2-digit',
                              timeZone: 'Asia/Colombo',
                            })}{' '}
                            (Asia/Colombo)
                          </div>
                        </td>
                        <td className="px-4 py-3 font-medium">{m.durationMinutes} mins</td>
                        <td className="px-4 py-3">
                          <Badge
                            variant={
                              isLive
                                ? 'success'
                                : m.status === 'SCHEDULED'
                                ? 'default'
                                : m.status === 'CANCELLED'
                                ? 'destructive'
                                : 'secondary'
                            }
                            className="text-[10px]"
                          >
                            {m.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-slate-500">
                          {m.zoomMeetingId}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
