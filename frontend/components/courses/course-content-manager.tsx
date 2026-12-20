'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { ProtectedRoute } from '@/components/common/protected-route';
import { coursesApi } from '@/services/courses';
import { sanitizeUrl } from '@/lib/utils';
import { contentApi, CreateModulePayload, CreateLessonPayload, CreateResourcePayload } from '@/services/content';
import { zoomService } from '@/services/zoom';
import { enrollmentsApi } from '@/services/enrollments';
import { Course, CourseModule, Lesson, Material, ExternalResource, LessonType, ResourceType, ZoomMeeting, EnrolledStudentItem } from '@/types';
import {
  ArrowLeft,
  Plus,
  BookOpen,
  FileText,
  Link as LinkIcon,
  Upload,
  Trash2,
  Edit,
  Eye,
  CheckCircle,
  AlertTriangle,
  X,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Layers,
  Clock,
  ArrowUp,
  ArrowDown,
  Video,
  Building,
  Calendar,
  Copy,
  Check,
  Download,
  Share2,
  Play,
  Globe,
  Sparkles,
  Users,
  Search,
  GraduationCap,
  Mail,
  Phone,
  ShieldCheck,
  MessageSquare,
} from 'lucide-react';
import { CourseSmsBroadcastModal } from './course-sms-broadcast-modal';
import { ErrorMessage } from '@/components/common/error-message';
import { LoadingIndicator } from '@/components/common/loading-indicator';

export interface CourseContentManagerProps {
  role?: 'ADMIN' | 'TEACHER' | 'CENTER_MANAGER';
  courseId?: string;
  embedded?: boolean;
}

