'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ProtectedRoute } from '@/components/common/protected-route';
import { coursesApi } from '@/services/courses';
import { contentApi } from '@/services/content';
import { zoomService } from '@/services/zoom';
import { Course, CourseModule, Lesson, Material, ExternalResource, ZoomMeeting } from '@/types';
import {
  ArrowLeft,
  BookOpen,
  FileText,
  Download,
  Eye,
  ExternalLink,
  Layers,
  Clock,
  AlertCircle,
  X,
  ChevronDown,
  ChevronRight,
  Video,
  Building,
  Calendar,
  Copy,
  Check,
  Search,
  User,
  Radio,
  Share2,
  List,
  ShieldCheck,
  AlertTriangle,
  Lock,
} from 'lucide-react';
import { LoadingIndicator } from '@/components/common/loading-indicator';

/**
 * High-definition Blue PDF Icon component matching the university LMS screenshot
 * (Rounded blue squircle with document silhouette and crisp white "PDF" label)
 */
const BluePdfIcon = () => (
  <div className="w-8 h-8 rounded-lg bg-[#0284c7] flex flex-col items-center justify-center text-white shrink-0 shadow-2xs select-none">
    <div className="flex flex-col items-center justify-center -space-y-0.5">
      <svg
        className="w-3.5 h-3.5 text-white"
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

  // Active top-level view: curriculum vs zoom
  const [activeTab, setActiveTab] = useState<'curriculum' | 'zoom'>('curriculum');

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

  // Clipboard copy state
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Zoom Security & Join Verification State
  const [joiningMeetingId, setJoiningMeetingId] = useState<string | null>(null);
  const [joinBlockedError, setJoinBlockedError] = useState<string | null>(null);
  const [joiningSuccessNotice, setJoiningSuccessNotice] = useState<string | null>(null);

  // Secure Server-Verified Join Handler
  const handleJoinClassroom = async (meetingId: string) => {
    setJoiningMeetingId(meetingId);
    setJoinBlockedError(null);
    setJoiningSuccessNotice(null);
    try {
      // Calls protected backend endpoint that checks active enrollment & monthly subscription
      const res = await zoomService.joinMeeting(meetingId);
      if (res.joinUrl) {
        const idLabel = res.displayName || 'Authorized Student';
        setJoiningSuccessNotice(`Verified: Entering Zoom as "${idLabel}". Opening classroom...`);
        setTimeout(() => setJoiningSuccessNotice(null), 5000);
        window.open(res.joinUrl, '_blank', 'noopener,noreferrer');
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

  // Loading and error states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Copy helper
  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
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
      // Sort modules by order
      fetchedModules.sort((a, b) => (a.order || 0) - (b.order || 0));
      setModules(fetchedModules);
      setZoomMeetings(meetingsRes || []);

      // Fetch module-level materials, resources, and any associated lessons
      const lessonsMap: Record<string, Lesson[]> = {};
      const modMaterialsMap: Record<string, Material[]> = {};
      const modResourcesMap: Record<string, ExternalResource[]> = {};
      const expandMap: Record<string, boolean> = {};

      await Promise.all(
        fetchedModules.map(async (mod, idx) => {
          // By default: expand the first module
          expandMap[mod.id] = idx === 0;

          const [lessonsRes, matsRes, resRes] = await Promise.all([
            contentApi.getLessonsByModule(mod.id).catch(() => ({ data: [] as Lesson[] })),
            contentApi.getMaterialsByModule(mod.id).catch(() => ({ data: [] as Material[] })),
            contentApi.getResourcesByModule(mod.id).catch(() => ({ data: [] as ExternalResource[] })),
          ]);

          const rawLessons = lessonsRes.data || [];
          rawLessons.sort((a, b) => (a.order || 0) - (b.order || 0));

          // Also collect any materials/resources attached to lessons so no content is lost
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

  // Toggle single module accordion
  const toggleModule = (modId: string) => {
    setExpandedModules((prev) => ({
      ...prev,
      [modId]: !prev[modId],
    }));
  };

  // Expand all / Collapse all toggle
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

  // Continuous course classrooms (active and available anytime)
  const activeClassrooms = useMemo(() => {
    return zoomMeetings.filter((m) => m.status !== 'CANCELLED');
  }, [zoomMeetings]);

  const activeLiveMeeting = useMemo(() => {
    return zoomMeetings.find((m) => m.status === 'LIVE');
  }, [zoomMeetings]);

  const pastMeetings = useMemo(() => {
    return zoomMeetings.filter((m) => m.status === 'COMPLETED');
  }, [zoomMeetings]);

  // Count total learning resources across all modules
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

  // Filter modules based on search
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

  // When search changes and matches items, auto-expand matching modules
  useEffect(() => {
    if (curriculumSearch.trim()) {
      const nextMap: Record<string, boolean> = {};
      filteredModules.forEach((m) => {
        nextMap[m.id] = true;
      });
      setExpandedModules((prev) => ({ ...prev, ...nextMap }));
    }
  }, [curriculumSearch, filteredModules]);

  // Filter for Drawer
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
          breadcrumbs={[
            { label: 'My Courses', href: '/student/courses' },
            { label: 'Classroom' },
          ]}
        >
          <div className="py-24">
            <LoadingIndicator message="Loading course curriculum, study materials, and Zoom timetable..." />
          </div>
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
          { label: 'My Courses', href: '/student/courses' },
          { label: course?.code || 'Course Classroom' },
        ]}
        action={
          <div className="flex items-center gap-2">
            <Link href="/student/courses">
              <Button variant="outline" size="sm" className="h-9 gap-1.5 text-xs text-slate-700 border-slate-200">
                <ArrowLeft className="h-3.5 w-3.5" />
                All My Courses
              </Button>
            </Link>
            {activeLiveMeeting && (
              <a
                href={activeLiveMeeting.joinUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => zoomService.joinMeeting(activeLiveMeeting.id).catch(() => {})}
              >
                <Button size="sm" className="h-9 gap-1.5 text-xs bg-red-600 hover:bg-red-700 text-white shadow-xs font-semibold animate-pulse">
                  <Radio className="h-4 w-4" />
                  Join Live Class Now
                </Button>
              </a>
            )}
          </div>
        }
      >
        <div className="relative space-y-6">
          {/* Floating Course Index Drawer Toggle (Left Margin) */}
          <button
            onClick={() => setIsDrawerOpen(true)}
            className="fixed left-3 top-1/2 -translate-y-1/2 z-40 w-10 h-10 rounded-full bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 shadow-md flex items-center justify-center transition-transform hover:scale-105 group"
            title="Course Index (Table of Contents)"
          >
            <List className="h-5 w-5 text-slate-600 group-hover:text-blue-900" />
          </button>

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
                    <List className="h-5 w-5 text-blue-900" />
                    <h3 className="font-bold text-slate-900 text-sm">Course Index</h3>
                  </div>
                  <button
                    onClick={() => setIsDrawerOpen(false)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="py-3">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                    <Input
                      type="text"
                      placeholder="Filter weeks..."
                      value={drawerSearch}
                      onChange={(e) => setDrawerSearch(e.target.value)}
                      className="h-8 pl-8 text-xs bg-slate-50 border-slate-200"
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
                          className={`w-full text-left p-2.5 rounded-lg text-xs font-semibold flex items-center justify-between transition-colors ${
                            isExpanded
                              ? 'bg-blue-50 text-blue-900 border border-blue-200'
                              : 'text-slate-700 hover:bg-slate-100'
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
            <div className="rounded-xl border border-red-200 bg-red-50/80 p-5 text-xs text-red-900 space-y-2 shadow-xs">
              <div className="flex items-center gap-2 font-bold text-sm text-red-800">
                <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
                <span>Classroom Access Notice</span>
              </div>
              <p className="leading-relaxed">{error}</p>
              <div className="pt-2">
                <Link href="/student/dashboard">
                  <Button size="sm" variant="outline" className="text-xs border-red-200 text-red-800">
                    Return to Student Dashboard
                  </Button>
                </Link>
              </div>
            </div>
          )}

          {course && !error && (
            <>
              {/* Course Hero Summary Banner */}
              <Card className="border-slate-200 shadow-sm bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white overflow-hidden">
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-extrabold bg-blue-500/30 px-2.5 py-0.5 rounded text-white border border-blue-400/30">
                          {course.code}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                            course.deliveryMode === 'ONLINE'
                              ? 'bg-purple-500/30 text-purple-200 border-purple-400/30'
                              : 'bg-emerald-500/30 text-emerald-200 border-emerald-400/30'
                          }`}
                        >
                          {course.deliveryMode === 'ONLINE' ? <Video className="h-3 w-3" /> : <Building className="h-3 w-3" />}
                          {course.deliveryMode === 'ONLINE' ? 'Online Virtual Classroom' : 'Physical Classroom Course'}
                        </span>
                        <Badge variant="success" className="text-[10px]">
                          ENROLLED (ACTIVE)
                        </Badge>
                      </div>

                      <h1 className="text-xl sm:text-2xl font-black tracking-tight">{course.title}</h1>
                      <p className="text-xs text-blue-100/80 line-clamp-2 max-w-2xl leading-relaxed">
                        {course.description}
                      </p>

                      {course.assignedTeacher && (
                        <div className="flex items-center gap-2 pt-1 text-xs text-blue-200">
                          <User className="h-3.5 w-3.5 text-blue-300" />
                          <span>
                            Instructor:{' '}
                            <strong>
                              {course.assignedTeacher.firstName} {course.assignedTeacher.lastName}
                            </strong>
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Quick Metrics Badges */}
                    <div className="flex items-center gap-3 bg-white/10 p-3 rounded-xl border border-white/10 shrink-0">
                      <div className="text-center px-3">
                        <span className="text-[10px] font-medium uppercase tracking-wider text-blue-200 block">Weeks / Modules</span>
                        <span className="text-xl font-bold">{modules.length}</span>
                      </div>
                      <div className="h-8 w-px bg-white/20" />
                      <div className="text-center px-3">
                        <span className="text-[10px] font-medium uppercase tracking-wider text-blue-200 block">Study PDFs</span>
                        <span className="text-xl font-bold text-blue-100">{totalMaterialsCount}</span>
                      </div>
                      <div className="h-8 w-px bg-white/20" />
                      <div className="text-center px-3">
                        <span className="text-[10px] font-medium uppercase tracking-wider text-blue-200 block">Zoom Classes</span>
                        <span className="text-xl font-bold text-indigo-200">{zoomMeetings.length}</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Navigation Tab Switcher */}
              <div className="flex items-center border-b border-slate-200 gap-2">
                <button
                  onClick={() => setActiveTab('curriculum')}
                  className={`flex items-center gap-2 px-5 py-3 text-xs font-bold border-b-2 transition-all ${
                    activeTab === 'curriculum'
                      ? 'border-blue-900 text-blue-900 bg-blue-50/50 rounded-t-lg'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <BookOpen className="h-4 w-4" />
                  <span>Course Content & Study Materials</span>
                </button>

                <button
                  onClick={() => setActiveTab('zoom')}
                  className={`flex items-center gap-2 px-5 py-3 text-xs font-bold border-b-2 transition-all relative ${
                    activeTab === 'zoom'
                      ? 'border-indigo-700 text-indigo-700 bg-indigo-50/50 rounded-t-lg'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Video className="h-4 w-4" />
                  <span>Live Course Classrooms ({activeClassrooms.length})</span>
                  {activeLiveMeeting && (
                    <span className="flex h-2 w-2 rounded-full bg-red-600 animate-ping ml-1" />
                  )}
                </button>
              </div>

              {/* ========================================================= */}
              {/* TAB 1: CURRICULUM - ONLY CONTENT (PDF, LINK) INSIDE MODULE */}
              {/* ========================================================= */}
              {activeTab === 'curriculum' && (
                <div className="space-y-4">
                  {/* Top Bar: Search and Expand/Collapse Controls */}
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2 pt-1 border-b border-slate-100">
                    <div className="relative flex-1 max-w-md">
                      <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                      <Input
                        type="text"
                        placeholder="Search weeks, lecture titles, or PDF notes..."
                        value={curriculumSearch}
                        onChange={(e) => setCurriculumSearch(e.target.value)}
                        className="h-8 pl-8 text-xs bg-white border-slate-200"
                      />
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleToggleAllModules}
                        className="h-8 text-xs text-slate-700 border-slate-200 hover:bg-slate-50"
                      >
                        {allExpanded ? 'Collapse All Weeks' : 'Expand All Weeks'}
                      </Button>
                    </div>
                  </div>

                  {/* Modules Accordion List */}
                  {filteredModules.length === 0 ? (
                    <Card className="border-slate-200 shadow-sm">
                      <CardContent className="py-20 text-center">
                        <BookOpen className="mx-auto h-12 w-12 text-slate-300" />
                        <h3 className="mt-3 text-sm font-semibold text-slate-800">
                          {curriculumSearch ? 'No matching weeks or content found' : 'No curriculum content published yet'}
                        </h3>
                        <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                          {curriculumSearch
                            ? 'Try clearing your search query to view all available weeks and documents.'
                            : 'Your instructor will upload course lecture notes, study PDFs, and web links soon.'}
                        </p>
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs divide-y divide-slate-200/80 overflow-hidden">
                      {filteredModules.map((mod, modIdx) => {
                        const weekTitle = formatWeekTitle(mod, modIdx);
                        const isExpanded = !!expandedModules[mod.id];

                        // Gather all PDF materials inside this module directly
                        const modMats = moduleMaterials[mod.id] || [];
                        const lessons = lessonsByModule[mod.id] || [];
                        const lessonMats = lessons.flatMap((l) => l.materials || []);
                        const pdfMap = new Map<string, Material>();
                        [...modMats, ...lessonMats].forEach((m) => {
                          if (m?.id) pdfMap.set(m.id, m);
                        });
                        const allPdfs = Array.from(pdfMap.values());

                        // Gather all external resources/links inside this module directly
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
                              className="w-full flex items-center justify-between py-4 px-4 sm:px-6 hover:bg-slate-50/70 text-left transition-colors group cursor-pointer"
                            >
                              <div className="flex items-center gap-3.5 overflow-hidden">
                                {/* Circular Chevron Button (Matches screenshot) */}
                                <div
                                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-colors shrink-0 ${
                                    isExpanded
                                      ? 'bg-slate-200 text-slate-700'
                                      : 'bg-slate-100 text-slate-500 group-hover:bg-slate-200'
                                  }`}
                                >
                                  {isExpanded ? (
                                    <ChevronDown className="h-4 w-4 stroke-[2.5]" />
                                  ) : (
                                    <ChevronRight className="h-4 w-4 stroke-[2.5]" />
                                  )}
                                </div>

                                {/* Week / Module Title */}
                                <span className="text-base sm:text-lg font-bold text-slate-800 tracking-tight group-hover:text-blue-950 transition-colors">
                                  {weekTitle}
                                </span>
                              </div>

                              {/* Right status badge */}
                              <div className="flex items-center gap-2 shrink-0 ml-2">
                                <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full hidden sm:inline">
                                  {totalCount} {totalCount === 1 ? 'item' : 'items'}
                                </span>
                              </div>
                            </button>

                            {/* Accordion Expanded Content: ONLY Module Description + PDFs & Links */}
                            {isExpanded && (
                              <div className="pl-4 sm:pl-16 pr-4 sm:pr-8 pb-7 pt-1 space-y-5 animate-in fade-in duration-150">
                                {/* Module Description Box (Only displays the module description inside) */}
                                {mod.description && mod.description.trim() && (
                                  <div className="rounded-md bg-[#FBF4FA] border-l-[5px] border-l-[#861F69] p-4 sm:p-5 shadow-2xs">
                                    <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed font-normal whitespace-pre-line">
                                      {mod.description.trim()}
                                    </p>
                                  </div>
                                )}

                                {/* 1. Downloadable PDF Materials Rows (with Blue PDF Icon) */}
                                {allPdfs.length > 0 && (
                                  <div className="space-y-1 divide-y divide-slate-100">
                                    {allPdfs.map((mat) => (
                                      <div
                                        key={mat.id}
                                        className="flex items-center justify-between py-2.5 px-2 hover:bg-slate-50/80 rounded-lg group transition-colors"
                                      >
                                        <div
                                          onClick={() => setPreviewMaterial(mat)}
                                          className="flex items-center gap-3 cursor-pointer overflow-hidden flex-1 mr-2"
                                        >
                                          <BluePdfIcon />
                                          <div className="overflow-hidden">
                                            <span className="text-sm font-semibold text-slate-800 group-hover:text-blue-900 group-hover:underline transition-colors truncate block">
                                              {mat.title}
                                            </span>
                                            <span className="text-[10px] text-slate-400 truncate block">
                                              {mat.originalFilename} • {(mat.fileSize / 1024).toFixed(1)} KB
                                            </span>
                                          </div>
                                        </div>

                                        <div className="flex items-center gap-1.5 shrink-0">
                                          <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setPreviewMaterial(mat)}
                                            className="h-7 px-2.5 text-xs text-slate-700 hover:text-blue-900 border-slate-200 hover:bg-blue-50/50 gap-1 rounded-lg"
                                            title="Preview document in browser"
                                          >
                                            <Eye className="h-3.5 w-3.5" />
                                            <span className="hidden sm:inline">Preview</span>
                                          </Button>
                                          <a
                                            href={contentApi.getMaterialDownloadUrl(mat.id)}
                                            download={mat.originalFilename}
                                          >
                                            <Button
                                              size="sm"
                                              className="h-7 px-2.5 text-xs bg-blue-900 hover:bg-blue-800 text-white gap-1 rounded-lg shadow-2xs"
                                              title="Download file"
                                            >
                                              <Download className="h-3.5 w-3.5" />
                                              <span className="hidden sm:inline">Download</span>
                                            </Button>
                                          </a>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}

                                {/* 2. Approved External Resource Links */}
                                {allLinks.length > 0 && (
                                  <div className="space-y-1 divide-y divide-slate-100">
                                    {allLinks.map((res) => (
                                      <div
                                        key={res.id}
                                        className="flex items-center justify-between py-2 px-2 hover:bg-slate-50/80 rounded-lg group transition-colors"
                                      >
                                        <a
                                          href={res.url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="flex items-center gap-3 overflow-hidden flex-1 mr-2"
                                        >
                                          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shrink-0 shadow-2xs">
                                            <ExternalLink className="h-4 w-4" />
                                          </div>
                                          <div className="overflow-hidden">
                                            <span className="text-sm font-semibold text-slate-800 group-hover:text-blue-900 group-hover:underline truncate block">
                                              {res.title}
                                            </span>
                                            {res.description && (
                                              <span className="text-[10px] text-slate-400 truncate block">
                                                {res.description}
                                              </span>
                                            )}
                                          </div>
                                        </a>

                                        <a
                                          href={res.url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="shrink-0"
                                        >
                                          <Button
                                            variant="outline"
                                            size="sm"
                                            className="h-7 px-2.5 text-xs text-blue-900 border-blue-200 hover:bg-blue-50 gap-1 rounded-lg"
                                          >
                                            <span>Open Link</span>
                                            <ExternalLink className="h-3 w-3" />
                                          </Button>
                                        </a>
                                      </div>
                                    ))}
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
              )}

              {/* ========================================================= */}
              {/* TAB 2: LIVE ZOOM CLASSES INSIDE THE COURSE                */}
              {/* ========================================================= */}
              {activeTab === 'zoom' && (
                <div className="space-y-6">
                  {/* Security Access Blocked Alert */}
                  {joinBlockedError && (
                    <div className="rounded-2xl border-2 border-red-300 bg-red-50 p-4 text-xs text-red-900 shadow-sm flex items-start justify-between gap-3 animate-in fade-in">
                      <div className="flex items-start gap-3">
                        <div className="h-8 w-8 rounded-lg bg-red-100 text-red-700 flex items-center justify-center shrink-0 mt-0.5">
                          <AlertTriangle className="h-4 w-4" />
                        </div>
                        <div className="space-y-1">
                          <h4 className="font-bold text-red-950 text-sm">Access Denied &bull; Unauthorized Entry Blocked</h4>
                          <p className="leading-relaxed text-red-800">{joinBlockedError}</p>
                          <p className="text-[11px] text-red-600">
                            Only verified students with an active monthly tuition subscription can enter this classroom. Please settle pending payments or contact administration.
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => setJoinBlockedError(null)}
                        className="text-red-400 hover:text-red-700 p-1"
                        title="Dismiss"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  )}

                  {/* Verification Success Notice */}
                  {joiningSuccessNotice && (
                    <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs text-emerald-900 shadow-xs flex items-center justify-between gap-3 animate-in fade-in">
                      <div className="flex items-center gap-2.5">
                        <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span className="font-semibold">{joiningSuccessNotice}</span>
                      </div>
                      <button
                        onClick={() => setJoiningSuccessNotice(null)}
                        className="text-emerald-500 hover:text-emerald-800 p-0.5"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  {/* Live Now Alert Banner if ongoing */}
                  {activeLiveMeeting && (
                    <div className="rounded-2xl border-2 border-red-500 bg-gradient-to-r from-red-600 to-rose-700 p-6 text-white shadow-lg flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="flex h-3 w-3 rounded-full bg-white animate-ping" />
                          <span className="font-extrabold uppercase text-xs tracking-wider bg-white/20 px-2 py-0.5 rounded">
                            Class In Progress Now
                          </span>
                        </div>
                        <h2 className="text-xl font-black">{activeLiveMeeting.topic}</h2>
                        {activeLiveMeeting.agenda && (
                          <p className="text-xs text-red-100 line-clamp-1">{activeLiveMeeting.agenda}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <Button
                          size="lg"
                          onClick={() => handleJoinClassroom(activeLiveMeeting.id)}
                          disabled={joiningMeetingId === activeLiveMeeting.id}
                          className="bg-white hover:bg-slate-100 text-red-700 font-extrabold text-sm gap-2 shadow-md"
                        >
                          {joiningMeetingId === activeLiveMeeting.id ? (
                            <>
                              <Clock className="h-4 w-4 animate-spin text-red-700" />
                              Verifying Authorization...
                            </>
                          ) : (
                            <>
                              <Video className="h-5 w-5 text-red-700" />
                              Launch Zoom Classroom
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Scheduled & Continuous Zoom Classrooms */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Video className="h-5 w-5 text-indigo-700" />
                        <h3 className="text-base font-bold text-slate-900">
                          Live Course Classrooms ({activeClassrooms.length})
                        </h3>
                      </div>
                      <span className="text-xs text-slate-500">
                        Continuous Access &bull; Use continuously for all lecture sessions
                      </span>
                    </div>

                    {activeClassrooms.length === 0 ? (
                      <Card className="border-slate-200 shadow-sm">
                        <CardContent className="py-16 text-center">
                          <Video className="mx-auto h-12 w-12 text-slate-300" />
                          <h4 className="mt-3 text-sm font-semibold text-slate-800">
                            No Live Classrooms Created Yet
                          </h4>
                          <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                            Your faculty instructor has not created a live Zoom classroom for this course batch yet. Check back soon for updates.
                          </p>
                        </CardContent>
                      </Card>
                    ) : (
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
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
                            <Card
                              key={meeting.id}
                              className={`border shadow-sm overflow-hidden flex flex-col justify-between transition-all ${
                                isLive
                                  ? 'border-red-300 ring-2 ring-red-100 bg-red-50/20'
                                  : 'border-slate-200 hover:border-indigo-300 hover:shadow-md'
                              }`}
                            >
                              <CardHeader className="bg-slate-50/70 p-4 border-b border-slate-100">
                                <div className="flex items-center justify-between gap-2 mb-1.5">
                                  <Badge
                                    className={`text-[10px] ${
                                      isLive
                                        ? 'animate-pulse bg-red-600 text-white'
                                        : 'bg-emerald-600 text-white'
                                    }`}
                                  >
                                    {isLive ? 'LIVE NOW' : 'CONTINUOUS CLASSROOM'}
                                  </Badge>
                                  <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                                    <Clock className="h-3.5 w-3.5" />
                                    Continuous Access
                                  </span>
                                </div>
                                <CardTitle className="text-base font-bold text-slate-900 leading-snug">
                                  {meeting.topic}
                                </CardTitle>
                                {meeting.agenda && (
                                  <CardDescription className="text-xs text-slate-600 line-clamp-1">
                                    {meeting.agenda}
                                  </CardDescription>
                                )}
                              </CardHeader>

                              <CardContent className="p-4 space-y-3.5 text-xs">
                                <div className="grid grid-cols-2 gap-2 text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-100">
                                  <div className="space-y-0.5">
                                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Class Date</span>
                                    <span className="font-semibold text-slate-800">{formattedDate}</span>
                                  </div>
                                  <div className="space-y-0.5">
                                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Start Time</span>
                                    <span className="font-semibold text-indigo-900">{formattedTime}</span>
                                  </div>
                                </div>

                                {/* Security Authorization Notice (Credentials kept private) */}
                                <div className="flex items-start gap-2.5 p-2.5 rounded-lg bg-emerald-50/80 border border-emerald-200 text-[11px] text-emerald-950 font-medium">
                                  <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                                  <div className="space-y-0.5">
                                    <span className="font-bold text-emerald-900 block">Verified Student Identity Required</span>
                                    <span className="text-emerald-800 text-[10px] block leading-snug">
                                      Your official Student ID & Name will automatically be set as your Zoom display name. Unauthorized attendees without an ID will be blocked by the instructor.
                                    </span>
                                  </div>
                                </div>

                                {/* Secure Join Action (Direct links & credentials hidden from public view) */}
                                <div className="pt-1">
                                  <Button
                                    size="sm"
                                    onClick={() => handleJoinClassroom(meeting.id)}
                                    disabled={joiningMeetingId === meeting.id}
                                    className={`w-full text-xs font-bold gap-1.5 shadow-xs ${
                                      isLive
                                        ? 'bg-red-600 hover:bg-red-700 text-white animate-pulse'
                                        : 'bg-indigo-700 hover:bg-indigo-800 text-white'
                                    }`}
                                  >
                                    {joiningMeetingId === meeting.id ? (
                                      <>
                                        <Clock className="h-3.5 w-3.5 animate-spin" />
                                        Verifying Authorization...
                                      </>
                                    ) : (
                                      <>
                                        <Video className="h-4 w-4" />
                                        {isLive ? 'Join Live Now' : 'Join Zoom Classroom'}
                                      </>
                                    )}
                                  </Button>
                                </div>
                              </CardContent>
                            </Card>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Past Completed Classes History */}
                  {pastMeetings.length > 0 && (
                    <div className="space-y-3 pt-6 border-t border-slate-200">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Past Class Sessions ({pastMeetings.length})
                      </h4>
                      <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white overflow-hidden text-xs">
                        {pastMeetings.map((p) => (
                          <div key={p.id} className="p-3.5 flex items-center justify-between hover:bg-slate-50">
                            <div>
                              <p className="font-semibold text-slate-900">{p.topic}</p>
                              <p className="text-[11px] text-slate-500">
                                {new Date(p.startTime).toLocaleDateString('en-GB')} • {p.durationMinutes} mins
                              </p>
                            </div>
                            <Badge variant="secondary" className="text-[10px]">
                              COMPLETED
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* Modal: Protected PDF Preview */}
          {previewMaterial && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
              <div className="w-full max-w-4xl h-[85vh] rounded-2xl border border-slate-200 bg-white shadow-2xl flex flex-col overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 bg-slate-50">
                  <div className="flex items-center gap-2.5 overflow-hidden">
                    <FileText className="h-4 w-4 text-red-600 shrink-0" />
                    <h3 className="text-sm font-bold text-slate-900 truncate">
                      {previewMaterial.title}
                    </h3>
                    <span className="text-xs text-slate-400 shrink-0 hidden sm:inline">
                      ({previewMaterial.originalFilename})
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={contentApi.getMaterialDownloadUrl(previewMaterial.id)}
                      download={previewMaterial.originalFilename}
                    >
                      <Button size="sm" className="h-8 gap-1.5 text-xs bg-blue-900 hover:bg-blue-800 text-white">
                        <Download className="h-3.5 w-3.5" />
                        Download PDF
                      </Button>
                    </a>
                    <button
                      onClick={() => setPreviewMaterial(null)}
                      className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                </div>

                <div className="flex-1 bg-slate-100 p-2">
                  <iframe
                    src={contentApi.getMaterialViewUrl(previewMaterial.id)}
                    className="w-full h-full rounded-xl border-0 bg-white"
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
