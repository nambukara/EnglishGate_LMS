'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Video,
  Calendar,
  Clock,
  ExternalLink,
  Play,
  AlertCircle,
  RefreshCw,
  Search,
  BookOpen,
  KeyRound,
  CheckCircle,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ProtectedRoute } from '@/components/common/protected-route';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { zoomService } from '@/services/zoom';
import { ZoomMeeting, ZoomRecording, JoinMeetingResponse } from '@/types';

export default function StudentClassesPage() {
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past' | 'recordings'>('upcoming');
  const [meetings, setMeetings] = useState<ZoomMeeting[]>([]);
  const [recordings, setRecordings] = useState<ZoomRecording[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [joinLoadingId, setJoinLoadingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activePlaybackUrl, setActivePlaybackUrl] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [meetingsData, recordingsData] = await Promise.all([
        zoomService.getMeetings(),
        zoomService.getRecordings(),
      ]);
      setMeetings(meetingsData || []);
      setRecordings(recordingsData || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load your online classes.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Handle Join Meeting
  const handleJoinClass = async (meeting: ZoomMeeting) => {
    const meetingId = meeting.id || (meeting as any)._id;
    setJoinLoadingId(meetingId);
    setError(null);

    try {
      const joinData: JoinMeetingResponse = await zoomService.joinMeeting(meetingId);
      if (joinData.joinUrl) {
        window.open(joinData.joinUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to join class at this time.';
      setError(msg);
    } finally {
      setJoinLoadingId(null);
    }
  };

  // Handle Watch Recording
  const handleWatchRecording = async (recording: ZoomRecording) => {
    const recId = recording.id || (recording as any)._id;
    setError(null);
    try {
      const access = await zoomService.getRecordingAccess(recId);
      if (access.playbackUrl) {
        window.open(access.playbackUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to open recording.';
      setError(msg);
    }
  };

  const now = new Date();
  const upcomingMeetings = meetings.filter((m) => {
    const start = new Date(m.startTime);
    const end = new Date(start.getTime() + m.durationMinutes * 60000);
    return end >= now && m.status !== 'CANCELLED' && m.status !== 'COMPLETED';
  });

  const pastMeetings = meetings.filter((m) => {
    const start = new Date(m.startTime);
    const end = new Date(start.getTime() + m.durationMinutes * 60000);
    return end < now || m.status === 'CANCELLED' || m.status === 'COMPLETED';
  });

  const filteredUpcoming = upcomingMeetings.filter((m) =>
    m.topic.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const filteredPast = pastMeetings.filter((m) =>
    m.topic.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const filteredRecordings = recordings.filter((r) =>
    r.zoomMeetingId.includes(searchQuery)
  );

  return (
    <ProtectedRoute allowedRoles={['STUDENT']}>
      <DashboardLayout
        currentRole="STUDENT"
        title="My Online Classes & Recordings"
        subtitle="Attend scheduled live Zoom classes and stream recorded lectures for your enrolled courses."
        breadcrumbs={[
          { label: 'Student Hub', href: '/student/dashboard' },
          { label: 'Online Classes' },
        ]}
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            disabled={isLoading}
            className="text-xs gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh Classes
          </Button>
        }
      >
        <div className="space-y-6">
          {/* Subscription or General Error Alert */}
          {error && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs font-medium text-amber-900 flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold text-amber-950">Notice Regarding Online Access</p>
                <p>{error}</p>
              </div>
              <button
                onClick={() => setError(null)}
                className="ml-auto text-amber-600 hover:text-amber-900 font-bold"
              >
                &times;
              </button>
            </div>
          )}

          {/* Navigation Tabs & Search */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 border-b border-slate-200 w-full sm:w-auto">
              <button
                onClick={() => setActiveTab('upcoming')}
                className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${activeTab === 'upcoming'
                  ? 'border-blue-900 text-blue-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
              >
                <Calendar className="h-4 w-4" />
                Upcoming Classes ({upcomingMeetings.length})
              </button>
              <button
                onClick={() => setActiveTab('past')}
                className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${activeTab === 'past'
                  ? 'border-blue-900 text-blue-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
              >
                <Clock className="h-4 w-4" />
                Past Classes ({pastMeetings.length})
              </button>
              <button
                onClick={() => setActiveTab('recordings')}
                className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${activeTab === 'recordings'
                  ? 'border-blue-900 text-blue-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
              >
                <Play className="h-4 w-4" />
                Lecture Recordings ({recordings.length})
              </button>
            </div>

            {/* Search */}
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <Input
                placeholder="Search classes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 h-8 text-xs bg-white"
              />
            </div>
          </div>

          {/* Tab 1: Upcoming Classes */}
          {activeTab === 'upcoming' && (
            <div>
              {filteredUpcoming.length === 0 ? (
                <Card className="border-slate-200">
                  <CardContent className="py-16 text-center">
                    <Video className="mx-auto h-12 w-12 text-slate-300" />
                    <h3 className="mt-3 text-sm font-semibold text-slate-900">No Upcoming Classes Scheduled</h3>
                    <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                      There are currently no live sessions scheduled for your enrolled courses. Check back soon or review available recordings.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {filteredUpcoming.map((m, idx) => {
                    const start = new Date(m.startTime);
                    const isLive = m.status === 'LIVE';
                    const canJoin = m.status !== 'CANCELLED';

                    return (
                      <Card key={m.id || (m as any)._id || m.zoomMeetingId || `stu-up-${idx}`} className="border-slate-200 shadow-sm flex flex-col justify-between">
                        <CardContent className="p-5 space-y-4">
                          {/* Status header */}
                          <div className="flex items-center justify-between">
                            {isLive ? (
                              <Badge className="bg-emerald-600 text-white border-transparent animate-pulse text-[11px] gap-1">
                                <span className="h-2 w-2 rounded-full bg-white inline-block"></span>
                                LIVE NOW
                              </Badge>
                            ) : (
                              <Badge variant="default" className="text-[11px]">
                                SCHEDULED
                              </Badge>
                            )}
                            <span className="text-[10px] text-slate-500 font-medium bg-slate-100 px-2 py-0.5 rounded flex items-center gap-1">
                              <ShieldCheck className="h-3 w-3 text-emerald-600" />
                              Authorized Only
                            </span>
                          </div>

                          {/* Course & Topic */}
                          <div>
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-900 mb-1">
                              <BookOpen className="h-3.5 w-3.5" />
                              <span>
                                {typeof m.courseId === 'object' && m.courseId !== null
                                  ? (m.courseId as any).title || (m.courseId as any).code
                                  : 'Enrolled Course'}
                              </span>
                            </div>
                            <h3 className="text-sm font-bold text-slate-900 line-clamp-2">{m.topic}</h3>
                            {m.agenda && (
                              <p className="text-xs text-slate-500 mt-1 line-clamp-2">{m.agenda}</p>
                            )}
                          </div>

                          {/* Schedule info */}
                          <div className="space-y-1.5 text-xs text-slate-600 border-t border-slate-100 pt-3">
                            <div className="flex items-center gap-2">
                              <Calendar className="h-3.5 w-3.5 text-slate-400" />
                              <span>
                                {start.toLocaleDateString('en-US', {
                                  weekday: 'short',
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric',
                                  timeZone: 'Asia/Colombo',
                                })}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Clock className="h-3.5 w-3.5 text-slate-400" />
                              <span>
                                {start.toLocaleTimeString('en-US', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                  timeZone: 'Asia/Colombo',
                                })}{' '}
                                ({m.durationMinutes} mins)
                              </span>
                            </div>
                          </div>

                          {/* Join Action */}
                          <div className="pt-2 border-t border-slate-100">
                            {canJoin ? (
                              <Button
                                size="sm"
                                onClick={() => handleJoinClass(m)}
                                disabled={joinLoadingId === (m.id || (m as any)._id)}
                                className="w-full bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold gap-1.5 h-9 shadow-sm"
                              >
                                {joinLoadingId === (m.id || (m as any)._id) ? (
                                  <>
                                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                                    Connecting to Class...
                                  </>
                                ) : (
                                  <>
                                    <ExternalLink className="h-3.5 w-3.5" />
                                    Join Live Class
                                  </>
                                )}
                              </Button>
                            ) : (
                              <div className="text-center py-1.5 bg-slate-50 rounded-lg border border-slate-200">
                                <span className="text-[11px] font-medium text-slate-500">
                                  Class is currently closed or cancelled
                                </span>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Past Classes */}
          {activeTab === 'past' && (
            <div>
              {filteredPast.length === 0 ? (
                <Card className="border-slate-200">
                  <CardContent className="py-12 text-center text-xs text-slate-500">
                    No past classes recorded yet.
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-3">
                  {filteredPast.map((m, idx) => {
                    const start = new Date(m.startTime);
                    return (
                      <div
                        key={m.id || (m as any)._id || m.zoomMeetingId || `stu-past-${idx}`}
                        className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border border-slate-200 bg-white gap-3 shadow-xs"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-blue-900">
                              {typeof m.courseId === 'object' && m.courseId !== null
                                ? (m.courseId as any).title
                                : 'Course Class'}
                            </span>
                            <Badge variant="secondary" className="text-[10px]">
                              {m.status}
                            </Badge>
                          </div>
                          <h4 className="text-sm font-bold text-slate-900">{m.topic}</h4>
                          <div className="flex items-center gap-3 text-xs text-slate-500">
                            <span>
                              {start.toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                                timeZone: 'Asia/Colombo',
                              })}
                            </span>
                            <span>•</span>
                            <span>{m.durationMinutes} mins</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <CheckCircle className="h-4 w-4 text-slate-400" />
                          <span className="text-xs text-slate-500 font-medium">Completed</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Lecture Recordings */}
          {activeTab === 'recordings' && (
            <div>
              {filteredRecordings.length === 0 ? (
                <Card className="border-slate-200">
                  <CardContent className="py-16 text-center">
                    <Play className="mx-auto h-12 w-12 text-slate-300" />
                    <h3 className="mt-3 text-sm font-semibold text-slate-900">No Published Recordings Available</h3>
                    <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                      When your instructor publishes class recordings, you will be able to watch them directly here.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {filteredRecordings.map((r, idx) => {
                    const recStart = new Date(r.recordingStart);
                    return (
                      <Card key={r.id || (r as any)._id || r.recordingId || `stu-rec-${idx}`} className="border-slate-200 shadow-sm flex flex-col justify-between">
                        <CardContent className="p-5 space-y-4">
                          <div className="flex items-center justify-between">
                            <Badge variant="success" className="text-[11px] gap-1">
                              <Play className="h-3 w-3" />
                              RECORDING READY
                            </Badge>
                            <span className="text-xs text-slate-500 font-medium">
                              {r.durationMinutes} mins
                            </span>
                          </div>

                          <div>
                            <h4 className="text-sm font-bold text-slate-900">
                              {typeof r.courseId === 'object' && r.courseId !== null
                                ? (r.courseId as any).title
                                : 'Course Class Recording'}
                            </h4>
                            <p className="text-xs text-slate-500 mt-1">
                              Recorded on{' '}
                              {recStart.toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                                timeZone: 'Asia/Colombo',
                              })}
                            </p>
                          </div>

                          <div className="pt-2 border-t border-slate-100">
                            <Button
                              size="sm"
                              onClick={() => handleWatchRecording(r)}
                              className="w-full bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold gap-1.5 h-9"
                            >
                              <Play className="h-3.5 w-3.5 fill-white" />
                              Watch Recording
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