export function CourseContentManager({
  role = 'TEACHER',
  courseId: propCourseId,
  embedded = false,
}: CourseContentManagerProps) {
  const params = useParams();
  const courseId = propCourseId || (params?.id as string);

  // Active top-level tab
  const [activeTab, setActiveTab] = useState<'content' | 'zoom' | 'students'>('content');

  // Core data states
  const [course, setCourse] = useState<Course | null>(null);
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [lessonsByModule, setLessonsByModule] = useState<Record<string, Lesson[]>>({});
  const [materialsByModule, setMaterialsByModule] = useState<Record<string, Material[]>>({});
  const [resourcesByModule, setResourcesByModule] = useState<Record<string, ExternalResource[]>>({});
  const [zoomMeetings, setZoomMeetings] = useState<ZoomMeeting[]>([]);
  const [zoomStatusFilter, setZoomStatusFilter] = useState<'ALL' | 'SCHEDULED' | 'LIVE' | 'COMPLETED'>('ALL');
  const [enrolledStudents, setEnrolledStudents] = useState<EnrolledStudentItem[]>([]);
  const [enrolledStudentsLoading, setEnrolledStudentsLoading] = useState(false);
  const [studentRosterSearch, setStudentRosterSearch] = useState('');

  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isSmsModalOpen, setIsSmsModalOpen] = useState(false);

  // Modals state: Module
  const [isModuleModalOpen, setIsModuleModalOpen] = useState(false);
  const [editingModule, setEditingModule] = useState<CourseModule | null>(null);
  const [moduleForm, setModuleForm] = useState<CreateModulePayload>({
    title: '',
    description: '',
    status: 'DRAFT',
  });

  // Modals state: Direct Module PDF Upload
  const [isDirectPdfModalOpen, setIsDirectPdfModalOpen] = useState(false);
  const [directPdfModule, setDirectPdfModule] = useState<CourseModule | null>(null);
  const [directPdfTitle, setDirectPdfTitle] = useState('');
  const [directPdfFile, setDirectPdfFile] = useState<File | null>(null);
  const [directPdfLoading, setDirectPdfLoading] = useState(false);

  // Modals state: Direct Module Link
  const [isDirectLinkModalOpen, setIsDirectLinkModalOpen] = useState(false);
  const [directLinkModule, setDirectLinkModule] = useState<CourseModule | null>(null);
  const [directLinkForm, setDirectLinkForm] = useState<CreateResourcePayload>({
    title: '',
    description: '',
    url: '',
    resourceType: 'EXTERNAL_WEBSITE',
  });
  const [directLinkLoading, setDirectLinkLoading] = useState(false);

  // Modals state: Create Zoom Class for Course
  const [isZoomModalOpen, setIsZoomModalOpen] = useState(false);
  const [zoomTopic, setZoomTopic] = useState('');
  const [zoomAgenda, setZoomAgenda] = useState('');
  const [zoomStartDate, setZoomStartDate] = useState('');
  const [zoomStartTime, setZoomStartTime] = useState('');
  const [zoomDurationMinutes, setZoomDurationMinutes] = useState('60');
  const [zoomPasscode, setZoomPasscode] = useState('');
  const [zoomSubmitting, setZoomSubmitting] = useState(false);

  // Delete Confirmation Modal
  const [deleteConfirmation, setDeleteConfirmation] = useState<{
    type: 'module' | 'lesson' | 'material' | 'resource' | 'zoom';
    id: string;
    name: string;
  } | null>(null);

  // Copy helper
  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  // Format file size
  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Fetch all course data
  const fetchAllData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [courseRes, modulesRes, meetingsData, enrollmentsRes] = await Promise.all([
        coursesApi.getCourseById(courseId),
        contentApi.getModulesByCourse(courseId),
        zoomService.getMeetings({ courseId }).catch(() => []),
        enrollmentsApi.getCourseEnrolledStudents(courseId).catch(() => ({ data: { enrollments: [] } })),
      ]);

      setCourse(courseRes.data);
      const fetchedModules = modulesRes.data || [];
      setModules(fetchedModules);
      setZoomMeetings(meetingsData || []);
      setEnrolledStudents((enrollmentsRes.data as any)?.enrollments || []);

      // Auto-expand all modules and fetch lessons, materials, resources in parallel
      const expandMap: Record<string, boolean> = {};
      const newLessonsMap: Record<string, Lesson[]> = {};
      const newMaterialsMap: Record<string, Material[]> = {};
      const newResourcesMap: Record<string, ExternalResource[]> = {};

      const fetchers: Promise<void>[] = [];

      for (const m of fetchedModules) {
        expandMap[m.id] = true;

        fetchers.push(
          Promise.all([
            contentApi.getLessonsByModule(m.id).catch(() => ({ data: [] as Lesson[] })),
            contentApi.getMaterialsByModule(m.id).catch(() => ({ data: [] as Material[] })),
            contentApi.getResourcesByModule(m.id).catch(() => ({ data: [] as ExternalResource[] })),
          ]).then(([lessonsRes, matsRes, resRes]) => {
            newLessonsMap[m.id] = lessonsRes.data || [];
            newMaterialsMap[m.id] = matsRes.data || [];
            newResourcesMap[m.id] = resRes.data || [];
          })
        );
      }

      await Promise.all(fetchers);
      setExpandedModules(expandMap);
      setLessonsByModule(newLessonsMap);
      setMaterialsByModule(newMaterialsMap);
      setResourcesByModule(newResourcesMap);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load course details');
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const toggleModuleExpand = (modId: string) => {
    setExpandedModules((prev) => ({
      ...prev,
      [modId]: !prev[modId],
    }));
  };

  // ==========================================
  // MODULE ACTIONS
  // ==========================================
  const handleSaveModule = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (editingModule) {
        await contentApi.updateModule(editingModule.id, moduleForm);
        setSuccessMessage(`Module "${moduleForm.title}" updated successfully.`);
      } else {
        await contentApi.createModule(courseId, moduleForm);
        setSuccessMessage(`Module "${moduleForm.title}" created successfully.`);
      }
      setIsModuleModalOpen(false);
      setEditingModule(null);
      setTimeout(() => setSuccessMessage(null), 3000);
      fetchAllData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save module');
    }
  };

  const handleToggleModulePublish = async (mod: CourseModule) => {
    try {
      if (mod.status === 'PUBLISHED') {
        await contentApi.unpublishModule(mod.id);
        setSuccessMessage(`Module "${mod.title}" unpublished`);
      } else {
        await contentApi.publishModule(mod.id);
        setSuccessMessage(`Module "${mod.title}" published`);
      }
      setTimeout(() => setSuccessMessage(null), 3000);
      fetchAllData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to change module publication');
    }
  };

  const handleReorderModule = async (mod: CourseModule, direction: 'up' | 'down') => {
    const newOrder = direction === 'up' ? Math.max(1, mod.order - 1) : mod.order + 1;
    try {
      await contentApi.reorderModule(mod.id, newOrder);
      fetchAllData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to reorder module');
    }
  };

  // ==========================================
  // DIRECT PDF UPLOAD INTO MODULE
  // ==========================================
  const handleDirectPdfUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!directPdfModule || !directPdfFile) {
      setError('Please select a valid PDF file to upload.');
      return;
    }

    setDirectPdfLoading(true);
    setError(null);
    try {
      await contentApi.uploadModuleMaterial(directPdfModule.id, directPdfFile, directPdfTitle);
      setSuccessMessage(`PDF "${directPdfFile.name}" uploaded directly to "${directPdfModule.title}"!`);
      setIsDirectPdfModalOpen(false);
      setDirectPdfModule(null);
      setDirectPdfFile(null);
      setDirectPdfTitle('');
      setTimeout(() => setSuccessMessage(null), 3500);
      fetchAllData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to upload PDF file to module');
    } finally {
      setDirectPdfLoading(false);
    }
  };

  // ==========================================
  // DIRECT LINK / RESOURCE INTO MODULE
  // ==========================================
  const handleDirectLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!directLinkModule || !directLinkForm.title.trim() || !directLinkForm.url.trim()) {
      setError('Please provide both link title and target URL.');
      return;
    }

    setDirectLinkLoading(true);
    setError(null);
    try {
      await contentApi.createModuleResource(directLinkModule.id, directLinkForm);
      setSuccessMessage(`Link "${directLinkForm.title}" added directly to "${directLinkModule.title}"!`);
      setIsDirectLinkModalOpen(false);
      setDirectLinkModule(null);
      setDirectLinkForm({
        title: '',
        description: '',
        url: '',
        resourceType: 'EXTERNAL_WEBSITE',
      });
      setTimeout(() => setSuccessMessage(null), 3500);
      fetchAllData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to add resource link to module');
    } finally {
      setDirectLinkLoading(false);
    }
  };

  // ==========================================
  // ZOOM CLASS CREATION (ONLINE ZOOM CLASS)
  // ==========================================
  const handleCreateZoomMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!zoomTopic.trim() || !zoomStartDate || !zoomStartTime) {
      setError('Please fill in required fields (Topic, Date, and Start Time).');
      return;
    }

    setZoomSubmitting(true);
    setError(null);
    try {
      const combinedDateTime = new Date(`${zoomStartDate}T${zoomStartTime}:00`).toISOString();

      await zoomService.createMeeting({
        courseId,
        topic: zoomTopic.trim(),
        agenda: zoomAgenda.trim() || undefined,
        startTime: combinedDateTime,
        durationMinutes: parseInt(zoomDurationMinutes, 10) || 60,
        passcode: zoomPasscode.trim() || undefined,
        timezone: 'Asia/Colombo',
      });

      setSuccessMessage('Live Zoom class scheduled successfully!');
      setIsZoomModalOpen(false);
      setZoomTopic('');
      setZoomAgenda('');
      setZoomStartDate('');
      setZoomStartTime('');
      setTimeout(() => setSuccessMessage(null), 4000);
      fetchAllData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to schedule Zoom class');
    } finally {
      setZoomSubmitting(false);
    }
  };

  // ==========================================
  // DELETE CONFIRMATION HANDLER
  // ==========================================
  const handleExecuteDelete = async () => {
    if (!deleteConfirmation) return;
    setError(null);
    try {
      if (deleteConfirmation.type === 'module') {
        await contentApi.deleteModule(deleteConfirmation.id);
        setSuccessMessage(`Module "${deleteConfirmation.name}" deleted.`);
      } else if (deleteConfirmation.type === 'lesson') {
        await contentApi.deleteLesson(deleteConfirmation.id);
        setSuccessMessage(`Topic "${deleteConfirmation.name}" deleted.`);
      } else if (deleteConfirmation.type === 'material') {
        await contentApi.deleteMaterial(deleteConfirmation.id);
        setSuccessMessage(`PDF Document "${deleteConfirmation.name}" removed.`);
      } else if (deleteConfirmation.type === 'resource') {
        await contentApi.deleteResource(deleteConfirmation.id);
        setSuccessMessage(`Resource Link "${deleteConfirmation.name}" removed.`);
      } else if (deleteConfirmation.type === 'zoom') {
        await zoomService.deleteMeeting(deleteConfirmation.id);
        setSuccessMessage(`Zoom classroom "${deleteConfirmation.name}" deleted permanently.`);
      }
      setDeleteConfirmation(null);
      setTimeout(() => setSuccessMessage(null), 3000);
      fetchAllData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to complete delete operation');
    }
  };

  // Filter Zoom meetings for display
  const filteredZoomMeetings = zoomMeetings.filter((m) => {
    if (zoomStatusFilter === 'ALL') return true;
    return m.status === zoomStatusFilter;
  });

  const breadcrumbs =
    role === 'ADMIN'
      ? [
          { label: 'Admin Dashboard', href: '/admin/dashboard' },
          { label: 'Courses', href: '/admin/courses' },
          { label: course?.code || 'Course', href: `/admin/courses/${courseId}` },
          { label: 'Course Content & Zoom' },
        ]
      : role === 'CENTER_MANAGER'
      ? [
          { label: 'Courses', href: '/center-manager/courses' },
          { label: course?.code || 'Course', href: `/center-manager/courses/${courseId}` },
          { label: 'Course Content & Zoom' },
        ]
      : [
          { label: 'My Courses', href: '/teacher/courses' },
          { label: course?.code || 'Course' },
        ];

  const backLink =
    role === 'ADMIN'
      ? `/admin/courses/${courseId}`
      : role === 'CENTER_MANAGER'
      ? `/center-manager/courses/${courseId}`
      : '/teacher/courses';
  const backLabel =
    role === 'ADMIN' || role === 'CENTER_MANAGER' ? 'Course Overview' : 'All Courses';

  if (loading && !course) {
    if (embedded) {
      return (
        <div className="py-20 text-center">
          <LoadingIndicator message="Loading course curriculum and Zoom sessions..." />
        </div>
      );
    }
    return (
      <ProtectedRoute allowedRoles={['TEACHER', 'ADMIN', 'CENTER_MANAGER']}>
        <DashboardLayout
          currentRole={role}
          title="Course Content & Live Classes"
          subtitle="Loading curriculum, documents, and scheduled Zoom sessions..."
          breadcrumbs={breadcrumbs}
        >
          <div className="py-24">
            <LoadingIndicator message="Loading course curriculum and Zoom sessions..." />
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  const mainContent = (
    <>
      <div className="space-y-6">
        {/* Action Header in Embedded Mode */}
        {embedded && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-lg bg-blue-50 flex items-center justify-center text-[#2563eb] border border-blue-100">
                <Layers className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Course Curriculum & Zoom Classes</h3>
                <p className="text-[11px] text-slate-500">
                  Manage curriculum modules, lesson content, study materials, and Live Zoom sessions
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                onClick={() => {
                  setEditingModule(null);
                  setModuleForm({ title: '', description: '', status: 'DRAFT' });
                  setIsModuleModalOpen(true);
                }}
                className="h-8 gap-1.5 text-xs bg-[#2563eb] hover:bg-[#1d4ed8] text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Module
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  setZoomTopic('');
                  setZoomAgenda('');
                  setZoomStartDate(new Date().toISOString().split('T')[0]);
                  setZoomStartTime('10:00');
                  setIsZoomModalOpen(true);
                }}
                className="h-8 gap-1.5 text-xs bg-indigo-700 hover:bg-indigo-800 text-white shadow-xs"
              >
                <Video className="h-3.5 w-3.5" />
                Create Zoom Class
              </Button>
            </div>
          </div>
        )}
          {successMessage && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs font-semibold text-emerald-800 flex items-center gap-2 shadow-xs">
              <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {error && <ErrorMessage message={error} />}

          {/* Course Summary Banner */}
          {course && (
            <Card className="border-slate-200 shadow-md bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#60a5fa] text-white overflow-hidden">
              <CardContent className="p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold bg-white/20 px-2 py-0.5 rounded text-white">
                      {course.code}
                    </span>
                    <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                      course.deliveryMode === 'ONLINE'
                        ? 'bg-purple-500/30 text-purple-200 border border-purple-400/30'
                        : 'bg-emerald-500/30 text-emerald-200 border border-emerald-400/30'
                    }`}>
                      {course.deliveryMode === 'ONLINE' ? <Video className="h-3 w-3" /> : <Building className="h-3 w-3" />}
                      {course.deliveryMode === 'ONLINE' ? 'Online Virtual Course' : 'Physical Classroom Course'}
                    </span>
                    <span className="text-[10px] font-semibold bg-white/10 px-2 py-0.5 rounded text-slate-200">
                      Status: {course.status}
                    </span>
                  </div>
                  <h2 className="text-xl font-bold tracking-tight">{course.title}</h2>
                  <p className="text-xs text-blue-100/80 line-clamp-2 max-w-2xl leading-relaxed">
                    {course.description}
                  </p>
                </div>

                <div className="flex items-center gap-4 bg-white/10 p-3 rounded-xl border border-white/10 shrink-0">
                  <div className="text-center px-2">
                    <span className="text-[10px] font-medium uppercase tracking-wider text-blue-200 block">Modules</span>
                    <span className="text-xl font-bold">{modules.length}</span>
                  </div>
                  <div className="h-8 w-px bg-white/20" />
                  <div className="text-center px-2">
                    <span className="text-[10px] font-medium uppercase tracking-wider text-blue-200 block">Zoom Classes</span>
                    <span className="text-xl font-bold text-indigo-200">{zoomMeetings.length}</span>
                  </div>
                  <div className="h-8 w-px bg-white/20" />
                  <div className="text-center px-2">
                    <span className="text-[10px] font-medium uppercase tracking-wider text-blue-200 block">Enrolled Students</span>
                    <span className="text-xl font-bold text-emerald-300">
                      {enrolledStudents.filter((e) => e.status === 'active').length}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Navigation Tab Bar */}
          <div className="flex items-center border-b border-slate-200 gap-2">
            <button
              onClick={() => setActiveTab('content')}
              className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all ${
                activeTab === 'content'
                  ? 'border-[#2563eb] text-[#2563eb] bg-blue-50/50 rounded-t-lg'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookOpen className="h-4 w-4" />
              <span>Course Content & Modules ({modules.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('zoom')}
              className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all ${
                activeTab === 'zoom'
                  ? 'border-indigo-700 text-indigo-700 bg-indigo-50/50 rounded-t-lg'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Video className="h-4 w-4" />
              <span>Live Zoom Classes ({zoomMeetings.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('students')}
              className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all ${
                activeTab === 'students'
                  ? 'border-emerald-600 text-emerald-800 bg-emerald-50/50 rounded-t-lg'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="h-4 w-4" />
              <span>Enrolled Students ({enrolledStudents.filter((e) => e.status === 'active').length})</span>
            </button>
          </div>

          {/* TAB 1: COURSE CONTENT & MODULES */}
          {activeTab === 'content' && (
            <div className="space-y-4">
              {modules.length === 0 ? (
                <Card className="border-slate-200 shadow-sm">
                  <CardContent className="py-16 text-center">
                    <Layers className="mx-auto h-12 w-12 text-slate-300" />
                    <h3 className="mt-3 text-sm font-bold text-slate-900">No Course Modules Yet</h3>
                    <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
                      Organize your curriculum by creating modules (e.g. &quot;Week 1: Spoken Foundations&quot;).
                      Then upload PDFs or add external links directly into each module.
                    </p>
                    <Button
                      size="sm"
                      onClick={() => setIsModuleModalOpen(true)}
                      className="mt-4 h-8 gap-1.5 text-xs bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white shadow-md shadow-blue-500/20"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Create First Module
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {modules.map((mod, modIdx) => {
                    const lessons = lessonsByModule[mod.id] || [];
                    const materials = materialsByModule[mod.id] || [];
                    const resources = resourcesByModule[mod.id] || [];
                    const isExpanded = !!expandedModules[mod.id];
                    const totalItems = lessons.length + materials.length + resources.length;

                    return (
                      <Card key={mod.id} className="border-slate-200 shadow-sm overflow-hidden">
                        {/* Module Header Bar */}
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 bg-slate-50/90 p-4 gap-3">
                          <div className="flex items-center gap-3">
                            <button
                              onClick={() => toggleModuleExpand(mod.id)}
                              className="p-1 rounded text-slate-500 hover:bg-slate-200 transition-colors"
                              title={isExpanded ? 'Collapse Module' : 'Expand Module'}
                            >
                              {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                            </button>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs font-bold text-slate-500">
                                  Module {mod.order || modIdx + 1}:
                                </span>
                                <h3 className="text-sm font-bold text-slate-900">{mod.title}</h3>
                                <Badge
                                  variant={mod.status === 'PUBLISHED' ? 'success' : 'warning'}
                                  className="text-[10px] py-0 px-1.5"
                                >
                                  {mod.status}
                                </Badge>
                                <span className="text-[11px] text-slate-500 bg-slate-200/70 px-2 py-0.5 rounded-full font-medium">
                                  {materials.length} PDFs • {resources.length} Links
                                </span>
                              </div>
                              {mod.description && (
                                <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{mod.description}</p>
                              )}
                            </div>
                          </div>

                          {/* Module Quick Actions: Upload PDF directly / Add Link directly */}
                          <div className="flex flex-wrap items-center gap-1.5 ml-7 sm:ml-0">
                            {/* DIRECT PDF UPLOAD BUTTON */}
                            <Button
                              size="sm"
                              onClick={() => {
                                setDirectPdfModule(mod);
                                setDirectPdfTitle('');
                                setDirectPdfFile(null);
                                setIsDirectPdfModalOpen(true);
                              }}
                              className="h-7 gap-1 px-2.5 text-[11px] bg-rose-700 hover:bg-rose-800 text-white shadow-2xs"
                              title="Upload PDF document directly into this module"
                            >
                              <Upload className="h-3 w-3" />
                              <span>Upload PDF</span>
                            </Button>

                            {/* DIRECT LINK BUTTON */}
                            <Button
                              size="sm"
                              onClick={() => {
                                setDirectLinkModule(mod);
                                setDirectLinkForm({
                                  title: '',
                                  description: '',
                                  url: '',
                                  resourceType: 'EXTERNAL_WEBSITE',
                                });
                                setIsDirectLinkModalOpen(true);
                              }}
                              className="h-7 gap-1 px-2.5 text-[11px] bg-blue-700 hover:bg-blue-800 text-white shadow-2xs"
                              title="Add web link or resource directly into this module"
                            >
                              <LinkIcon className="h-3 w-3" />
                              <span>Add Link</span>
                            </Button>

                            {/* Reorder controls */}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleReorderModule(mod, 'up')}
                              disabled={mod.order <= 1}
                              className="h-7 w-7 p-0"
                              title="Move Module Up"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleReorderModule(mod, 'down')}
                              className="h-7 w-7 p-0"
                              title="Move Module Down"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </Button>

                            {/* Publish toggle */}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleToggleModulePublish(mod)}
                              className="h-7 px-2 text-[11px]"
                            >
                              {mod.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                            </Button>

                            {/* Edit Module */}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setEditingModule(mod);
                                setModuleForm({
                                  title: mod.title,
                                  description: mod.description || '',
                                  status: mod.status,
                                });
                                setIsModuleModalOpen(true);
                              }}
                              className="h-7 px-2 text-[11px]"
                            >
                              <Edit className="h-3 w-3 mr-0.5" />
                              Edit
                            </Button>

                            {/* Delete Module */}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                setDeleteConfirmation({
                                  type: 'module',
                                  id: mod.id,
                                  name: mod.title,
                                })
                              }
                              className="h-7 px-2 text-[11px] text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>

                        {/* Module Content Body */}
                        {isExpanded && (
                          <CardContent className="p-4 space-y-4 bg-white">
                            {totalItems === 0 ? (
                              <div className="py-8 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/50 p-4 space-y-3">
                                <FileText className="mx-auto h-8 w-8 text-slate-300" />
                                <div>
                                  <p className="text-xs font-semibold text-slate-800">
                                    No content uploaded to this module yet.
                                  </p>
                                  <p className="text-[11px] text-slate-500 mt-0.5">
                                    Upload PDF course notes or attach web learning links directly for your students.
                                  </p>
                                </div>
                                <div className="flex items-center justify-center gap-2 pt-1">
                                  <Button
                                    size="sm"
                                    onClick={() => {
                                      setDirectPdfModule(mod);
                                      setDirectPdfTitle('');
                                      setDirectPdfFile(null);
                                      setIsDirectPdfModalOpen(true);
                                    }}
                                    className="h-8 gap-1.5 text-xs bg-rose-700 hover:bg-rose-800 text-white"
                                  >
                                    <Upload className="h-3.5 w-3.5" />
                                    Upload PDF Document
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      setDirectLinkModule(mod);
                                      setDirectLinkForm({
                                        title: '',
                                        description: '',
                                        url: '',
                                        resourceType: 'EXTERNAL_WEBSITE',
                                      });
                                      setIsDirectLinkModalOpen(true);
                                    }}
                                    className="h-8 gap-1.5 text-xs border-slate-300 text-slate-700 hover:bg-slate-100"
                                  >
                                    <LinkIcon className="h-3.5 w-3.5 text-blue-700" />
                                    Add Web Link
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <div className="space-y-4">
                                {/* 1. DIRECT PDF DOCUMENTS SECTION */}
                                {materials.length > 0 && (
                                  <div className="space-y-2">
                                    <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
                                      <span className="h-2 w-2 rounded-full bg-rose-500" />
                                      PDF Documents & Lecture Notes ({materials.length})
                                    </h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                      {materials.map((mat) => (
                                        <div
                                          key={mat.id}
                                          className="flex items-center justify-between p-3 rounded-xl border border-rose-100 bg-rose-50/40 hover:bg-rose-50/80 transition-colors"
                                        >
                                          <div className="flex items-center gap-2.5 min-w-0 pr-2">
                                            <div className="h-9 w-9 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center shrink-0 border border-rose-200">
                                              <FileText className="h-5 w-5" />
                                            </div>
                                            <div className="min-w-0">
                                              <p className="text-xs font-bold text-slate-900 truncate">
                                                {mat.title}
                                              </p>
                                              <p className="text-[10px] text-slate-500 truncate mt-0.5">
                                                {mat.originalFilename} • {formatFileSize(mat.fileSize)}
                                              </p>
                                            </div>
                                          </div>

                                          <div className="flex items-center gap-1 shrink-0">
                                            <a
                                              href={contentApi.getMaterialViewUrl(mat.id)}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="inline-flex items-center gap-1 h-7 px-2 text-[10px] font-semibold text-rose-800 bg-white border border-rose-200 rounded-md hover:bg-rose-100"
                                              title="View PDF Document"
                                            >
                                              <Eye className="h-3 w-3" />
                                              View
                                            </a>
                                            <a
                                              href={contentApi.getMaterialDownloadUrl(mat.id)}
                                              download
                                              className="inline-flex items-center gap-1 h-7 px-2 text-[10px] font-semibold text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-100"
                                              title="Download PDF File"
                                            >
                                              <Download className="h-3 w-3" />
                                              Save
                                            </a>
                                            <button
                                              onClick={() =>
                                                setDeleteConfirmation({
                                                  type: 'material',
                                                  id: mat.id,
                                                  name: mat.title,
                                                })
                                              }
                                              className="h-7 w-7 rounded-md flex items-center justify-center text-rose-600 hover:bg-rose-100"
                                              title="Delete PDF"
                                            >
                                              <Trash2 className="h-3 w-3" />
                                            </button>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {/* 2. DIRECT LINKS & EXTERNAL RESOURCES */}
                                {resources.length > 0 && (
                                  <div className="space-y-2">
                                    <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
                                      <span className="h-2 w-2 rounded-full bg-blue-500" />
                                      Web Links & Study Resources ({resources.length})
                                    </h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                      {resources.map((res) => (
                                        <div
                                          key={res.id}
                                          className="flex items-center justify-between p-3 rounded-xl border border-blue-100 bg-blue-50/40 hover:bg-blue-50/80 transition-colors"
                                        >
                                          <div className="flex items-center gap-2.5 min-w-0 pr-2">
                                            <div className="h-9 w-9 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0 border border-blue-200">
                                              <LinkIcon className="h-5 w-5" />
                                            </div>
                                            <div className="min-w-0">
                                              <div className="flex items-center gap-1.5">
                                                <p className="text-xs font-bold text-slate-900 truncate">
                                                  {res.title}
                                                </p>
                                                <span className="text-[9px] font-bold text-blue-800 bg-blue-100 px-1.5 py-0.2 rounded uppercase">
                                                  {res.resourceType}
                                                </span>
                                              </div>
                                              {sanitizeUrl(res.url) ? (
                                                <a
                                                  href={sanitizeUrl(res.url)!}
                                                  target="_blank"
                                                  rel="noopener noreferrer"
                                                  className="text-[10px] text-blue-700 hover:underline truncate block mt-0.5"
                                                >
                                                  {res.url}
                                                </a>
                                              ) : (
                                                <span className="text-[10px] text-slate-400 truncate block mt-0.5">
                                                  Invalid URL
                                                </span>
                                              )}
                                            </div>
                                          </div>

                                          <div className="flex items-center gap-1 shrink-0">
                                            {sanitizeUrl(res.url) && (
                                              <a
                                                href={sanitizeUrl(res.url)!}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-1 h-7 px-2 text-[10px] font-semibold text-blue-800 bg-white border border-blue-200 rounded-md hover:bg-blue-100"
                                              >
                                                <ExternalLink className="h-3 w-3" />
                                                Open
                                              </a>
                                            )}
                                            <button
                                              onClick={() =>
                                                setDeleteConfirmation({
                                                  type: 'resource',
                                                  id: res.id,
                                                  name: res.title,
                                                })
                                              }
                                              className="h-7 w-7 rounded-md flex items-center justify-center text-rose-600 hover:bg-rose-100"
                                              title="Delete Link"
                                            >
                                              <Trash2 className="h-3 w-3" />
                                            </button>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </CardContent>
                        )}
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: LIVE ZOOM CLASSES (ONLINE & PHYSICAL) */}
          {activeTab === 'zoom' && (
            <div className="space-y-4">
              {/* Informative Banner for Continuous Classroom */}
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3 text-indigo-950">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-xs font-bold uppercase tracking-wider text-indigo-800">
                      Continuous Course Classrooms
                    </span>
                  </div>
                  <p className="text-xs text-indigo-900 leading-relaxed">
                    A Zoom classroom created within this course can be used continuously for all lecture sessions. You and your students can launch and join it anytime, or delete it if it is no longer needed.
                  </p>
                </div>
                <Button
                  onClick={() => {
                    setZoomTopic(course ? `${course.code} - Live Classroom` : 'Live Classroom');
                    setZoomAgenda('');
                    setZoomStartDate(new Date().toISOString().split('T')[0]);
                    setZoomStartTime('10:00');
                    setIsZoomModalOpen(true);
                  }}
                  className="h-8.5 gap-1.5 text-xs bg-indigo-700 hover:bg-indigo-800 text-white shrink-0 shadow-2xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Create Course Classroom</span>
                </Button>
              </div>

              {/* Waiting Room & Display Name Security Callout */}
              <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 flex items-start gap-3 text-xs text-blue-950">
                <ShieldCheck className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <span className="font-bold text-[#2563eb] block">Waiting Room & Student ID Security:</span>
                  <p className="text-blue-800 text-[11px] leading-relaxed">
                    Students will automatically enter Zoom with their standardized <strong>Student ID & Name</strong> (e.g., <code className="bg-white/80 px-1 py-0.5 rounded border border-blue-200 font-mono text-[10px]">STU2026001 - Kamal Perera</code>). In your Zoom Waiting Room, verify and admit only students whose names and IDs match your official class roster. Block or remove any unauthorized users without a valid Student ID.
                  </p>
                </div>
              </div>

              {/* Header Filter & Action Card */}
              <Card className="border-slate-200 shadow-sm">
                <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-700">Filter By Status:</span>
                    <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
                      <button
                        onClick={() => setZoomStatusFilter('ALL')}
                        className={`px-3 py-1 rounded-md font-semibold transition-all ${
                          zoomStatusFilter === 'ALL' ? 'bg-white shadow-2xs text-[#2563eb]' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        All ({zoomMeetings.length})
                      </button>
                      <button
                        onClick={() => setZoomStatusFilter('SCHEDULED')}
                        className={`px-3 py-1 rounded-md font-semibold transition-all ${
                          zoomStatusFilter === 'SCHEDULED' ? 'bg-white shadow-2xs text-emerald-700' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Continuous Classrooms
                      </button>
                      <button
                        onClick={() => setZoomStatusFilter('LIVE')}
                        className={`px-3 py-1 rounded-md font-semibold transition-all ${
                          zoomStatusFilter === 'LIVE' ? 'bg-white shadow-2xs text-rose-700' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Live Now
                      </button>
                    </div>
                  </div>

                  <Button
                    onClick={() => {
                      setZoomTopic(course ? `${course.code} - Live Classroom` : 'Live Classroom');
                      setZoomAgenda('');
                      setZoomStartDate(new Date().toISOString().split('T')[0]);
                      setZoomStartTime('10:00');
                      setIsZoomModalOpen(true);
                    }}
                    className="h-8 gap-1.5 text-xs bg-indigo-700 hover:bg-indigo-800 text-white shadow-2xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Create Course Classroom</span>
                  </Button>
                </CardContent>
              </Card>

              {/* Meetings List */}
              {filteredZoomMeetings.length === 0 ? (
                <Card className="border-slate-200 shadow-sm">
                  <CardContent className="py-16 text-center">
                    <Video className="mx-auto h-12 w-12 text-slate-300" />
                    <h3 className="mt-3 text-sm font-bold text-slate-900">No Course Classrooms Created Yet</h3>
                    <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
                      Create a continuous Zoom classroom for this course. You and your students can use it continuously for all lecture sessions, or delete it if it is no longer needed.
                    </p>
                    <Button
                      size="sm"
                      onClick={() => {
                        setZoomTopic(course ? `${course.code} - Live Classroom` : 'Live Classroom');
                        setZoomAgenda('');
                        setZoomStartDate(new Date().toISOString().split('T')[0]);
                        setZoomStartTime('10:00');
                        setIsZoomModalOpen(true);
                      }}
                      className="mt-4 h-8 gap-1.5 text-xs bg-indigo-700 hover:bg-indigo-800 text-white"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Create Course Classroom
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredZoomMeetings.map((meeting) => {
                    const meetingDate = new Date(meeting.startTime);
                    const formattedDate = meetingDate.toLocaleDateString('en-GB', {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    });
                    const formattedTime = meetingDate.toLocaleTimeString('en-GB', {
                      hour: '2-digit',
                      minute: '2-digit',
                    });

                    return (
                      <Card
                        key={meeting.id}
                        className="border-slate-200 shadow-sm hover:border-indigo-300 transition-all flex flex-col justify-between overflow-hidden"
                      >
                        <div>
                          {/* Card Top Header */}
                          <div className="p-4 border-b border-slate-100 bg-slate-50/70 flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <span className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
                                  <Video className="h-3 w-3 text-emerald-700" />
                                  Continuous Classroom (Active)
                                </span>

                                {meeting.status === 'LIVE' && (
                                  <Badge variant="destructive" className="text-[10px] animate-pulse">
                                    LIVE NOW
                                  </Badge>
                                )}
                              </div>

                              <h3 className="text-sm font-bold text-slate-900 leading-snug">
                                {meeting.topic}
                              </h3>
                            </div>

                            <button
                              onClick={() =>
                                setDeleteConfirmation({
                                  type: 'zoom',
                                  id: meeting.id,
                                  name: meeting.topic,
                                })
                              }
                              className="text-slate-400 hover:text-rose-600 p-1 rounded"
                              title="Delete Classroom (Permanent)"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          {/* Meeting Details */}
                          <div className="p-4 space-y-3 text-xs">
                            <div className="grid grid-cols-2 gap-2 text-slate-600">
                              <div className="flex items-center gap-1.5">
                                <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                <span className="font-medium text-slate-900">{formattedDate}</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                <span>{formattedTime} ({meeting.durationMinutes} mins)</span>
                              </div>
                            </div>

                            {/* Credentials */}
                            <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-200/80 space-y-1.5">
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="text-slate-500">Meeting ID:</span>
                                <div className="flex items-center gap-1.5 font-mono font-bold text-slate-800">
                                  <span>{meeting.zoomMeetingId}</span>
                                  <button
                                    onClick={() => handleCopy(meeting.zoomMeetingId, `id-${meeting.id}`)}
                                    className="text-slate-400 hover:text-[#2563eb]"
                                    title="Copy ID"
                                  >
                                    {copiedId === `id-${meeting.id}` ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                                  </button>
                                </div>
                              </div>

                              {meeting.passcode && (
                                <div className="flex items-center justify-between text-[11px]">
                                  <span className="text-slate-500">Passcode:</span>
                                  <div className="flex items-center gap-1.5 font-mono font-bold text-slate-800">
                                    <span>{meeting.passcode}</span>
                                    <button
                                      onClick={() => handleCopy(meeting.passcode!, `pass-${meeting.id}`)}
                                      className="text-slate-400 hover:text-[#2563eb]"
                                      title="Copy Passcode"
                                    >
                                      {copiedId === `pass-${meeting.id}` ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Agenda / Location Notes */}
                            {meeting.agenda && (
                              <p className="text-[11px] text-slate-600 bg-indigo-50/50 border border-indigo-100 p-2 rounded-md leading-relaxed">
                                {meeting.agenda}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Meeting Bottom Actions */}
                        <div className="p-4 pt-0 flex items-center gap-2">
                          {meeting.startUrl ? (
                            <a
                              href={meeting.startUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-1"
                            >
                              <Button
                                size="sm"
                                className="w-full text-xs font-bold bg-indigo-700 hover:bg-indigo-800 text-white gap-1.5 shadow-2xs"
                              >
                                <Play className="h-3.5 w-3.5 fill-white" />
                                Start Class (Host)
                              </Button>
                            </a>
                          ) : (
                            <a
                              href={meeting.joinUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-1"
                            >
                              <Button
                                size="sm"
                                className="w-full text-xs font-bold bg-indigo-700 hover:bg-indigo-800 text-white gap-1.5 shadow-2xs"
                              >
                                <Video className="h-3.5 w-3.5" />
                                Join Zoom Class
                              </Button>
                            </a>
                          )}

                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleCopy(meeting.joinUrl, `join-${meeting.id}`)}
                            className="text-xs border-slate-300 gap-1"
                            title="Copy Student Join Link"
                          >
                            {copiedId === `join-${meeting.id}` ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                                <span className="text-emerald-700">Copied</span>
                              </>
                            ) : (
                              <>
                                <Share2 className="h-3.5 w-3.5 text-slate-600" />
                                <span>Copy Link</span>
                              </>
                            )}
                          </Button>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: ENROLLED STUDENTS ROSTER */}
          {activeTab === 'students' && (
            <div className="space-y-4">
              <Card className="border-slate-200 shadow-sm">
                <CardHeader className="border-b border-slate-100 bg-slate-50/50 pb-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-900">
                        <GraduationCap className="h-5 w-5" />
                      </div>
                      <div>
                        <CardTitle className="text-base font-semibold text-slate-900">
                          Class Roster &bull; Enrolled Students
                        </CardTitle>
                        <CardDescription>
                          {enrolledStudents.filter((e) => e.status === 'active').length} student(s) currently enrolled in this course batch
                        </CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                        <Input
                          type="text"
                          placeholder="Search roster by student name, code, or email..."
                          value={studentRosterSearch}
                          onChange={(e) => setStudentRosterSearch(e.target.value)}
                          className="h-8 pl-8 text-xs w-64 sm:w-72"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsSmsModalOpen(true)}
                        className="h-8 px-3.5 rounded-full bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-blue-500/20 hover:scale-[1.01] active:scale-95 transition-all shrink-0 cursor-pointer"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        <span>Broadcast SMS</span>
                      </button>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="p-0">
                  {enrolledStudents.length === 0 ? (
                    <div className="py-16 text-center">
                      <Users className="mx-auto h-12 w-12 text-slate-300" />
                      <h3 className="mt-3 text-sm font-semibold text-slate-900">No Students Enrolled Yet</h3>
                      <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                        There are currently no students registered into this course batch. Center Management and Academic Administration manage class enrollments.
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                            <th className="py-3 px-4 w-12">Avatar</th>
                            <th className="py-3 px-4">Student ID</th>
                            <th className="py-3 px-4">Student Name</th>
                            <th className="py-3 px-4">Contact Info</th>
                            <th className="py-3 px-4">Learning Mode</th>
                            <th className="py-3 px-4">Enrolled Date</th>
                            <th className="py-3 px-4 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {enrolledStudents
                            .filter((e) => {
                              if (!studentRosterSearch.trim()) return true;
                              const q = studentRosterSearch.toLowerCase();
                              const fullName = `${e.student.firstName} ${e.student.lastName}`.toLowerCase();
                              const code = (e.student.userCode || '').toLowerCase();
                              const email = (e.student.email || '').toLowerCase();
                              return fullName.includes(q) || code.includes(q) || email.includes(q);
                            })
                            .map((enrollment, idx) => (
                              <tr key={enrollment.enrollmentId || `tch-enr-${idx}`} className="hover:bg-slate-50/75">
                                <td className="py-3 px-4">
                                  <div className="h-8 w-8 rounded-full overflow-hidden bg-blue-100 flex items-center justify-center text-[#2563eb] font-bold text-xs border border-blue-200">
                                    {enrollment.student.profileImage ? (
                                      <img
                                        src={enrollment.student.profileImage}
                                        alt={enrollment.student.firstName}
                                        className="h-full w-full object-cover"
                                      />
                                    ) : (
                                      `${enrollment.student.firstName?.[0] || 'S'}${enrollment.student.lastName?.[0] || ''}`
                                    )}
                                  </div>
                                </td>
                                <td className="py-3 px-4 font-mono font-bold text-[#2563eb]">
                                  {enrollment.student.userCode}
                                </td>
                                <td className="py-3 px-4 font-semibold text-slate-900">
                                  {enrollment.student.firstName} {enrollment.student.lastName}
                                </td>
                                <td className="py-3 px-4 text-slate-600">
                                  <div className="space-y-0.5 text-[11px]">
                                    <div className="flex items-center gap-1">
                                      <Mail className="h-3 w-3 text-slate-400" />
                                      <span>{enrollment.student.email}</span>
                                    </div>
                                    {enrollment.student.phoneNumber && (
                                      <div className="flex items-center gap-1">
                                        <Phone className="h-3 w-3 text-slate-400" />
                                        <span>{enrollment.student.phoneNumber}</span>
                                      </div>
                                    )}
                                  </div>
                                </td>
                                <td className="py-3 px-4">
                                  <span
                                    className={`inline-flex rounded-md px-2 py-0.5 text-[10px] font-semibold border ${
                                      enrollment.learningMode === 'physical'
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : enrollment.learningMode === 'online'
                                        ? 'bg-purple-50 text-purple-700 border-purple-200'
                                        : 'bg-blue-50 text-blue-700 border-blue-200'
                                    }`}
                                  >
                                    {enrollment.learningMode === 'physical'
                                      ? 'Physical'
                                      : enrollment.learningMode === 'online'
                                      ? 'Online'
                                      : 'Hybrid'}
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-slate-500">
                                  {new Date(enrollment.enrolledAt).toLocaleDateString('en-GB')}
                                </td>
                                <td className="py-3 px-4 text-right">
                                  <Badge
                                    variant={enrollment.status === 'active' ? 'success' : 'secondary'}
                                    className="text-[10px]"
                                  >
                                    {enrollment.status.toUpperCase()}
                                  </Badge>
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        {/* ========================================================= */}
        {/* MODAL 1: DIRECT PDF UPLOAD TO MODULE                      */}
        {/* ========================================================= */}
        {isDirectPdfModalOpen && directPdfModule && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <span className="text-[10px] font-bold text-rose-600 uppercase tracking-wider block">
                    Direct PDF Upload
                  </span>
                  <h3 className="text-base font-bold text-slate-900">
                    Upload to {directPdfModule.title}
                  </h3>
                </div>
                <button
                  onClick={() => setIsDirectPdfModalOpen(false)}
                  className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleDirectPdfUpload} className="space-y-4 text-xs">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 block">
                    Document Title <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <Input
                    type="text"
                    placeholder="e.g. Unit 1 Grammar Notes & Worksheets"
                    value={directPdfTitle}
                    onChange={(e) => setDirectPdfTitle(e.target.value)}
                    className="text-xs h-9"
                  />
                  <p className="text-[10px] text-slate-400">If omitted, the original file name will be used.</p>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 block">
                    Select PDF Document <span className="text-red-500">*</span>
                  </label>
                  <div className="rounded-xl border-2 border-dashed border-rose-200 bg-rose-50/40 p-4 text-center">
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      id="direct-pdf-input"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
                            setError('Only PDF documents (.pdf) are allowed.');
                            return;
                          }
                          setDirectPdfFile(file);
                          if (!directPdfTitle) {
                            setDirectPdfTitle(file.name.replace(/\.[^/.]+$/, ''));
                          }
                        }
                      }}
                      className="hidden"
                    />
                    <label htmlFor="direct-pdf-input" className="cursor-pointer block space-y-2">
                      <div className="h-10 w-10 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center mx-auto border border-rose-200">
                        <FileText className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-800">
                          {directPdfFile ? directPdfFile.name : 'Click to select PDF file'}
                        </p>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          {directPdfFile ? formatFileSize(directPdfFile.size) : 'PDF format only • Max 20 MB'}
                        </p>
                      </div>
                      <span className="inline-block text-[11px] font-semibold text-rose-700 bg-white border border-rose-200 px-3 py-1 rounded-md shadow-2xs">
                        {directPdfFile ? 'Change File' : 'Browse Computer'}
                      </span>
                    </label>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsDirectPdfModalOpen(false)}
                    className="h-8 text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={!directPdfFile || directPdfLoading}
                    className="h-8 text-xs bg-rose-700 hover:bg-rose-800 text-white gap-1.5"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>{directPdfLoading ? 'Uploading PDF...' : 'Upload Directly'}</span>
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* MODAL 2: DIRECT LINK TO MODULE                            */}
        {/* ========================================================= */}
        {isDirectLinkModalOpen && directLinkModule && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider block">
                    Direct Resource Link
                  </span>
                  <h3 className="text-base font-bold text-slate-900">
                    Add Link to {directLinkModule.title}
                  </h3>
                </div>
                <button
                  onClick={() => setIsDirectLinkModalOpen(false)}
                  className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleDirectLinkSubmit} className="space-y-4 text-xs">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 block">
                    Resource Title <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="text"
                    placeholder="e.g. Cambridge IELTS Speaking Practice Video"
                    value={directLinkForm.title}
                    onChange={(e) => setDirectLinkForm({ ...directLinkForm, title: e.target.value })}
                    required
                    className="text-xs h-9"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 block">
                    Resource Type <span className="text-red-500">*</span>
                  </label>
                  <Select
                    value={directLinkForm.resourceType}
                    onChange={(e) =>
                      setDirectLinkForm({
                        ...directLinkForm,
                        resourceType: e.target.value as ResourceType,
                      })
                    }
                    className="text-xs h-9"
                  >
                    <option value="EXTERNAL_WEBSITE">External Website / Article</option>
                    <option value="YOUTUBE">YouTube Video</option>
                    <option value="GOOGLE_DRIVE">Google Drive Document</option>
                    <option value="DOCUMENTATION">Academic Documentation</option>
                    <option value="OTHER">Other Web Resource</option>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 block">
                    URL Address <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="url"
                    placeholder="https://..."
                    value={directLinkForm.url}
                    onChange={(e) => setDirectLinkForm({ ...directLinkForm, url: e.target.value })}
                    required
                    className="text-xs h-9 font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 block">
                    Notes / Description <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Instructions or student guidance for this resource..."
                    value={directLinkForm.description}
                    onChange={(e) =>
                      setDirectLinkForm({ ...directLinkForm, description: e.target.value })
                    }
                    className="w-full rounded-md border border-slate-300 p-2 text-xs focus:border-[#2563eb] focus:outline-none focus:ring-1 focus:ring-[#2563eb]"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsDirectLinkModalOpen(false)}
                    className="h-8 text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={directLinkLoading}
                    className="h-8 text-xs bg-blue-700 hover:bg-blue-800 text-white gap-1.5"
                  >
                    <LinkIcon className="h-3.5 w-3.5" />
                    <span>{directLinkLoading ? 'Saving...' : 'Add Link Directly'}</span>
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* MODAL 3: CREATE ZOOM CLASS                                */}
        {/* ========================================================= */}
        {isZoomModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
            <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider block">
                    Continuous Course Classroom
                  </span>
                  <h3 className="text-base font-bold text-slate-900">
                    Create Zoom Classroom for {course?.code}
                  </h3>
                </div>
                <button
                  onClick={() => setIsZoomModalOpen(false)}
                  className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Informational callout explaining continuous usage */}
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-xs text-indigo-900 space-y-1">
                <div className="flex items-center gap-1.5 font-bold">
                  <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                  <span>Reusable Continuous Classroom</span>
                </div>
                <p className="text-[11px] leading-relaxed text-indigo-800">
                  This Zoom room is created inside this course and can be used continuously for all class sessions. You and your students can launch and join it anytime, or delete it when it is no longer needed.
                </p>
              </div>

              <form onSubmit={handleCreateZoomMeeting} className="space-y-4 text-xs">
                {/* Topic / Title */}
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-800 block">
                    Classroom Name / Topic <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="text"
                    placeholder="e.g. IELTS Foundation - Live Classroom"
                    value={zoomTopic}
                    onChange={(e) => setZoomTopic(e.target.value)}
                    required
                    className="text-xs h-9"
                  />
                </div>

                {/* Date & Start Time */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-800 block">
                      Date <span className="text-red-500">*</span>
                    </label>
                    <Input
                      type="date"
                      value={zoomStartDate}
                      onChange={(e) => setZoomStartDate(e.target.value)}
                      required
                      className="text-xs h-9"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-800 block">
                      Start Time (Asia/Colombo) <span className="text-red-500">*</span>
                    </label>
                    <Input
                      type="time"
                      value={zoomStartTime}
                      onChange={(e) => setZoomStartTime(e.target.value)}
                      required
                      className="text-xs h-9"
                    />
                  </div>
                </div>

                {/* Duration & Passcode */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-800 block">
                      Duration (Minutes) <span className="text-red-500">*</span>
                    </label>
                    <Select
                      value={zoomDurationMinutes}
                      onChange={(e) => setZoomDurationMinutes(e.target.value)}
                      className="text-xs h-9"
                    >
                      <option value="45">45 minutes</option>
                      <option value="60">60 minutes (1 hour)</option>
                      <option value="90">90 minutes (1.5 hours)</option>
                      <option value="120">120 minutes (2 hours)</option>
                      <option value="180">180 minutes (3 hours)</option>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-800 block">
                      Meeting Passcode
                    </label>
                    <Input
                      type="text"
                      value={zoomPasscode}
                      onChange={(e) => setZoomPasscode(e.target.value)}
                      maxLength={10}
                      className="text-xs h-9 font-mono"
                    />
                  </div>
                </div>

                {/* Agenda / Instructions */}
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-800 block">
                    Agenda & Student Instructions <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Please bring textbook Chapter 4 and complete worksheet #2 before class."
                    value={zoomAgenda}
                    onChange={(e) => setZoomAgenda(e.target.value)}
                    className="w-full rounded-md border border-slate-300 p-2 text-xs focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsZoomModalOpen(false)}
                    className="h-8 text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={zoomSubmitting}
                    className="h-8 text-xs bg-indigo-700 hover:bg-indigo-800 text-white gap-1.5"
                  >
                    <Video className="h-3.5 w-3.5" />
                    <span>{zoomSubmitting ? 'Creating Classroom...' : 'Create Course Classroom'}</span>
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* MODAL 4: CREATE / EDIT MODULE                             */}
        {/* ========================================================= */}
        {isModuleModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-slate-900">
                  {editingModule ? 'Edit Module' : 'Create New Module'}
                </h3>
                <button
                  onClick={() => setIsModuleModalOpen(false)}
                  className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSaveModule} className="space-y-4 text-xs">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 block">
                    Module Title <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="text"
                    placeholder="e.g. Week 1: Introduction & Diagnostic Assessment"
                    value={moduleForm.title}
                    onChange={(e) => setModuleForm({ ...moduleForm, title: e.target.value })}
                    required
                    className="text-xs h-9"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 block">
                    Description <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Summary of learning competencies covered in this module..."
                    value={moduleForm.description || ''}
                    onChange={(e) => setModuleForm({ ...moduleForm, description: e.target.value })}
                    className="w-full rounded-md border border-slate-300 p-2 text-xs focus:border-[#2563eb] focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 block">Publication Status</label>
                  <Select
                    value={moduleForm.status || 'DRAFT'}
                    onChange={(e) =>
                      setModuleForm({ ...moduleForm, status: e.target.value as any })
                    }
                    className="text-xs h-9"
                  >
                    <option value="DRAFT">Draft (Under Preparation)</option>
                    <option value="PUBLISHED">Published (Visible to Students)</option>
                  </Select>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsModuleModalOpen(false)}
                    className="h-8 text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="h-8 text-xs bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white shadow-md shadow-blue-500/20"
                  >
                    {editingModule ? 'Save Changes' : 'Create Module'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* MODAL 5: DELETE CONFIRMATION DIALOG                       */}
        {/* ========================================================= */}
        {deleteConfirmation && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
            <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
              <div className="flex items-center gap-3 text-rose-600">
                <div className="h-10 w-10 rounded-full bg-rose-100 flex items-center justify-center shrink-0">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Confirm Deletion</h3>
                  <p className="text-[11px] text-slate-500">This action cannot be undone.</p>
                </div>
              </div>

              <p className="text-xs text-slate-600">
                {deleteConfirmation.type === 'zoom' ? (
                  <>
                    Are you sure you want to permanently delete the Zoom classroom &quot;
                    <span className="font-bold text-slate-800">{deleteConfirmation.name}</span>&quot;?
                    It will be removed permanently from this course and Zoom.
                  </>
                ) : (
                  <>
                    Are you sure you want to delete {deleteConfirmation.type} &quot;
                    <span className="font-bold text-slate-800">{deleteConfirmation.name}</span>&quot;?
                  </>
                )}
              </p>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDeleteConfirmation(null)}
                  className="h-8 text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={handleExecuteDelete}
                  className="h-8 text-xs"
                >
                  Confirm Delete
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Bulk SMS Broadcast to Enrolled Students Modal */}
        <CourseSmsBroadcastModal
          isOpen={isSmsModalOpen}
          onClose={() => setIsSmsModalOpen(false)}
          courseId={courseId}
          courseTitle={course?.title || 'Course'}
          courseCode={course?.code}
          enrolledCount={enrolledStudents.filter((e) => e.status === 'active').length}
          onSuccess={(sent) => {
            setSuccessMessage(`Bulk SMS successfully delivered to ${sent} enrolled students.`);
            setTimeout(() => setSuccessMessage(null), 5000);
          }}
        />
      </>
    );

  if (embedded) {
    return mainContent;
  }

  return (
    <ProtectedRoute allowedRoles={['TEACHER', 'ADMIN', 'CENTER_MANAGER']}>
      <DashboardLayout
        currentRole={role}
        title={course ? `${course.code} • ${course.title}` : 'Course Management'}
        subtitle="Manage curriculum modules, upload PDFs, attach external links, and create live Zoom classes."
        breadcrumbs={breadcrumbs}
        action={
          <div className="flex items-center gap-2">
            <Link href={backLink}>
              <Button variant="outline" size="sm" className="h-9 gap-1.5 text-xs text-slate-700">
                <ArrowLeft className="h-3.5 w-3.5" />
                {backLabel}
              </Button>
            </Link>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsSmsModalOpen(true)}
              className="h-9 gap-1.5 text-xs border-blue-200 text-[#2563eb] hover:bg-blue-50 shadow-2xs font-bold cursor-pointer"
            >
              <MessageSquare className="h-4 w-4" />
              <span>Broadcast SMS</span>
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setEditingModule(null);
                setModuleForm({ title: '', description: '', status: 'DRAFT' });
                setIsModuleModalOpen(true);
              }}
              className="h-9 gap-1.5 text-xs bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white shadow-md shadow-blue-500/20"
            >
              <Plus className="h-4 w-4" />
              Add Module
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setZoomTopic('');
                setZoomAgenda('');
                setZoomStartDate(new Date().toISOString().split('T')[0]);
                setZoomStartTime('10:00');
                setIsZoomModalOpen(true);
              }}
              className="h-9 gap-1.5 text-xs bg-indigo-700 hover:bg-indigo-800 text-white shadow-xs"
            >
              <Video className="h-4 w-4" />
              Create Zoom Class
            </Button>
          </div>
        }
      >
        {mainContent}
      </DashboardLayout>
    </ProtectedRoute>
  );
}
