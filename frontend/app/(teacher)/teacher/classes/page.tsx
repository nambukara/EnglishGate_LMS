'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Video,
  Calendar,
  Clock,
  Plus,
  ExternalLink,
  Copy,
  Check,
  AlertTriangle,
  Play,
  Share2,
  Eye,
  EyeOff,
  Trash2,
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
import { coursesService, coursesApi } from '@/services/courses';
import { ZoomMeeting, ZoomRecording, Course } from '@/types';

export default function TeacherClassesPage() {
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past' | 'recordings'>('upcoming');
  const [meetings, setMeetings] = useState<ZoomMeeting[]>([]);
  const [recordings, setRecordings] = useState<ZoomRecording[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Modal states
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [cancelModalMeeting, setCancelModalMeeting] = useState<ZoomMeeting | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Schedule Form State
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [topic, setTopic] = useState('');
  const [agenda, setAgenda] = useState('');
  const [startDate, setStartDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('60');
  const [passcode, setPasscode] = useState(() => Math.floor(100000 + Math.random() * 900000).toString());
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load Data
  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [meetingsData, recordingsData, coursesRes] = await Promise.all([
        zoomService.getMeetings(),
        zoomService.getRecordings(),
        coursesService.getCourses({ myCourses: true }),
      ]);

      let assignedCourses = coursesRes.data || [];
      if (assignedCourses.length === 0) {
        try {
          const myRes = await coursesApi.getMyAssignedCourses();
          if (myRes.data && myRes.data.length > 0) {
            assignedCourses = myRes.data;
          }
        } catch {
          // Keep empty if none assigned
        }
      }

      setMeetings(meetingsData || []);
      setRecordings(recordingsData || []);
      setCourses(assignedCourses);

      if (assignedCourses.length > 0) {
        setSelectedCourseId((prev) => prev || assignedCourses[0].id);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load online classes.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Handle Copy Link
  const handleCopyLink = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  // Schedule Meeting Handler
  const handleScheduleMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourseId || !topic.trim() || !startDate || !startTime) {
      setError('Please fill in all required fields (Course, Topic, Date, and Time).');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      // Build ISO string explicitly in Asia/Colombo (+05:30) timezone
      const combinedDateTime = new Date(`${startDate}T${startTime}:00+05:30`).toISOString();

      await zoomService.createMeeting({
        courseId: selectedCourseId,
        topic: topic.trim(),
        agenda: agenda.trim() || undefined,
        startTime: combinedDateTime,
        durationMinutes: parseInt(durationMinutes, 10) || 60,
        passcode: passcode.trim() || undefined,
        timezone: 'Asia/Colombo',
      });

      setSuccessMessage('Online class scheduled and synchronized with Zoom successfully!');
      setIsScheduleModalOpen(false);
      setTopic('');
      setAgenda('');
      setStartDate('');
      setStartTime('');
      setTimeout(() => setSuccessMessage(null), 4000);
      loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to schedule Zoom meeting.';
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Cancel Meeting Handler
  const handleCancelMeeting = async () => {
    if (!cancelModalMeeting) return;
    setIsSubmitting(true);
    try {
      await zoomService.cancelMeeting(cancelModalMeeting.id || (cancelModalMeeting as any)._id);
      setSuccessMessage('Meeting cancelled successfully.');
      setCancelModalMeeting(null);
      setTimeout(() => setSuccessMessage(null), 3000);
      loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to cancel meeting.';
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle Recording Publish Handler
  const handleTogglePublish = async (recording: ZoomRecording) => {
    try {
      const recId = recording.id || (recording as any)._id;
      if (recording.published) {
        await zoomService.unpublishRecording(recId);
        setSuccessMessage('Recording unpublished from student portal.');
      } else {
        await zoomService.publishRecording(recId);
        setSuccessMessage('Recording published! Eligible enrolled students can now watch it.');
      }
      setTimeout(() => setSuccessMessage(null), 3500);
      loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update recording status.';
      setError(msg);
    }
  };

  // Filter meetings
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
    <ProtectedRoute allowedRoles={['TEACHER', 'ADMIN']}>
      <DashboardLayout
        currentRole="TEACHER"
        title="Live Class Scheduling & Host Studio"
        subtitle="Schedule live Zoom lectures, start teacher host sessions, and sync cloud recordings for students."
        breadcrumbs={[
          { label: 'Teacher Studio', href: '/teacher/dashboard' },
          { label: 'Online Classes' },
        ]}
        isLoading={isLoading}
        loadingMessage="Loading live class schedules & cloud recordings..."
        action={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={loadData}
              disabled={isLoading}
              className="text-xs gap-1.5"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button
              size="sm"
              onClick={() => setIsScheduleModalOpen(true)}
              className="bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white shadow-md shadow-blue-500/20 text-xs gap-1.5"
            >
              <Plus className="h-4 w-4" />
              Schedule Online Class
            </Button>
          </div>
        }
      >
        <div className="space-y-6">
          {/* Notifications */}
      {successMessage && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-4 text-xs font-medium text-emerald-800 flex items-center justify-between">
          <span>{successMessage}</span>
          <button onClick={() => setSuccessMessage(null)} className="text-emerald-600 hover:text-emerald-900">
            &times;
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-xs font-medium text-red-800 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-600 hover:text-red-900">
            &times;
          </button>
        </div>
      )}

      {/* Controls & Tabs */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => setActiveTab('upcoming')}
            className={`px-5 py-2.5 text-xs font-bold rounded-full transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'upcoming'
                ? 'bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white shadow-md shadow-blue-500/20'
                : 'bg-white border border-blue-100 text-slate-600 hover:bg-blue-50/50'
            }`}
          >
            <Calendar className="h-4 w-4" />
            Upcoming Classes ({upcomingMeetings.length})
          </button>
          <button
            onClick={() => setActiveTab('past')}
            className={`px-5 py-2.5 text-xs font-bold rounded-full transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'past'
                ? 'bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white shadow-md shadow-blue-500/20'
                : 'bg-white border border-blue-100 text-slate-600 hover:bg-blue-50/50'
            }`}
          >
            <Clock className="h-4 w-4" />
            Previous Classes ({pastMeetings.length})
          </button>
          <button
            onClick={() => setActiveTab('recordings')}
            className={`px-5 py-2.5 text-xs font-bold rounded-full transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'recordings'
                ? 'bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white shadow-md shadow-blue-500/20'
                : 'bg-white border border-blue-100 text-slate-600 hover:bg-blue-50/50'
            }`}
          >
            <Play className="h-4 w-4" />
            Cloud Recordings ({recordings.length})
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
                <h3 className="mt-3 text-sm font-semibold text-slate-900">No Upcoming Classes</h3>
                <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                  You do not have any scheduled online classes right now. Click the button below to schedule a new Zoom session.
                </p>
                <Button
                  size="sm"
                  onClick={() => setIsScheduleModalOpen(true)}
                  className="mt-4 bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white shadow-md shadow-blue-500/20 text-xs gap-1.5"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Schedule Class
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredUpcoming.map((m, idx) => {
                const start = new Date(m.startTime);
                const isLive = m.status === 'LIVE';

                return (
                  <Card key={m.id || (m as any)._id || m.zoomMeetingId || `up-${idx}`} className="border-slate-200 shadow-sm flex flex-col justify-between">
                    <CardContent className="p-5 space-y-4">
                      {/* Status & Passcode header */}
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
                        {m.passcode && (
                          <span className="text-[11px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                            Pass: {m.passcode}
                          </span>
                        )}
                      </div>

                      {/* Course & Topic */}
                      <div>
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-900 mb-1">
                          <BookOpen className="h-3.5 w-3.5" />
                          <span>
                            {typeof m.courseId === 'object' && m.courseId !== null
                              ? (m.courseId as any).title || (m.courseId as any).code
                              : 'Course Online Class'}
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
                            ({m.durationMinutes} mins) [Asia/Colombo]
                          </span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="pt-2 border-t border-slate-100 space-y-2">
                        {m.startUrl && (
                          <a
                            href={m.startUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-[#2563eb] to-[#3b82f6] px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors shadow-sm"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Start Class as Host
                          </a>
                        )}

                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleCopyLink(m.joinUrl, m.id || (m as any)._id)}
                            className="flex-1 text-xs gap-1.5 h-8"
                          >
                            {copiedId === (m.id || (m as any)._id) ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                                <span className="text-emerald-600 font-semibold">Copied!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5 text-slate-500" />
                                <span>Copy Link</span>
                              </>
                            )}
                          </Button>

                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCancelModalMeeting(m)}
                            className="text-xs h-8 text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Previous Classes */}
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
                    key={m.id || (m as any)._id || m.zoomMeetingId || `past-${idx}`}
                    className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border border-slate-200 bg-white gap-3 shadow-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-blue-900">
                          {typeof m.courseId === 'object' && m.courseId !== null
                            ? (m.courseId as any).title
                            : 'Course Class'}
                        </span>
                        <Badge
                          variant={m.status === 'CANCELLED' ? 'destructive' : 'secondary'}
                          className="text-[10px]"
                        >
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
                        <span>
                          {start.toLocaleTimeString('en-US', {
                            hour: '2-digit',
                            minute: '2-digit',
                            timeZone: 'Asia/Colombo',
                          })}
                        </span>
                        <span>•</span>
                        <span>{m.durationMinutes} mins</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono text-slate-500 bg-slate-50 px-2 py-1 rounded border border-slate-100">
                        ID: {m.zoomMeetingId}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Cloud Recordings */}
      {activeTab === 'recordings' && (
        <div>
          {filteredRecordings.length === 0 ? (
            <Card className="border-slate-200">
              <CardContent className="py-16 text-center">
                <Play className="mx-auto h-12 w-12 text-slate-300" />
                <h3 className="mt-3 text-sm font-semibold text-slate-900">No Cloud Recordings Available</h3>
                <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                  When you record scheduled classes to the Zoom Cloud, recording metadata is automatically synchronized here via Zoom webhooks.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredRecordings.map((r, idx) => {
                const recStart = new Date(r.recordingStart);
                return (
                  <Card key={r.id || (r as any)._id || r.recordingId || `rec-${idx}`} className="border-slate-200 shadow-sm flex flex-col justify-between">
                    <CardContent className="p-5 space-y-4">
                      <div className="flex items-center justify-between">
                        <Badge
                          variant={r.published ? 'success' : 'outline'}
                          className="text-[11px] gap-1"
                        >
                          {r.published ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                          {r.published ? 'PUBLISHED TO STUDENTS' : 'HIDDEN / UNPUBLISHED'}
                        </Badge>
                        <Badge variant="secondary" className="text-[10px]">
                          {r.recordingStatus}
                        </Badge>
                      </div>

                      <div>
                        <h4 className="text-sm font-bold text-slate-900">
                          Class Lecture Recording
                        </h4>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Meeting ID: {r.zoomMeetingId}
                        </p>
                      </div>

                      <div className="space-y-1 text-xs text-slate-600 border-t border-slate-100 pt-3">
                        <div>
                          Recorded:{' '}
                          {recStart.toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                            timeZone: 'Asia/Colombo',
                          })}
                        </div>
                        <div>Duration: {r.durationMinutes} minutes</div>
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                        <Button
                          variant={r.published ? 'outline' : 'primary'}
                          size="sm"
                          onClick={() => handleTogglePublish(r)}
                          className={`flex-1 text-xs gap-1.5 h-8 ${
                            !r.published ? 'bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white shadow-md shadow-blue-500/20' : ''
                          }`}
                        >
                          {r.published ? (
                            <>
                              <EyeOff className="h-3.5 w-3.5" />
                              Unpublish
                            </>
                          ) : (
                            <>
                              <Share2 className="h-3.5 w-3.5" />
                              Publish to Students
                            </>
                          )}
                        </Button>

                        {r.playbackUrl && (
                          <a
                            href={r.playbackUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center h-8 px-2.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                            title="Preview Recording"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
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

      {/* Schedule Meeting Modal */}
      {isScheduleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-blue-900">
                <Video className="h-5 w-5" />
                <h3 className="text-base font-bold text-slate-900">Schedule New Online Class</h3>
              </div>
              <button
                onClick={() => setIsScheduleModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleScheduleMeeting} className="space-y-4">
              {/* Course Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Assign to Course *
                </label>
                <select
                  value={selectedCourseId}
                  onChange={(e) => setSelectedCourseId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-blue-900 focus:outline-none"
                  required
                >
                  <option value="" disabled>Select course...</option>
                  {courses.map((c, idx) => (
                    <option key={c.id || (c as any)._id || `tc-crs-${idx}`} value={c.id || (c as any)._id}>
                      {c.title} ({c.code})
                    </option>
                  ))}
                </select>
              </div>

              {/* Topic */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Class Topic / Title *
                </label>
                <Input
                  placeholder="e.g. Spoken English - Unit 3: Fluent Conversations"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="text-xs h-9"
                  required
                />
              </div>

              {/* Agenda */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Agenda / Description (Optional)
                </label>
                <textarea
                  placeholder="Topics to be covered during this live class..."
                  value={agenda}
                  onChange={(e) => setAgenda(e.target.value)}
                  rows={2}
                  className="w-full rounded-lg border border-slate-300 p-2.5 text-xs focus:border-blue-900 focus:outline-none"
                />
              </div>

              {/* Date & Time */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Date *
                  </label>
                  <Input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="text-xs h-9"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Time (Asia/Colombo) *
                  </label>
                  <Input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="text-xs h-9"
                    required
                  />
                </div>
              </div>

              {/* Duration & Passcode */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Duration (Minutes) *
                  </label>
                  <Input
                    type="number"
                    min="15"
                    max="300"
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(e.target.value)}
                    className="text-xs h-9"
                    required
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Meeting Passcode
                    </label>
                    <button
                      type="button"
                      onClick={() => setPasscode(Math.floor(100000 + Math.random() * 900000).toString())}
                      className="text-[10px] text-blue-900 hover:underline font-medium"
                    >
                      Generate New
                    </button>
                  </div>
                  <Input
                    type="text"
                    maxLength={10}
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    className="text-xs h-9 font-mono"
                    placeholder="e.g. 748192"
                  />
                </div>
              </div>

              <div className="rounded-lg bg-blue-50 border border-blue-200 p-3 text-[11px] text-blue-900 space-y-1">
                <p className="font-semibold">Zoom Security Settings Applied:</p>
                <ul className="list-disc list-inside space-y-0.5 text-blue-800">
                  <li>Waiting Room enabled to control student admissions.</li>
                  <li>Automatic cloud recording enabled.</li>
                  <li>Participant audio muted upon entry.</li>
                </ul>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsScheduleModalOpen(false)}
                  disabled={isSubmitting}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSubmitting}
                  className="bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white shadow-md shadow-blue-500/20 text-xs gap-1.5"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      Creating Zoom Meeting...
                    </>
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5" />
                      Confirm & Schedule
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cancel Meeting Confirmation Modal */}
      {cancelModalMeeting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-5 shadow-xl space-y-3">
            <div className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="h-5 w-5" />
              <h3 className="text-sm font-bold text-slate-900">Cancel Online Class</h3>
            </div>
            <p className="text-xs text-slate-600">
              Are you sure you want to cancel &quot;{cancelModalMeeting.topic}&quot;? The Zoom meeting will be cancelled and students will not be able to join.
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCancelModalMeeting(null)}
                disabled={isSubmitting}
                className="text-xs"
              >
                Back
              </Button>
              <Button
                size="sm"
                onClick={handleCancelMeeting}
                disabled={isSubmitting}
                className="bg-red-600 hover:bg-red-700 text-white text-xs"
              >
                {isSubmitting ? 'Cancelling...' : 'Confirm Cancellation'}
              </Button>
            </div>
          </div>
        </div>
      )}
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
