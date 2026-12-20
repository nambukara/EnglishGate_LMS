'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Input } from '@/components/ui/input';
import { ProtectedRoute } from '@/components/common/protected-route';
import { coursesApi } from '@/services/courses';
import { contentApi } from '@/services/content';
import { zoomService } from '@/services/zoom';
import { sanitizeUrl } from '@/lib/utils';
import { Course, CourseModule, Lesson, Material, ExternalResource, ZoomMeeting } from '@/types';
import {
  ArrowLeft,
  BookOpen,
  Download,
  Eye,
  ExternalLink,
  Clock,
  AlertCircle,
  X,
  ChevronDown,
  ChevronRight,
  Video,
  Building,
  Calendar,
  Check,
  Search,
  User,
  Radio,
  List,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';

/**
 * Modern Primary Blue PDF Squircle Icon
 */
const PrimaryBluePdfIcon = () => (
  <div className="w-9 h-9 rounded-2xl bg-[#2563eb] flex flex-col items-center justify-center text-white shrink-0 shadow-md shadow-blue-500/20 select-none">
    <div className="flex flex-col items-center justify-center -space-y-0.5">
      <svg
        className="w-4 h-4 text-white"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
      </svg>
      <span className="text-[7px] font-black tracking-tight leading-none text-white">PDF</span>
    </div>
  </div>
);

/**
 * Format week header title (e.g. "WEEK 1 - Introduction to Management")
 */
function formatWeekTitle(mod: CourseModule, index: number): string {
  const title = (mod.title || '').trim();
  if (/^(week|module|unit|lecture)\b/i.test(title)) {
    return title;
  }
  const weekNum = mod.order || index + 1;
  return `WEEK ${weekNum} - ${title}`;
}

export default function StudentCourseLearningPage() {
  const params = useParams();
  const courseId = params.id as string;

  // Core data states
  const [course, setCourse] = useState<Course | null>(null);
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [lessonsByModule, setLessonsByModule] = useState<Record<string, Lesson[]>>({});
  const [moduleMaterials, setModuleMaterials] = useState<Record<string, Material[]>>({});
  const [moduleResources, setModuleResources] = useState<Record<string, ExternalResource[]>>({});
  const [zoomMeetings, setZoomMeetings] = useState<ZoomMeeting[]>([]);

  // Accordion expansion states: module.id -> boolean
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});

  // Real-time search filter
  const [curriculumSearch, setCurriculumSearch] = useState('');

  // Course Index Side Drawer state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerSearch, setDrawerSearch] = useState('');

  // PDF Preview modal state
  const [previewMaterial, setPreviewMaterial] = useState<Material | null>(null);

  // Zoom Security & Join Verification State
  const [joiningMeetingId, setJoiningMeetingId] = useState<string | null>(null);
  const [joinBlockedError, setJoinBlockedError] = useState<string | null>(null);
  const [joiningSuccessNotice, setJoiningSuccessNotice] = useState<string | null>(null);

  // Loading and error states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Secure Server-Verified Join Handler
  const handleJoinClassroom = async (meetingId: string) => {
    setJoiningMeetingId(meetingId);
    setJoinBlockedError(null);
    setJoiningSuccessNotice(null);
    try {
      const res = await zoomService.joinMeeting(meetingId);
      const safeJoinUrl = sanitizeUrl(res.joinUrl);
      if (safeJoinUrl) {
        const idLabel = res.displayName || 'Authorized Student';
        setJoiningSuccessNotice(`Verified: Entering Zoom as "${idLabel}". Opening classroom...`);
        setTimeout(() => setJoiningSuccessNotice(null), 5000);
        window.open(safeJoinUrl, '_blank', 'noopener,noreferrer');
      } else {
        setJoinBlockedError('Unable to generate authorized classroom join credentials.');
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Access Blocked: Only enrolled students with an active monthly tuition subscription can join this online meeting.';
      setJoinBlockedError(msg);
    } finally {
      setJoiningMeetingId(null);
    }
  };

  // Fetch full classroom data
  const fetchClassroomData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [courseRes, modulesRes, meetingsRes] = await Promise.all([
        coursesApi.getCourseById(courseId),
        contentApi.getModulesByCourse(courseId),
        zoomService.getMeetings({ courseId }).catch(() => [] as ZoomMeeting[]),
      ]);

      setCourse(courseRes.data);
      const fetchedModules = modulesRes.data || [];
      fetchedModules.sort((a, b) => (a.order || 0) - (b.order || 0));
      setModules(fetchedModules);
      setZoomMeetings(meetingsRes || []);

      const lessonsMap: Record<string, Lesson[]> = {};
      const modMaterialsMap: Record<string, Material[]> = {};
      const modResourcesMap: Record<string, ExternalResource[]> = {};
      const expandMap: Record<string, boolean> = {};

      await Promise.all(
        fetchedModules.map(async (mod, idx) => {
          expandMap[mod.id] = idx === 0;

          const [lessonsRes, matsRes, resRes] = await Promise.all([
            contentApi.getLessonsByModule(mod.id).catch(() => ({ data: [] as Lesson[] })),
            contentApi.getMaterialsByModule(mod.id).catch(() => ({ data: [] as Material[] })),
            contentApi.getResourcesByModule(mod.id).catch(() => ({ data: [] as ExternalResource[] })),
          ]);

          const rawLessons = lessonsRes.data || [];
          rawLessons.sort((a, b) => (a.order || 0) - (b.order || 0));

          const enrichedLessons = await Promise.all(
            rawLessons.map(async (les) => {
              const [lMats, lRes] = await Promise.all([
                contentApi.getMaterialsByLesson(les.id).catch(() => ({ data: [] as Material[] })),
                contentApi.getResourcesByLesson(les.id).catch(() => ({ data: [] as ExternalResource[] })),
              ]);
              return {
                ...les,
                materials: lMats.data || [],
                resources: lRes.data || [],
              };
            })
          );

          lessonsMap[mod.id] = enrichedLessons;
          modMaterialsMap[mod.id] = matsRes.data || [];
          modResourcesMap[mod.id] = resRes.data || [];
        })
      );

      setLessonsByModule(lessonsMap);
      setModuleMaterials(modMaterialsMap);
      setModuleResources(modResourcesMap);
      setExpandedModules(expandMap);
    } catch (err: any) {
      setError(
        err.message ||
        'Failed to load classroom content. Please verify your enrollment and monthly subscription status.'
      );
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    fetchClassroomData();
  }, [fetchClassroomData]);

  const toggleModule = (modId: string) => {
    setExpandedModules((prev) => ({
      ...prev,
      [modId]: !prev[modId],
    }));
  };

  const allExpanded = useMemo(() => {
    if (modules.length === 0) return false;
    return modules.every((m) => !!expandedModules[m.id]);
  }, [modules, expandedModules]);

  const handleToggleAllModules = () => {
    const nextState = !allExpanded;
    const nextMap: Record<string, boolean> = {};
    modules.forEach((m) => {
      nextMap[m.id] = nextState;
    });
    setExpandedModules(nextMap);
  };

  const activeClassrooms = useMemo(() => {
    return zoomMeetings.filter((m) => m.status !== 'CANCELLED' && m.status !== 'COMPLETED');
  }, [zoomMeetings]);

  const activeLiveMeeting = useMemo(() => {
    return zoomMeetings.find((m) => m.status === 'LIVE');
  }, [zoomMeetings]);

  const totalMaterialsCount = useMemo(() => {
    let count = 0;
    modules.forEach((mod) => {
      const modMats = moduleMaterials[mod.id] || [];
      const lessons = lessonsByModule[mod.id] || [];
      const lessonMats = lessons.flatMap((l) => l.materials || []);
      const pdfMap = new Map<string, Material>();
      [...modMats, ...lessonMats].forEach((m) => {
        if (m?.id) pdfMap.set(m.id, m);
      });
      count += pdfMap.size;
    });
    return count;
  }, [modules, moduleMaterials, lessonsByModule]);

  const filteredModules = useMemo(() => {
    const q = curriculumSearch.trim().toLowerCase();
    if (!q) return modules;

    return modules.filter((mod) => {
      const modTitle = (mod.title || '').toLowerCase();
      const modDesc = (mod.description || '').toLowerCase();
      if (modTitle.includes(q) || modDesc.includes(q)) return true;

      const modMats = moduleMaterials[mod.id] || [];
      const lessons = lessonsByModule[mod.id] || [];
      const lessonMats = lessons.flatMap((l) => l.materials || []);
      if ([...modMats, ...lessonMats].some((m) => m.title.toLowerCase().includes(q))) return true;

      const modRes = moduleResources[mod.id] || [];
      const lessonRes = lessons.flatMap((l) => l.resources || []);
      if ([...modRes, ...lessonRes].some((r) => r.title.toLowerCase().includes(q))) return true;

      return false;
    });
  }, [modules, curriculumSearch, lessonsByModule, moduleMaterials, moduleResources]);

  useEffect(() => {
    if (curriculumSearch.trim()) {
      const nextMap: Record<string, boolean> = {};
      filteredModules.forEach((m) => {
        nextMap[m.id] = true;
      });
      setExpandedModules((prev) => ({ ...prev, ...nextMap }));
    }
  }, [curriculumSearch, filteredModules]);

  const filteredDrawerModules = useMemo(() => {
    const q = drawerSearch.trim().toLowerCase();
    if (!q) return modules;
    return modules.filter((m) => (m.title || '').toLowerCase().includes(q));
  }, [modules, drawerSearch]);

  if (loading) {
    return (
      <ProtectedRoute allowedRoles={['STUDENT']}>
        <DashboardLayout
          currentRole="STUDENT"
          title="Digital Classroom"
          isLoading={true}
          loadingMessage="Loading course curriculum, study materials, and Zoom timetable..."
          breadcrumbs={[
            { label: 'My Courses', href: '/student/dashboard' },
            { label: 'Classroom' },
          ]}
        >
          <div />
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute allowedRoles={['STUDENT']}>
      <DashboardLayout
        currentRole="STUDENT"
        title={course ? `${course.code} • ${course.title}` : 'Digital Classroom'}
        subtitle="Access your academic modules, download lecture PDFs, and join live online Zoom classes."
        breadcrumbs={[
          { label: 'My Courses', href: '/student/dashboard' },
          { label: course?.code || 'Course Classroom' },
        ]}
        action={
          <div className="flex items-center gap-2">
            <Link href="/student/dashboard">
              <button className="text-xs font-bold text-slate-700 border border-slate-200/90 bg-white hover:bg-blue-50/50 hover:text-[#2563eb] hover:border-blue-200 rounded-full px-4 h-9.5 transition-all flex items-center gap-2 cursor-pointer shadow-xs">
                <ArrowLeft className="h-3.5 w-3.5 text-[#2563eb]" />
                <span>All My Courses</span>
              </button>
            </Link>
            {activeLiveMeeting && (
              <button
                onClick={() => handleJoinClassroom(activeLiveMeeting.id)}
                className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-full px-5 h-9.5 shadow-md shadow-rose-500/20 flex items-center gap-2 animate-pulse cursor-pointer"
              >
                <Radio className="h-4 w-4" />
                <span>Join Live Class Now</span>
              </button>
            )}
          </div>
        }
      >
        <div className="relative space-y-6">
          {/* Slide-over Drawer for Course Index */}
          {isDrawerOpen && (
            <div className="fixed inset-0 z-50 flex">
              <div
                className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
                onClick={() => setIsDrawerOpen(false)}
              />
              <div className="relative w-full max-w-xs bg-white h-full shadow-2xl p-5 flex flex-col z-10 border-r border-slate-200 animate-in slide-in-from-left duration-200">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <List className="h-5 w-5 text-[#2563eb]" />
                    <h3 className="font-extrabold text-slate-900 text-sm">Course Index</h3>
                  </div>
                  <button
                    onClick={() => setIsDrawerOpen(false)}
                    className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="py-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                    <Input
                      type="text"
                      placeholder="Filter weeks..."
                      value={drawerSearch}
                      onChange={(e) => setDrawerSearch(e.target.value)}
                      className="h-9 pl-8 text-xs bg-slate-50 border-slate-200 rounded-full"
                    />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto space-y-1 pr-1">
                  {filteredDrawerModules.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-6">No matching weeks</p>
                  ) : (
                    filteredDrawerModules.map((mod, idx) => {
                      const title = formatWeekTitle(mod, idx);
                      const isExpanded = !!expandedModules[mod.id];

                      const modMats = moduleMaterials[mod.id] || [];
                      const lessons = lessonsByModule[mod.id] || [];
                      const lessonMats = lessons.flatMap((l) => l.materials || []);
                      const modRes = moduleResources[mod.id] || [];
                      const lessonRes = lessons.flatMap((l) => l.resources || []);
                      const totalCount = modMats.length + lessonMats.length + modRes.length + lessonRes.length;

                      return (
                        <button
                          key={mod.id}
                          onClick={() => {
                            setExpandedModules((prev) => ({ ...prev, [mod.id]: true }));
                            setIsDrawerOpen(false);
                            setTimeout(() => {
                              const el = document.getElementById(`module-${mod.id}`);
                              if (el) {
                                el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                              }
                            }, 100);
                          }}
                          className={`w-full text-left p-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${isExpanded
                            ? 'bg-blue-50 text-[#2563eb] border border-blue-200'
                            : 'text-slate-700 hover:bg-blue-50/40'
                            }`}
                        >
                          <span className="truncate">{title}</span>
                          <span className="text-[10px] text-slate-400 shrink-0 ml-1">
                            {totalCount} items
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Access Error Alert */}
          {error && (
            <div className="rounded-[1.75rem] border border-rose-200 bg-rose-50/80 p-5 text-xs text-rose-900 space-y-2 shadow-xs">
              <div className="flex items-center gap-2 font-bold text-sm text-rose-800">
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                <span>Classroom Access Notice</span>
              </div>
              <p className="leading-relaxed">{error}</p>
              <div className="pt-2">
                <Link href="/student/dashboard">
                  <button className="text-xs font-bold text-rose-800 border border-rose-300 rounded-full px-4 h-8 bg-white hover:bg-rose-50 transition-colors cursor-pointer">
                    Return to Student Dashboard
                  </button>
                </Link>
              </div>
            </div>
          )}

          {course && !error && (
            <>
              {/* ========================================================
                  COURSE HERO CARD (Modernized to match site design system)
              ======================================================== */}
              <div className="rounded-[2rem] border border-slate-200/80 bg-white p-6 sm:p-7 shadow-xs">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                  <div className="space-y-3 flex-1">
                    {/* Top Badges Row */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#2563eb] bg-blue-50 border border-blue-200/80 px-3 py-1 rounded-full shadow-2xs">
                        {course.code}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full border ${course.deliveryMode === 'ONLINE'
                          ? 'bg-purple-50 text-purple-700 border-purple-200'
                          : course.deliveryMode === 'HYBRID'
                            ? 'bg-sky-50 text-sky-700 border-sky-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}
                      >
                        {course.deliveryMode === 'ONLINE' ? (
                          <Video className="h-3.5 w-3.5" />
                        ) : (
                          <Building className="h-3.5 w-3.5" />
                        )}
                        {course.deliveryMode === 'ONLINE'
                          ? 'Online Virtual Classroom'
                          : course.deliveryMode === 'HYBRID'
                            ? 'Hybrid Classroom Course'
                            : 'Physical Classroom Course'}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        ENROLLED (ACTIVE)
                      </span>
                    </div>

                    {/* Course Title & Description */}
                    <div>
                      <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                        {course.title}
                      </h1>
                      {course.description && (
                        <p className="mt-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed max-w-3xl">
                          {course.description}
                        </p>
                      )}
                    </div>

                    {/* Meta details: Instructor & Timetable */}
                    <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-600">
                      {course.assignedTeacher && (
                        <div className="flex items-center gap-1.5 font-medium">
                          <User className="h-3.5 w-3.5 text-[#2563eb]" />
                          <span>
                            Instructor:{' '}
                            <strong className="text-slate-900 font-bold">
                              {course.assignedTeacher.firstName} {course.assignedTeacher.lastName}
                            </strong>
                          </span>
                        </div>
                      )}

                      {(course.classDate || course.classTime) && (
                        <div className="flex items-center gap-2">
                          <span className="text-slate-300">•</span>
                          <div className="flex items-center gap-1.5 font-medium">
                            <Calendar className="h-3.5 w-3.5 text-[#2563eb]" />
                            <span className="text-slate-700 font-semibold">
                              {[course.classDate, course.classTime].filter(Boolean).join(' at ')}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* ========================================================
                  SECTION 1: ONLINE ZOOM CLASSROOMS
              ======================================================== */}
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-2 border-b border-slate-200/80">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-blue-50 text-[#2563eb] shadow-2xs">
                      <Video className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 tracking-tight">
                        Online Zoom Classrooms ({activeClassrooms.length})
                      </h3>
                      <p className="text-xs text-slate-500">
                        Continuous digital classrooms and scheduled lecture sessions.
                      </p>
                    </div>
                  </div>
                  {activeLiveMeeting && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 font-bold text-xs animate-pulse">
                      <span className="h-2 w-2 rounded-full bg-rose-600" />
                      Live Class Active Now
                    </span>
                  )}
                </div>

                {joinBlockedError && (
                  <div className="rounded-2xl border-2 border-rose-300 bg-rose-50 p-4 text-xs text-rose-900 shadow-sm flex items-start justify-between gap-3 animate-in fade-in">
                    <div className="flex items-start gap-3">
                      <div className="h-8 w-8 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0 mt-0.5">
                        <AlertTriangle className="h-4 w-4" />
                      </div>
                      <div className="space-y-1">
                        <h4 className="font-extrabold text-rose-950 text-sm">
                          Access Denied • Unauthorized Entry Blocked
                        </h4>
                        <p className="leading-relaxed text-rose-800">{joinBlockedError}</p>
                        <p className="text-[11px] text-rose-600">
                          Only verified students with an active monthly tuition subscription can enter this classroom. Please settle pending payments or contact administration.
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setJoinBlockedError(null)}
                      className="text-rose-400 hover:text-rose-700 p-1 cursor-pointer"
                      title="Dismiss"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}

                {joiningSuccessNotice && (
                  <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs text-emerald-900 shadow-xs flex items-center justify-between gap-3 animate-in fade-in">
                    <div className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span className="font-bold">{joiningSuccessNotice}</span>
                    </div>
                    <button
                      onClick={() => setJoiningSuccessNotice(null)}
                      className="text-emerald-500 hover:text-emerald-800 p-0.5 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {activeClassrooms.length === 0 ? (
                  <div className="rounded-[2rem] border border-slate-200/80 bg-white p-10 text-center space-y-2 shadow-xs">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-[#2563eb]">
                      <Video className="h-6 w-6" />
                    </div>
                    <h4 className="text-sm font-bold text-slate-800">No Online Zoom Classrooms Scheduled</h4>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto">
                      Your faculty instructor will publish live Zoom meeting links and continuous classrooms here.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {activeClassrooms.map((meeting) => {
                      const dateObj = new Date(meeting.startTime);
                      const formattedDate = dateObj.toLocaleDateString('en-GB', {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      });
                      const formattedTime = dateObj.toLocaleTimeString('en-GB', {
                        hour: '2-digit',
                        minute: '2-digit',
                      });
                      const isLive = meeting.status === 'LIVE' || activeLiveMeeting?.id === meeting.id;

                      return (
                        <div
                          key={meeting.id}
                          className={`rounded-[2rem] border p-6 flex flex-col justify-between transition-all ${isLive
                            ? 'border-rose-300 ring-2 ring-rose-100 bg-rose-50/30 shadow-sm'
                            : 'border-slate-200/80 bg-white hover:border-blue-200 hover:shadow-md'
                            }`}
                        >
                          <div className="space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`text-[10px] font-bold px-3 py-0.5 rounded-full ${isLive
                                  ? 'animate-pulse bg-rose-600 text-white'
                                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  }`}
                              >
                                {isLive ? 'LIVE NOW' : 'CONTINUOUS CLASSROOM'}
                              </span>
                              <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                                <Clock className="h-3.5 w-3.5 text-slate-400" />
                                Continuous Access
                              </span>
                            </div>
                            <h4 className="text-base font-extrabold text-slate-900 leading-snug">
                              {meeting.topic}
                            </h4>
                            {meeting.agenda && (
                              <p className="text-xs text-slate-500 line-clamp-2">
                                {meeting.agenda}
                              </p>
                            )}

                            <div className="grid grid-cols-2 gap-2 text-slate-600 bg-slate-50/80 p-3 rounded-2xl border border-slate-200/60 text-xs">
                              <div className="space-y-0.5">
                                <span className="text-[10px] text-slate-400 font-bold uppercase block">
                                  Class Date
                                </span>
                                <span className="font-bold text-slate-800">{formattedDate}</span>
                              </div>
                              <div className="space-y-0.5">
                                <span className="text-[10px] text-slate-400 font-bold uppercase block">
                                  Start Time
                                </span>
                                <span className="font-bold text-[#2563eb]">{formattedTime}</span>
                              </div>
                            </div>


                          </div>

                          <div className="pt-4">
                            <button
                              onClick={() => handleJoinClassroom(meeting.id)}
                              disabled={joiningMeetingId === meeting.id}
                              className={`w-full text-xs font-bold rounded-full h-10 shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all ${isLive
                                ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse'
                                : 'bg-[#2563eb] hover:bg-[#1d4ed8] text-white hover:scale-[1.01]'
                                }`}
                            >
                              {joiningMeetingId === meeting.id ? (
                                <>
                                  <Clock className="h-3.5 w-3.5 animate-spin" />
                                  <span>Verifying Authorization...</span>
                                </>
                              ) : (
                                <>
                                  <Video className="h-4 w-4" />
                                  <span>{isLive ? 'Join Live Now' : 'Join Zoom Classroom'}</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* ========================================================
                  SECTION 2: COURSE CONTENT & STUDY MATERIALS
              ======================================================== */}
              <div className="space-y-4 pt-2">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2 border-b border-slate-200/80">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-blue-50 text-[#2563eb] shadow-2xs">
                      <BookOpen className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 tracking-tight">
                        Course Content & Study Materials ({modules.length} Weeks)
                      </h3>
                      <p className="text-xs text-slate-500">
                        Weekly lecture modules, downloadable study PDFs, and supplementary learning resources.
                      </p>
                    </div>
                  </div>

                  {/* Search, Course Index Drawer & Collapse Controls */}
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="absolute left-3.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                      <Input
                        type="text"
                        placeholder="Search weeks, titles, or PDFs..."
                        value={curriculumSearch}
                        onChange={(e) => setCurriculumSearch(e.target.value)}
                        className="h-9 pl-9 text-xs bg-white border-slate-200 rounded-full w-48 sm:w-60"
                      />
                    </div>
                    <button
                      onClick={() => setIsDrawerOpen(true)}
                      className="h-9 px-3.5 text-xs font-bold text-slate-700 border border-slate-200/90 bg-white hover:bg-blue-50/50 hover:text-[#2563eb] hover:border-blue-200 rounded-full transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                      title="Quick table of contents"
                    >
                      <List className="h-3.5 w-3.5 text-[#2563eb]" />
                      <span className="hidden sm:inline">Index</span>
                    </button>
                    <button
                      onClick={handleToggleAllModules}
                      className="h-9 px-4 text-xs font-bold text-slate-700 border border-slate-200/90 bg-white hover:bg-blue-50/50 hover:text-[#2563eb] hover:border-blue-200 rounded-full transition-all cursor-pointer whitespace-nowrap shadow-xs"
                    >
                      {allExpanded ? 'Collapse All' : 'Expand All'}
                    </button>
                  </div>
                </div>

                {/* Modules Accordion List */}
                {filteredModules.length === 0 ? (
                  <div className="rounded-[2rem] border border-slate-200/80 bg-white p-14 text-center space-y-2 shadow-xs">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-[#2563eb]">
                      <BookOpen className="h-6 w-6" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-800">
                      {curriculumSearch ? 'No matching weeks or content found' : 'No curriculum content published yet'}
                    </h3>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto">
                      {curriculumSearch
                        ? 'Try clearing your search query to view all available weeks and documents.'
                        : 'Your instructor will upload course lecture notes, study PDFs, and web links soon.'}
                    </p>
                  </div>
                ) : (
                  <div className="bg-white rounded-[2rem] border border-slate-200/80 shadow-xs divide-y divide-slate-100 overflow-hidden">
                    {filteredModules.map((mod, modIdx) => {
                      const weekTitle = formatWeekTitle(mod, modIdx);
                      const isExpanded = !!expandedModules[mod.id];

                      const modMats = moduleMaterials[mod.id] || [];
                      const lessons = lessonsByModule[mod.id] || [];
                      const lessonMats = lessons.flatMap((l) => l.materials || []);
                      const pdfMap = new Map<string, Material>();
                      [...modMats, ...lessonMats].forEach((m) => {
                        if (m?.id) pdfMap.set(m.id, m);
                      });
                      const allPdfs = Array.from(pdfMap.values());

                      const modRes = moduleResources[mod.id] || [];
                      const lessonRes = lessons.flatMap((l) => l.resources || []);
                      const linkMap = new Map<string, ExternalResource>();
                      [...modRes, ...lessonRes].forEach((r) => {
                        if (r?.id) linkMap.set(r.id, r);
                      });
                      const allLinks = Array.from(linkMap.values());

                      const totalCount = allPdfs.length + allLinks.length;

                      return (
                        <div
                          key={mod.id || `mod-${modIdx}`}
                          id={`module-${mod.id}`}
                          className="transition-colors"
                        >
                          {/* Accordion Header Row */}
                          <button
                            onClick={() => toggleModule(mod.id)}
                            className="w-full flex items-center justify-between py-4 px-5 sm:px-7 hover:bg-blue-50/20 text-left transition-colors group cursor-pointer"
                          >
                            <div className="flex items-center gap-3.5 overflow-hidden">
                              <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors shrink-0 ${isExpanded
                                  ? 'bg-blue-50 text-[#2563eb]'
                                  : 'bg-slate-100 text-slate-500 group-hover:bg-blue-50 group-hover:text-[#2563eb]'
                                  }`}
                              >
                                {isExpanded ? (
                                  <ChevronDown className="h-4 w-4 stroke-[2.5]" />
                                ) : (
                                  <ChevronRight className="h-4 w-4 stroke-[2.5]" />
                                )}
                              </div>

                              <span className="text-base sm:text-lg font-bold text-slate-900 tracking-tight group-hover:text-[#2563eb] transition-colors">
                                {weekTitle}
                              </span>
                            </div>

                            <div className="flex items-center gap-2 shrink-0 ml-2">
                              <span className="text-[11px] font-bold text-[#2563eb] bg-blue-50 px-3 py-1 rounded-full hidden sm:inline border border-blue-200/70">
                                {totalCount} {totalCount === 1 ? 'item' : 'items'}
                              </span>
                            </div>
                          </button>

                          {/* Accordion Expanded Content */}
                          {isExpanded && (
                            <div className="pl-5 sm:pl-16 pr-5 sm:pr-8 pb-7 pt-1 space-y-4 animate-in fade-in duration-150">
                              {mod.description && mod.description.trim() && (
                                <div className="rounded-2xl bg-slate-50/80 border border-slate-200/70 p-4 sm:p-5 shadow-xs">
                                  <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed font-normal whitespace-pre-line">
                                    {mod.description.trim()}
                                  </p>
                                </div>
                              )}

                              {/* Downloadable PDF Materials Rows */}
                              {allPdfs.length > 0 && (
                                <div className="space-y-1.5 divide-y divide-slate-100">
                                  {allPdfs.map((mat) => (
                                    <div
                                      key={mat.id}
                                      className="flex items-center justify-between py-2.5 px-3 hover:bg-blue-50/30 rounded-2xl group transition-colors"
                                    >
                                      <div
                                        onClick={() => setPreviewMaterial(mat)}
                                        className="flex items-center gap-3 cursor-pointer overflow-hidden flex-1 mr-2"
                                      >
                                        <PrimaryBluePdfIcon />
                                        <div className="overflow-hidden">
                                          <span className="text-sm font-bold text-slate-800 group-hover:text-[#2563eb] transition-colors truncate block">
                                            {mat.title}
                                          </span>
                                          <span className="text-[11px] text-slate-400 truncate block">
                                            {mat.originalFilename} • {(mat.fileSize / 1024).toFixed(1)} KB
                                          </span>
                                        </div>
                                      </div>

                                      <div className="flex items-center gap-2 shrink-0">
                                        <button
                                          onClick={() => setPreviewMaterial(mat)}
                                          className="h-8 px-3 text-xs font-bold text-slate-700 hover:text-[#2563eb] border border-slate-200/90 bg-white hover:bg-blue-50/60 rounded-full flex items-center gap-1.5 transition-all cursor-pointer"
                                          title="Preview document in browser"
                                        >
                                          <Eye className="h-3.5 w-3.5" />
                                          <span className="hidden sm:inline">Preview</span>
                                        </button>
                                        <a
                                          href={contentApi.getMaterialDownloadUrl(mat.id)}
                                          download={mat.originalFilename}
                                        >
                                          <button
                                            className="h-8 px-3.5 text-xs font-bold bg-[#2563eb] hover:bg-[#1d4ed8] text-white rounded-full shadow-xs hover:scale-105 active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
                                            title="Download file"
                                          >
                                            <Download className="h-3.5 w-3.5" />
                                            <span className="hidden sm:inline">Download</span>
                                          </button>
                                        </a>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {/* Approved External Resource Links */}
                              {allLinks.length > 0 && (
                                <div className="space-y-1.5 divide-y divide-slate-100">
                                  {allLinks.map((res) => {
                                    const safeHref = sanitizeUrl(res.url);
                                    if (!safeHref) return null;
                                    return (
                                    <div
                                      key={res.id}
                                      className="flex items-center justify-between py-2.5 px-3 hover:bg-blue-50/30 rounded-2xl group transition-colors"
                                    >
                                      <a
                                        href={safeHref}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center gap-3 overflow-hidden flex-1 mr-2"
                                      >
                                        <div className="w-9 h-9 rounded-2xl bg-blue-50 text-[#2563eb] border border-blue-200 flex items-center justify-center shrink-0 shadow-xs">
                                          <ExternalLink className="h-4 w-4" />
                                        </div>
                                        <div className="overflow-hidden">
                                          <span className="text-sm font-bold text-slate-800 group-hover:text-[#2563eb] truncate block">
                                            {res.title}
                                          </span>
                                          {res.description && (
                                            <span className="text-[11px] text-slate-400 truncate block">
                                              {res.description}
                                            </span>
                                          )}
                                        </div>
                                      </a>

                                      <a
                                        href={safeHref}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="shrink-0"
                                      >
                                        <button className="h-8 px-3.5 text-xs font-bold text-[#2563eb] border border-blue-200 bg-white hover:bg-blue-50 rounded-full flex items-center gap-1.5 transition-all cursor-pointer">
                                          <span>Open Link</span>
                                          <ExternalLink className="h-3 w-3" />
                                        </button>
                                      </a>
                                    </div>
                                    );
                                  })}
                                </div>
                              )}

                              {allPdfs.length === 0 && allLinks.length === 0 && (
                                <p className="text-xs text-slate-400 italic py-2">
                                  No documents (PDFs or links) in this module yet.
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {/* Modal: Protected PDF Preview */}
          {previewMaterial && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
              <div className="w-full max-w-4xl h-[85vh] rounded-[2rem] border border-slate-200 bg-white shadow-2xl flex flex-col overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/60">
                  <div className="flex items-center gap-2.5 overflow-hidden">
                    <PrimaryBluePdfIcon />
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900 truncate">
                        {previewMaterial.title}
                      </h3>
                      <span className="text-xs text-slate-400">
                        {previewMaterial.originalFilename}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={contentApi.getMaterialDownloadUrl(previewMaterial.id)}
                      download={previewMaterial.originalFilename}
                    >
                      <button className="h-8.5 px-4 text-xs font-bold bg-[#2563eb] hover:bg-[#1d4ed8] text-white rounded-full shadow-xs flex items-center gap-1.5 cursor-pointer">
                        <Download className="h-3.5 w-3.5" />
                        <span>Download PDF</span>
                      </button>
                    </a>
                    <button
                      onClick={() => setPreviewMaterial(null)}
                      className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                </div>

                <div className="flex-1 bg-slate-100 p-2">
                  <iframe
                    src={contentApi.getMaterialViewUrl(previewMaterial.id)}
                    className="w-full h-full rounded-2xl border-0 bg-white"
                    title={previewMaterial.title}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
