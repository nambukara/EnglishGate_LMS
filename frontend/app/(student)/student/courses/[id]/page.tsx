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
  CheckCircle,
  AlertCircle,
  X,
  ChevronDown,
  ChevronUp,
  Video,
  Building,
  Calendar,
  Copy,
  Check,
  Search,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  User,
  Radio,
  FileCheck,
  Globe,
  Share2,
} from 'lucide-react';
import { ErrorMessage } from '@/components/common/error-message';
import { LoadingIndicator } from '@/components/common/loading-indicator';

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

  // Selection & UI states
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});
  const [curriculumSearch, setCurriculumSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // PDF Preview modal state
  const [previewMaterial, setPreviewMaterial] = useState<Material | null>(null);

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
      setModules(fetchedModules);
      setZoomMeetings(meetingsRes || []);

      // Fetch lessons, module-level materials, and module-level resources
      const lessonsMap: Record<string, Lesson[]> = {};
      const modMaterialsMap: Record<string, Material[]> = {};
      const modResourcesMap: Record<string, ExternalResource[]> = {};
      const expandMap: Record<string, boolean> = {};

      let firstLessonToSelect: Lesson | null = null;

      await Promise.all(
        fetchedModules.map(async (mod, idx) => {
          expandMap[mod.id] = idx === 0 || true; // Auto-expand all modules
          const [lessonsRes, matsRes, resRes] = await Promise.all([
            contentApi.getLessonsByModule(mod.id).catch(() => ({ data: [] as Lesson[] })),
            contentApi.getMaterialsByModule(mod.id).catch(() => ({ data: [] as Material[] })),
            contentApi.getResourcesByModule(mod.id).catch(() => ({ data: [] as ExternalResource[] })),
          ]);

          const lessons = lessonsRes.data || [];
          lessonsMap[mod.id] = lessons;
          modMaterialsMap[mod.id] = matsRes.data || [];
          modResourcesMap[mod.id] = resRes.data || [];

          if (!firstLessonToSelect && lessons.length > 0) {
            firstLessonToSelect = lessons[0];
          }
        })
      );

      setLessonsByModule(lessonsMap);
      setModuleMaterials(modMaterialsMap);
      setModuleResources(modResourcesMap);
      setExpandedModules(expandMap);

      if (firstLessonToSelect) {
        handleSelectLesson(firstLessonToSelect);
      }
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

  // Select lesson & load its direct materials/resources if missing
  const handleSelectLesson = async (lesson: Lesson) => {
    setSelectedLesson(lesson);
    try {
      const [matsRes, resRes] = await Promise.all([
        contentApi.getMaterialsByLesson(lesson.id).catch(() => ({ data: [] as Material[] })),
        contentApi.getResourcesByLesson(lesson.id).catch(() => ({ data: [] as ExternalResource[] })),
      ]);
      setSelectedLesson({
        ...lesson,
        materials: matsRes.data || [],
        resources: resRes.data || [],
      });
    } catch {
      // keep lesson as is
    }
  };

  // Toggle module expansion in left sidebar
  const toggleModule = (modId: string) => {
    setExpandedModules((prev) => ({
      ...prev,
      [modId]: !prev[modId],
    }));
  };

  // Flattened ordered lessons for next/previous navigation
  const allLessonsOrdered = useMemo(() => {
    const list: Lesson[] = [];
    modules.forEach((mod) => {
      const lessons = lessonsByModule[mod.id] || [];
      list.push(...lessons);
    });
    return list;
  }, [modules, lessonsByModule]);

  const currentLessonIndex = useMemo(() => {
    if (!selectedLesson) return -1;
    return allLessonsOrdered.findIndex((l) => l.id === selectedLesson.id);
  }, [allLessonsOrdered, selectedLesson]);

  const handleNextLesson = () => {
    if (currentLessonIndex >= 0 && currentLessonIndex < allLessonsOrdered.length - 1) {
      handleSelectLesson(allLessonsOrdered[currentLessonIndex + 1]);
    }
  };

  const handlePrevLesson = () => {
    if (currentLessonIndex > 0) {
      handleSelectLesson(allLessonsOrdered[currentLessonIndex - 1]);
    }
  };

  // Zoom meetings segregation
  const now = new Date();
  const liveOrUpcomingMeetings = useMemo(() => {
    return zoomMeetings.filter((m) => {
      const start = new Date(m.startTime).getTime();
      const end = start + m.durationMinutes * 60000;
      return end >= now.getTime() && m.status !== 'CANCELLED' && m.status !== 'COMPLETED';
    });
  }, [zoomMeetings, now]);

  const activeLiveMeeting = useMemo(() => {
    return zoomMeetings.find((m) => {
      if (m.status === 'LIVE') return true;
      const start = new Date(m.startTime).getTime();
      const end = start + m.durationMinutes * 60000;
      return now.getTime() >= start && now.getTime() <= end && m.status !== 'CANCELLED';
    });
  }, [zoomMeetings, now]);

  const pastMeetings = useMemo(() => {
    return zoomMeetings.filter((m) => {
      const start = new Date(m.startTime).getTime();
      const end = start + m.durationMinutes * 60000;
      return end < now.getTime() || m.status === 'COMPLETED';
    });
  }, [zoomMeetings, now]);

  // Count total learning resources
  const totalMaterialsCount = useMemo(() => {
    let count = 0;
    Object.values(moduleMaterials).forEach((m) => (count += m.length));
    Object.values(lessonsByModule).forEach((lessons) => {
      lessons.forEach((l) => (count += l.materials?.length || 0));
    });
    return count;
  }, [moduleMaterials, lessonsByModule]);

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
        <div className="space-y-6">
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
                        <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                          course.deliveryMode === 'ONLINE'
                            ? 'bg-purple-500/30 text-purple-200 border-purple-400/30'
                            : 'bg-emerald-500/30 text-emerald-200 border-emerald-400/30'
                        }`}>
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
                          <span>Instructor: <strong>{course.assignedTeacher.firstName} {course.assignedTeacher.lastName}</strong></span>
                        </div>
                      )}
                    </div>

                    {/* Quick Metrics Badges */}
                    <div className="flex items-center gap-3 bg-white/10 p-3 rounded-xl border border-white/10 shrink-0">
                      <div className="text-center px-3">
                        <span className="text-[10px] font-medium uppercase tracking-wider text-blue-200 block">Modules</span>
                        <span className="text-xl font-bold">{modules.length}</span>
                      </div>
                      <div className="h-8 w-px bg-white/20" />
                      <div className="text-center px-3">
                        <span className="text-[10px] font-medium uppercase tracking-wider text-blue-200 block">Lessons</span>
                        <span className="text-xl font-bold text-blue-100">{allLessonsOrdered.length}</span>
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
                  <span>Course Content & Study Materials ({allLessonsOrdered.length} Lessons)</span>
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
                  <span>Live Zoom Classes ({liveOrUpcomingMeetings.length} Scheduled)</span>
                  {activeLiveMeeting && (
                    <span className="flex h-2 w-2 rounded-full bg-red-600 animate-ping ml-1" />
                  )}
                </button>
              </div>

              {/* ========================================================= */}
              {/* TAB 1: CURRICULUM, LESSONS & MATERIALS                    */}
              {/* ========================================================= */}
              {activeTab === 'curriculum' && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  {/* Left Column: Interactive Curriculum Navigator */}
                  <div className="lg:col-span-4 space-y-4">
                    <Card className="border-slate-200 shadow-sm overflow-hidden">
                      <CardHeader className="bg-slate-50 border-b border-slate-200/80 p-4">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <Layers className="h-4 w-4 text-blue-900" />
                            <CardTitle className="text-sm font-bold text-slate-900">
                              Curriculum Outline
                            </CardTitle>
                          </div>
                          <Badge variant="outline" className="text-[10px] font-semibold">
                            {modules.length} Modules
                          </Badge>
                        </div>
                        <div className="relative">
                          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                          <Input
                            type="text"
                            placeholder="Search lesson topic or title..."
                            value={curriculumSearch}
                            onChange={(e) => setCurriculumSearch(e.target.value)}
                            className="h-8 pl-8 text-xs bg-white"
                          />
                        </div>
                      </CardHeader>

                      <CardContent className="p-2 space-y-2 max-h-[620px] overflow-y-auto">
                        {modules.length === 0 ? (
                          <div className="p-8 text-center text-xs text-slate-500">
                            <BookOpen className="mx-auto h-8 w-8 text-slate-300 mb-2" />
                            No published learning modules yet for this course.
                          </div>
                        ) : (
                          modules.map((mod, modIdx) => {
                            const allModLessons = lessonsByModule[mod.id] || [];
                            const modMats = moduleMaterials[mod.id] || [];
                            const modRes = moduleResources[mod.id] || [];

                            // Filter lessons if search active
                            const filteredLessons = allModLessons.filter((l) => {
                              if (!curriculumSearch.trim()) return true;
                              return l.title.toLowerCase().includes(curriculumSearch.toLowerCase());
                            });

                            const isExpanded = !!expandedModules[mod.id];

                            return (
                              <div
                                key={mod.id || `mod-${modIdx}`}
                                className="rounded-xl border border-slate-200 overflow-hidden bg-white shadow-2xs"
                              >
                                <button
                                  onClick={() => toggleModule(mod.id)}
                                  className="w-full flex items-center justify-between p-3 bg-slate-50/80 hover:bg-slate-100/80 text-left transition-colors border-b border-slate-100"
                                >
                                  <div className="space-y-0.5">
                                    <span className="font-mono text-[10px] font-bold text-blue-900 uppercase">
                                      Module {mod.order || modIdx + 1}
                                    </span>
                                    <h4 className="text-xs font-bold text-slate-900 leading-snug">
                                      {mod.title}
                                    </h4>
                                  </div>
                                  <div className="flex items-center gap-1.5 text-slate-400 shrink-0 ml-2">
                                    <span className="text-[10px] font-semibold text-slate-500 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                                      {allModLessons.length} lessons
                                    </span>
                                    {isExpanded ? (
                                      <ChevronUp className="h-3.5 w-3.5" />
                                    ) : (
                                      <ChevronDown className="h-3.5 w-3.5" />
                                    )}
                                  </div>
                                </button>

                                {isExpanded && (
                                  <div className="divide-y divide-slate-100 p-1.5 bg-white space-y-1">
                                    {/* Direct Module PDFs (Master documents attached directly to module) */}
                                    {modMats.length > 0 && (
                                      <div className="p-2 rounded-lg bg-red-50/60 border border-red-100 space-y-1.5">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-red-800 flex items-center gap-1">
                                          <FileText className="h-3 w-3 text-red-600" />
                                          Module Master Documents ({modMats.length})
                                        </span>
                                        {modMats.map((mat) => (
                                          <div
                                            key={mat.id}
                                            className="flex items-center justify-between gap-2 text-xs bg-white p-2 rounded border border-red-100"
                                          >
                                            <span className="font-medium text-slate-800 truncate text-[11px]">
                                              {mat.title}
                                            </span>
                                            <div className="flex items-center gap-1 shrink-0">
                                              <button
                                                onClick={() => setPreviewMaterial(mat)}
                                                className="p-1 rounded text-blue-900 hover:bg-blue-50"
                                                title="Preview Document"
                                              >
                                                <Eye className="h-3.5 w-3.5" />
                                              </button>
                                              <a
                                                href={contentApi.getMaterialDownloadUrl(mat.id)}
                                                download={mat.originalFilename}
                                                className="p-1 rounded text-red-700 hover:bg-red-50"
                                                title="Download PDF"
                                              >
                                                <Download className="h-3.5 w-3.5" />
                                              </a>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    )}

                                    {/* Direct Module Links */}
                                    {modRes.length > 0 && (
                                      <div className="p-2 rounded-lg bg-blue-50/60 border border-blue-100 space-y-1.5">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-blue-800 flex items-center gap-1">
                                          <Globe className="h-3 w-3 text-blue-600" />
                                          Module Study Links ({modRes.length})
                                        </span>
                                        {modRes.map((res) => (
                                          <a
                                            key={res.id}
                                            href={res.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex items-center justify-between gap-2 text-xs bg-white p-2 rounded border border-blue-100 hover:bg-blue-50/50"
                                          >
                                            <span className="font-medium text-blue-900 truncate text-[11px]">
                                              {res.title}
                                            </span>
                                            <ExternalLink className="h-3 w-3 text-blue-600 shrink-0" />
                                          </a>
                                        ))}
                                      </div>
                                    )}

                                    {/* Module Lessons List */}
                                    {filteredLessons.length === 0 ? (
                                      <div className="p-3 text-[11px] text-slate-400 text-center">
                                        {curriculumSearch ? 'No lessons match search' : 'No lessons in this module'}
                                      </div>
                                    ) : (
                                      filteredLessons.map((lesson, lesIdx) => {
                                        const isSelected = selectedLesson?.id === lesson.id;

                                        return (
                                          <button
                                            key={lesson.id || `les-${lesIdx}`}
                                            onClick={() => handleSelectLesson(lesson)}
                                            className={`w-full flex items-center justify-between p-2.5 rounded-lg text-left transition-all text-xs ${
                                              isSelected
                                                ? 'bg-blue-900 text-white font-bold shadow-xs'
                                                : 'text-slate-700 hover:bg-slate-100/80'
                                            }`}
                                          >
                                            <div className="flex items-center gap-2 overflow-hidden">
                                              <FileText
                                                className={`h-3.5 w-3.5 shrink-0 ${
                                                  isSelected ? 'text-blue-200' : 'text-slate-400'
                                                }`}
                                              />
                                              <span className="truncate">{lesson.title}</span>
                                            </div>
                                            <span
                                              className={`text-[10px] shrink-0 ml-1.5 font-mono px-1.5 py-0.5 rounded ${
                                                isSelected
                                                  ? 'bg-blue-800 text-blue-200'
                                                  : 'bg-slate-100 text-slate-500'
                                              }`}
                                            >
                                              {lesson.lessonType}
                                            </span>
                                          </button>
                                        );
                                      })
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })
                        )}
                      </CardContent>
                    </Card>
                  </div>

                  {/* Right Column: Selected Lesson Content & Study Resources */}
                  <div className="lg:col-span-8 space-y-6">
                    {selectedLesson ? (
                      <Card className="border-slate-200 shadow-sm overflow-hidden">
                        {/* Lesson Header */}
                        <CardHeader className="border-b border-slate-100 bg-slate-50/70 p-6">
                          <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                            <div className="flex items-center gap-2">
                              <span className="rounded bg-blue-100 px-2 py-0.5 font-mono text-xs font-bold text-blue-900">
                                {selectedLesson.lessonType}
                              </span>
                              <span className="text-xs text-slate-500 font-medium">
                                Lesson #{selectedLesson.order}
                              </span>
                            </div>
                            {selectedLesson.estimatedDuration && (
                              <span className="flex items-center gap-1.5 text-xs text-slate-600 bg-white border border-slate-200 px-2.5 py-1 rounded-full shadow-2xs font-medium">
                                <Clock className="h-3.5 w-3.5 text-slate-500" />
                                {selectedLesson.estimatedDuration}
                              </span>
                            )}
                          </div>

                          <CardTitle className="text-xl sm:text-2xl font-bold text-slate-900">
                            {selectedLesson.title}
                          </CardTitle>
                          {selectedLesson.description && (
                            <CardDescription className="text-xs text-slate-600 mt-1 leading-relaxed">
                              {selectedLesson.description}
                            </CardDescription>
                          )}
                        </CardHeader>

                        <CardContent className="p-6 space-y-6">
                          {/* Reading Instructions / Summary */}
                          {selectedLesson.content && (
                            <div className="rounded-xl bg-slate-50 p-5 border border-slate-200/80 space-y-2">
                              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                                <FileCheck className="h-4 w-4 text-blue-900" />
                                Lesson Reading Notes & Instructions
                              </h4>
                              <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line font-sans">
                                {selectedLesson.content}
                              </p>
                            </div>
                          )}

                          {/* Protected PDF Materials */}
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <FileText className="h-4 w-4 text-red-600" />
                                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                                  Downloadable PDF Notes & Handouts
                                </h4>
                              </div>
                              <span className="text-[11px] text-slate-500">
                                {selectedLesson.materials?.length || 0} document(s)
                              </span>
                            </div>

                            {!selectedLesson.materials || selectedLesson.materials.length === 0 ? (
                              <div className="p-4 rounded-lg bg-slate-50 text-center text-xs text-slate-400 italic border border-slate-100">
                                No lesson-specific PDF attachments. Check module master documents above.
                              </div>
                            ) : (
                              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                {selectedLesson.materials.map((mat) => (
                                  <div
                                    key={mat.id}
                                    className="flex flex-col justify-between rounded-xl border border-slate-200 p-3.5 bg-white hover:border-blue-300 transition-all shadow-2xs gap-3"
                                  >
                                    <div className="flex items-start gap-3">
                                      <div className="rounded-lg bg-red-50 p-2.5 text-red-600 shrink-0">
                                        <FileText className="h-5 w-5" />
                                      </div>
                                      <div className="overflow-hidden">
                                        <p className="text-xs font-bold text-slate-900 truncate">{mat.title}</p>
                                        <p className="text-[10px] text-slate-500 truncate mt-0.5">
                                          {mat.originalFilename} • {(mat.fileSize / 1024).toFixed(1)} KB
                                        </p>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setPreviewMaterial(mat)}
                                        className="flex-1 h-8 gap-1 text-[11px] text-blue-900 hover:bg-blue-50 border-blue-200"
                                      >
                                        <Eye className="h-3.5 w-3.5" />
                                        Preview
                                      </Button>
                                      <a
                                        href={contentApi.getMaterialDownloadUrl(mat.id)}
                                        download={mat.originalFilename}
                                        className="flex-1"
                                      >
                                        <Button
                                          size="sm"
                                          className="w-full h-8 gap-1 text-[11px] bg-blue-900 hover:bg-blue-800 text-white"
                                        >
                                          <Download className="h-3.5 w-3.5" />
                                          Download
                                        </Button>
                                      </a>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Approved External Resources Section */}
                          <div className="space-y-3 pt-3 border-t border-slate-100">
                            <div className="flex items-center gap-2">
                              <ExternalLink className="h-4 w-4 text-blue-900" />
                              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                                Approved External Resources & Links
                              </h4>
                            </div>

                            {!selectedLesson.resources || selectedLesson.resources.length === 0 ? (
                              <p className="text-xs text-slate-400 italic">
                                No external resources attached to this lesson.
                              </p>
                            ) : (
                              <div className="space-y-2">
                                {selectedLesson.resources.map((res) => (
                                  <div
                                    key={res.id}
                                    className="flex items-center justify-between rounded-xl border border-slate-200 p-3 bg-white hover:border-blue-200 transition-colors gap-3"
                                  >
                                    <div className="overflow-hidden">
                                      <div className="flex items-center gap-2">
                                        <p className="text-xs font-bold text-slate-900 truncate">{res.title}</p>
                                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold text-slate-600">
                                          {res.resourceType}
                                        </span>
                                      </div>
                                      {res.description && (
                                        <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                                          {res.description}
                                        </p>
                                      )}
                                    </div>

                                    <a
                                      href={res.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 px-3 py-1.5 text-xs font-semibold text-blue-900 transition-colors shrink-0"
                                    >
                                      Open Link
                                      <ExternalLink className="h-3.5 w-3.5" />
                                    </a>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Lesson Navigation Footer: Previous / Next buttons */}
                          <div className="flex items-center justify-between pt-6 border-t border-slate-200">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={handlePrevLesson}
                              disabled={currentLessonIndex <= 0}
                              className="text-xs gap-1.5 border-slate-200"
                            >
                              <ChevronLeft className="h-4 w-4" />
                              Previous Lesson
                            </Button>

                            <span className="text-xs text-slate-400">
                              Lesson {currentLessonIndex + 1} of {allLessonsOrdered.length}
                            </span>

                            <Button
                              size="sm"
                              onClick={handleNextLesson}
                              disabled={currentLessonIndex >= allLessonsOrdered.length - 1}
                              className="text-xs gap-1.5 bg-blue-900 hover:bg-blue-800 text-white"
                            >
                              Next Lesson
                              <ChevronRight className="h-4 w-4" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ) : (
                      <Card className="border-slate-200 shadow-sm">
                        <CardContent className="py-20 text-center">
                          <BookOpen className="mx-auto h-12 w-12 text-slate-300" />
                          <h3 className="mt-3 text-sm font-semibold text-slate-900">
                            Select a Lesson to Begin Learning
                          </h3>
                          <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                            Choose a lesson from the left curriculum sidebar to study lecture notes, view approved web links, and download study PDFs.
                          </p>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </div>
              )}

              {/* ========================================================= */}
              {/* TAB 2: LIVE ZOOM CLASSES INSIDE THE COURSE                */}
              {/* ========================================================= */}
              {activeTab === 'zoom' && (
                <div className="space-y-6">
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
                        <a
                          href={activeLiveMeeting.joinUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => zoomService.joinMeeting(activeLiveMeeting.id).catch(() => {})}
                        >
                          <Button size="lg" className="bg-white hover:bg-slate-100 text-red-700 font-extrabold text-sm gap-2 shadow-md">
                            <Video className="h-5 w-5 text-red-700" />
                            Launch Zoom Classroom
                          </Button>
                        </a>
                      </div>
                    </div>
                  )}

                  {/* Scheduled & Upcoming Zoom Classes */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Video className="h-5 w-5 text-indigo-700" />
                        <h3 className="text-base font-bold text-slate-900">
                          Scheduled Live Zoom Sessions ({liveOrUpcomingMeetings.length})
                        </h3>
                      </div>
                      <span className="text-xs text-slate-500">
                        Times displayed in local institute timetable (Asia/Colombo)
                      </span>
                    </div>

                    {liveOrUpcomingMeetings.length === 0 ? (
                      <Card className="border-slate-200 shadow-sm">
                        <CardContent className="py-16 text-center">
                          <Video className="mx-auto h-12 w-12 text-slate-300" />
                          <h4 className="mt-3 text-sm font-semibold text-slate-800">
                            No Live Zoom Classes Scheduled
                          </h4>
                          <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                            Your faculty instructor has not scheduled any upcoming live Zoom sessions for this course batch. Check back soon for updates.
                          </p>
                        </CardContent>
                      </Card>
                    ) : (
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        {liveOrUpcomingMeetings.map((meeting) => {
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
                                    variant={isLive ? 'destructive' : 'default'}
                                    className={`text-[10px] ${
                                      isLive ? 'animate-pulse bg-red-600' : 'bg-indigo-700'
                                    }`}
                                  >
                                    {isLive ? 'LIVE NOW' : 'SCHEDULED'}
                                  </Badge>
                                  <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                                    <Clock className="h-3.5 w-3.5" />
                                    {meeting.durationMinutes} mins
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

                              <CardContent className="p-4 space-y-4 text-xs">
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

                                {/* Meeting Credentials Box with 1-click copy */}
                                <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                                  <div className="flex items-center justify-between">
                                    <span className="text-slate-500 text-[11px]">Meeting ID:</span>
                                    <div className="flex items-center gap-1.5 font-mono font-bold text-slate-900">
                                      <span>{meeting.zoomMeetingId}</span>
                                      <button
                                        onClick={() => handleCopy(meeting.zoomMeetingId, `id-${meeting.id}`)}
                                        className="text-slate-400 hover:text-blue-900 p-0.5 rounded"
                                        title="Copy Meeting ID"
                                      >
                                        {copiedId === `id-${meeting.id}` ? (
                                          <Check className="h-3 w-3 text-emerald-600" />
                                        ) : (
                                          <Copy className="h-3 w-3" />
                                        )}
                                      </button>
                                    </div>
                                  </div>

                                  {meeting.passcode && (
                                    <div className="flex items-center justify-between border-t border-slate-100 pt-1.5">
                                      <span className="text-slate-500 text-[11px]">Passcode:</span>
                                      <div className="flex items-center gap-1.5 font-mono font-bold text-slate-900">
                                        <span>{meeting.passcode}</span>
                                        <button
                                          onClick={() => handleCopy(meeting.passcode!, `pass-${meeting.id}`)}
                                          className="text-slate-400 hover:text-blue-900 p-0.5 rounded"
                                          title="Copy Passcode"
                                        >
                                          {copiedId === `pass-${meeting.id}` ? (
                                            <Check className="h-3 w-3 text-emerald-600" />
                                          ) : (
                                            <Copy className="h-3 w-3" />
                                          )}
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                </div>

                                {/* Join Actions */}
                                <div className="flex items-center gap-2 pt-1">
                                  <a
                                    href={meeting.joinUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={() => zoomService.joinMeeting(meeting.id).catch(() => {})}
                                    className="flex-1"
                                  >
                                    <Button
                                      size="sm"
                                      className={`w-full text-xs font-bold gap-1.5 shadow-xs ${
                                        isLive
                                          ? 'bg-red-600 hover:bg-red-700 text-white animate-pulse'
                                          : 'bg-indigo-700 hover:bg-indigo-800 text-white'
                                      }`}
                                    >
                                      <Video className="h-4 w-4" />
                                      {isLive ? 'Join Live Now' : 'Join Zoom Classroom'}
                                    </Button>
                                  </a>

                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleCopy(meeting.joinUrl, `link-${meeting.id}`)}
                                    className="h-8 text-xs border-slate-200"
                                    title="Copy Direct Join Link"
                                  >
                                    {copiedId === `link-${meeting.id}` ? (
                                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                                    ) : (
                                      <Share2 className="h-3.5 w-3.5 text-slate-600" />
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
