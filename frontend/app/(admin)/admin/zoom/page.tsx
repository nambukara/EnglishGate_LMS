'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Video,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Calendar,
  Clock,
  RefreshCw,
  ExternalLink,
  Play,
  Eye,
  EyeOff,
  Search,
  ShieldCheck,
  Server,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ProtectedRoute } from '@/components/common/protected-route';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { zoomService } from '@/services/zoom';
import { sanitizeUrl } from '@/lib/utils';
import { ZoomMeeting, ZoomRecording, ZoomIntegrationStatus } from '@/types';

export default function AdminZoomPage() {
  const [activeTab, setActiveTab] = useState<'meetings' | 'recordings'>('meetings');
  const [integrationStatus, setIntegrationStatus] = useState<ZoomIntegrationStatus | null>(null);
  const [meetings, setMeetings] = useState<ZoomMeeting[]>([]);
  const [recordings, setRecordings] = useState<ZoomRecording[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [statusData, meetingsData, recordingsData] = await Promise.all([
        zoomService.getIntegrationStatus(),
        zoomService.getMeetings(),
        zoomService.getRecordings(),
      ]);

      setIntegrationStatus(statusData);
      setMeetings(meetingsData || []);
      setRecordings(recordingsData || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load Zoom management data.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Handle Cancel Meeting
  const handleCancelMeeting = async (id: string) => {
    if (!confirm('Are you sure you want to cancel this online class?')) return;
    try {
      await zoomService.cancelMeeting(id);
      loadData();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to cancel meeting.');
    }
  };

  // Handle Toggle Publish
  const handleTogglePublish = async (recording: ZoomRecording) => {
    try {
      const recId = recording.id || (recording as any)._id;
      if (recording.published) {
        await zoomService.unpublishRecording(recId);
      } else {
        await zoomService.publishRecording(recId);
      }
      loadData();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to update recording status.');
    }
  };

  const filteredMeetings = meetings.filter((m) => {
    const matchesStatus = statusFilter === 'ALL' || m.status === statusFilter;
    const matchesSearch =
      m.topic.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.zoomMeetingId.includes(searchQuery);
    return matchesStatus && matchesSearch;
  });

  return (
    <ProtectedRoute allowedRoles={['ADMIN']}>
      <DashboardLayout
        currentRole="ADMIN"
        title="Institutional Zoom Management"
        subtitle="Monitor Zoom Server-to-Server OAuth connectivity, oversee all course schedules, and manage cloud recordings."
        breadcrumbs={[
          { label: 'Admin Console', href: '/admin/dashboard' },
          { label: 'Zoom Integration' },
        ]}
        isLoading={isLoading}
        loadingMessage="Connecting to Zoom infrastructure & schedules..."
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            disabled={isLoading}
            className="text-xs gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh Status
          </Button>
        }
      >
        <div className="space-y-6">
          {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      {/* Integration Status Card */}
      <Card className="border-slate-200 shadow-sm bg-gradient-to-r from-slate-50 to-white">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Server className="h-5 w-5 text-blue-900" />
              <CardTitle className="text-base font-bold text-slate-900">
                Zoom API & Server-to-Server OAuth Status
              </CardTitle>
            </div>
            {integrationStatus?.status === 'CONNECTED' ? (
              <Badge variant="success" className="gap-1 text-xs">
                <CheckCircle className="h-3.5 w-3.5" />
                CONNECTED & ACTIVE
              </Badge>
            ) : integrationStatus?.status === 'PARTIALLY_CONFIGURED' ? (
              <Badge variant="warning" className="gap-1 text-xs">
                <AlertTriangle className="h-3.5 w-3.5" />
                PARTIALLY CONFIGURED
              </Badge>
            ) : (
              <Badge variant="destructive" className="gap-1 text-xs">
                <XCircle className="h-3.5 w-3.5" />
                NOT CONFIGURED
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div className="p-3 bg-white rounded-lg border border-slate-200">
              <span className="text-slate-500 block">Account ID:</span>
              <span className="font-semibold text-slate-900">
                {integrationStatus?.hasAccountId ? '✓ Configured' : '✗ Missing'}
              </span>
            </div>
            <div className="p-3 bg-white rounded-lg border border-slate-200">
              <span className="text-slate-500 block">Client ID & Secret:</span>
              <span className="font-semibold text-slate-900">
                {integrationStatus?.hasClientId && integrationStatus?.hasClientSecret
                  ? '✓ Configured'
                  : '✗ Missing'}
              </span>
            </div>
            <div className="p-3 bg-white rounded-lg border border-slate-200">
              <span className="text-slate-500 block">Webhook Secret Token:</span>
              <span className="font-semibold text-slate-900">
                {integrationStatus?.hasWebhookSecret ? '✓ Verified' : '✗ Missing'}
              </span>
            </div>
            <div className="p-3 bg-white rounded-lg border border-slate-200">
              <span className="text-slate-500 block">Target Zoom Endpoint:</span>
              <span className="font-semibold text-slate-900 font-mono text-[11px]">
                {integrationStatus?.apiBaseUrl || 'https://api.zoom.us/v2'}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs & Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('meetings')}
            className={`pb-2 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'meetings' ? 'bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white shadow-md shadow-blue-500/20' : 'bg-white border border-blue-100 text-slate-600 hover:bg-blue-50/50'
            }`}
          >
            <Calendar className="h-4 w-4" />
            All Scheduled Classes ({meetings.length})
          </button>
          <button
            onClick={() => setActiveTab('recordings')}
            className={`pb-2 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'recordings' ? 'bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white shadow-md shadow-blue-500/20' : 'bg-white border border-blue-100 text-slate-600 hover:bg-blue-50/50'
            }`}
          >
            <Play className="h-4 w-4" />
            Cloud Recordings ({recordings.length})
          </button>
        </div>

        {/* Status Filter and Search */}
        <div className="flex items-center gap-2">
          {activeTab === 'meetings' && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="SCHEDULED">Scheduled</option>
              <option value="LIVE">Live</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          )}

          <div className="relative w-48 sm:w-60">
            <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
            <Input
              placeholder="Search topic or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 h-8 text-xs bg-white"
            />
          </div>
        </div>
      </div>

      {/* Tab 1: Meetings Table */}
      {activeTab === 'meetings' && (
        <Card className="border-slate-200">
          <CardContent className="p-0">
            {filteredMeetings.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500">
                No classes match the current filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 text-[11px] font-semibold text-slate-700 uppercase tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3">Topic & Course</th>
                      <th className="px-4 py-3">Schedule (Asia/Colombo)</th>
                      <th className="px-4 py-3">Meeting ID</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredMeetings.map((m, idx) => {
                      const start = new Date(m.startTime);
                      const isLive = m.status === 'LIVE';

                      return (
                        <tr key={m.id || (m as any)._id || m.zoomMeetingId || `adm-zm-${idx}`} className="hover:bg-slate-50/50">
                          <td className="px-4 py-3">
                            <span className="font-bold text-slate-900 block">{m.topic}</span>
                            <span className="text-[11px] text-blue-900 font-medium">
                              {typeof m.courseId === 'object' && m.courseId !== null
                                ? (m.courseId as any).title
                                : 'Course Class'}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div>
                              {start.toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                                timeZone: 'Asia/Colombo',
                              })}
                            </div>
                            <div className="text-slate-400">
                              {start.toLocaleTimeString('en-US', {
                                hour: '2-digit',
                                minute: '2-digit',
                                timeZone: 'Asia/Colombo',
                              })}{' '}
                              ({m.durationMinutes}m)
                            </div>
                          </td>
                          <td className="px-4 py-3 font-mono text-[11px]">{m.zoomMeetingId}</td>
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
                          <td className="px-4 py-3 text-right space-x-2">
                            {sanitizeUrl(m.startUrl) && (
                              <a
                                href={sanitizeUrl(m.startUrl)!}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] text-blue-900 hover:underline font-semibold"
                              >
                                <ExternalLink className="h-3 w-3" />
                                Host
                              </a>
                            )}
                            {m.status !== 'CANCELLED' && (
                              <button
                                onClick={() => handleCancelMeeting(m.id || (m as any)._id)}
                                className="text-[11px] text-red-600 hover:underline font-medium"
                              >
                                Cancel
                              </button>
                            )}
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
      )}

      {/* Tab 2: Recordings Oversight */}
      {activeTab === 'recordings' && (
        <Card className="border-slate-200">
          <CardContent className="p-0">
            {recordings.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500">
                No cloud recordings stored in the system yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 text-[11px] font-semibold text-slate-700 uppercase tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3">Meeting ID & Course</th>
                      <th className="px-4 py-3">Recorded Date</th>
                      <th className="px-4 py-3">Duration</th>
                      <th className="px-4 py-3">Student Visibility</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recordings.map((r, idx) => {
                      const recDate = new Date(r.recordingStart);
                      return (
                        <tr key={r.id || (r as any)._id || r.recordingId || `adm-rec-${idx}`} className="hover:bg-slate-50/50">
                          <td className="px-4 py-3">
                            <span className="font-mono font-bold text-slate-900 block">
                              {r.zoomMeetingId}
                            </span>
                            <span className="text-[11px] text-blue-900 font-medium">
                              {typeof r.courseId === 'object' && r.courseId !== null
                                ? (r.courseId as any).title
                                : 'Assigned Course'}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            {recDate.toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                              timeZone: 'Asia/Colombo',
                            })}
                          </td>
                          <td className="px-4 py-3">{r.durationMinutes} mins</td>
                          <td className="px-4 py-3">
                            <Badge
                              variant={r.published ? 'success' : 'outline'}
                              className="text-[10px] gap-1"
                            >
                              {r.published ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                              {r.published ? 'Published' : 'Hidden'}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-right space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleTogglePublish(r)}
                              className="text-[11px] h-7 px-2"
                            >
                              {r.published ? 'Unpublish' : 'Publish'}
                            </Button>
                            {sanitizeUrl(r.playbackUrl) && (
                              <a
                                href={sanitizeUrl(r.playbackUrl)!}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] text-blue-900 hover:underline font-semibold"
                              >
                                <ExternalLink className="h-3 w-3" />
                                Preview
                              </a>
                            )}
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
      )}
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
