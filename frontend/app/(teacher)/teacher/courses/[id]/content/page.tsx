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
import { contentApi, CreateModulePayload, CreateLessonPayload, CreateResourcePayload } from '@/services/content';
import { Course, CourseModule, Lesson, LessonType, ResourceType } from '@/types';
import {
  ArrowLeft,
  Plus,
  BookOpen,
  FileText,
  FileCode,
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
} from 'lucide-react';
import { ErrorMessage } from '@/components/common/error-message';
import { LoadingIndicator } from '@/components/common/loading-indicator';

export default function TeacherCourseContentPage() {
  const params = useParams();
  const courseId = params.id as string;

  const [course, setCourse] = useState<Course | null>(null);
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [lessonsByModule, setLessonsByModule] = useState<Record<string, Lesson[]>>({});
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Modals state
  const [isModuleModalOpen, setIsModuleModalOpen] = useState(false);
  const [editingModule, setEditingModule] = useState<CourseModule | null>(null);
  const [moduleForm, setModuleForm] = useState<CreateModulePayload>({
    title: '',
    description: '',
    status: 'DRAFT',
  });

  const [isLessonModalOpen, setIsLessonModalOpen] = useState(false);
  const [selectedModuleIdForLesson, setSelectedModuleIdForLesson] = useState<string | null>(null);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [lessonForm, setLessonForm] = useState<CreateLessonPayload>({
    title: '',
    description: '',
    lessonType: 'TEXT',
    content: '',
    estimatedDuration: '45 mins',
    status: 'DRAFT',
  });

  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [targetLessonForUpload, setTargetLessonForUpload] = useState<Lesson | null>(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadLoading, setUploadLoading] = useState(false);

  const [isResourceModalOpen, setIsResourceModalOpen] = useState(false);
  const [targetLessonForResource, setTargetLessonForResource] = useState<Lesson | null>(null);
  const [resourceForm, setResourceForm] = useState<CreateResourcePayload>({
    title: '',
    description: '',
    url: '',
    resourceType: 'EXTERNAL_WEBSITE',
  });

  const [deleteConfirmation, setDeleteConfirmation] = useState<{
    type: 'module' | 'lesson' | 'material' | 'resource';
    id: string;
    name: string;
  } | null>(null);

  const fetchCourseAndModules = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [courseRes, modulesRes] = await Promise.all([
        coursesApi.getCourseById(courseId),
        contentApi.getModulesByCourse(courseId),
      ]);

      setCourse(courseRes.data);
      setModules(modulesRes.data || []);

      // Auto-expand all modules initially
      const expandMap: Record<string, boolean> = {};
      const lessonFetchers: Promise<void>[] = [];
      const newLessonsMap: Record<string, Lesson[]> = {};

      for (const m of modulesRes.data || []) {
        expandMap[m.id] = true;
        lessonFetchers.push(
          contentApi
            .getLessonsByModule(m.id)
            .then((res) => {
              newLessonsMap[m.id] = res.data || [];
            })
            .catch(() => {
              newLessonsMap[m.id] = [];
            })
        );
      }

      await Promise.all(lessonFetchers);
      setExpandedModules(expandMap);
      setLessonsByModule(newLessonsMap);
    } catch (err: any) {
      setError(err.message || 'Failed to load course modules');
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    fetchCourseAndModules();
  }, [fetchCourseAndModules]);

  const toggleModuleExpand = (modId: string) => {
    setExpandedModules((prev) => ({
      ...prev,
      [modId]: !prev[modId],
    }));
  };

  // Module actions
  const handleSaveModule = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (editingModule) {
        await contentApi.updateModule(editingModule.id, moduleForm);
        setSuccessMessage(`Module "${moduleForm.title}" updated`);
      } else {
        await contentApi.createModule(courseId, moduleForm);
        setSuccessMessage(`Module "${moduleForm.title}" created successfully`);
      }
      setIsModuleModalOpen(false);
      setEditingModule(null);
      setTimeout(() => setSuccessMessage(null), 3000);
      fetchCourseAndModules();
    } catch (err: any) {
      setError(err.message || 'Failed to save module');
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
      fetchCourseAndModules();
    } catch (err: any) {
      setError(err.message || 'Failed to change module publication');
    }
  };

  const handleReorderModule = async (mod: CourseModule, direction: 'up' | 'down') => {
    const newOrder = direction === 'up' ? Math.max(1, mod.order - 1) : mod.order + 1;
    try {
      await contentApi.reorderModule(mod.id, newOrder);
      fetchCourseAndModules();
    } catch (err: any) {
      setError(err.message || 'Failed to reorder module');
    }
  };

  // Lesson actions
  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedModuleIdForLesson) return;
    setError(null);
    try {
      if (editingLesson) {
        await contentApi.updateLesson(editingLesson.id, lessonForm);
        setSuccessMessage(`Lesson "${lessonForm.title}" updated`);
      } else {
        await contentApi.createLesson(selectedModuleIdForLesson, lessonForm);
        setSuccessMessage(`Lesson "${lessonForm.title}" created successfully`);
      }
      setIsLessonModalOpen(false);
      setEditingLesson(null);
      setTimeout(() => setSuccessMessage(null), 3000);
      fetchCourseAndModules();
    } catch (err: any) {
      setError(err.message || 'Failed to save lesson');
    }
  };

  const handleToggleLessonPublish = async (lesson: Lesson) => {
    try {
      if (lesson.status === 'PUBLISHED') {
        await contentApi.unpublishLesson(lesson.id);
        setSuccessMessage(`Lesson "${lesson.title}" unpublished`);
      } else {
        await contentApi.publishLesson(lesson.id);
        setSuccessMessage(`Lesson "${lesson.title}" published`);
      }
      setTimeout(() => setSuccessMessage(null), 3000);
      fetchCourseAndModules();
    } catch (err: any) {
      setError(err.message || 'Failed to change lesson status');
    }
  };

  // PDF Upload action
  const handleUploadPdf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetLessonForUpload || !uploadFile) {
      setError('Please select a PDF file to upload');
      return;
    }
    setUploadLoading(true);
    setError(null);
    try {
      await contentApi.uploadMaterial(targetLessonForUpload.id, uploadFile, uploadTitle);
      setSuccessMessage(`PDF "${uploadFile.name}" uploaded successfully!`);
      setIsUploadModalOpen(false);
      setUploadFile(null);
      setUploadTitle('');
      setTimeout(() => setSuccessMessage(null), 3000);
      fetchCourseAndModules();
    } catch (err: any) {
      setError(err.message || 'Failed to upload PDF file');
    } finally {
      setUploadLoading(false);
    }
  };

  // External Resource action
  const handleSaveResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetLessonForResource) return;
    setError(null);
    try {
      await contentApi.createResource(targetLessonForResource.id, resourceForm);
      setSuccessMessage('External learning resource added successfully');
      setIsResourceModalOpen(false);
      setResourceForm({ title: '', description: '', url: '', resourceType: 'EXTERNAL_WEBSITE' });
      setTimeout(() => setSuccessMessage(null), 3000);
      fetchCourseAndModules();
    } catch (err: any) {
      setError(err.message || 'Failed to add external resource');
    }
  };

  // Delete execution
  const executeDelete = async () => {
    if (!deleteConfirmation) return;
    const { type, id } = deleteConfirmation;
    try {
      if (type === 'module') await contentApi.deleteModule(id);
      if (type === 'lesson') await contentApi.deleteLesson(id);
      if (type === 'material') await contentApi.deleteMaterial(id);
      if (type === 'resource') await contentApi.deleteResource(id);

      setSuccessMessage(`${type.toUpperCase()} removed successfully`);
      setDeleteConfirmation(null);
      setTimeout(() => setSuccessMessage(null), 3000);
      fetchCourseAndModules();
    } catch (err: any) {
      setError(err.message || `Failed to delete ${type}`);
    }
  };

  if (loading) {
    return (
      <ProtectedRoute allowedRoles={['TEACHER', 'ADMIN']}>
        <DashboardLayout
          currentRole="TEACHER"
          title="Course Content Management"
          breadcrumbs={[
            { label: 'My Courses', href: '/teacher/courses' },
            { label: 'Content Management' },
          ]}
        >
          <div className="py-24">
            <LoadingIndicator label="Loading course modules, syllabus, and materials..." />
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute allowedRoles={['TEACHER', 'ADMIN']}>
      <DashboardLayout
        currentRole="TEACHER"
        title={course ? `${course.code} - Curriculum & Content` : 'Course Content'}
        subtitle="Manage learning modules, lessons, downloadable PDFs, and external learning resources."
        breadcrumbs={[
          { label: 'My Courses', href: '/teacher/courses' },
          { label: course?.code || 'Course', href: `/teacher/courses` },
          { label: 'Content & Materials' },
        ]}
        action={
          <div className="flex items-center gap-2">
            <Link href="/teacher/courses">
              <Button variant="outline" size="sm" className="h-9 gap-1.5 text-xs text-slate-700">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Courses
              </Button>
            </Link>
            <Button
              size="sm"
              onClick={() => {
                setEditingModule(null);
                setModuleForm({ title: '', description: '', status: 'DRAFT' });
                setIsModuleModalOpen(true);
              }}
              className="h-9 gap-1.5 text-xs bg-blue-900 hover:bg-blue-800 text-white"
            >
              <Plus className="h-4 w-4" />
              Add New Module
            </Button>
          </div>
        }
      >
        <div className="space-y-6">
          {successMessage && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-4 text-xs font-medium text-emerald-800 flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-emerald-600" />
              <span>{successMessage}</span>
            </div>
          )}

          {error && <ErrorMessage message={error} />}

          {/* Course Summary Banner */}
          {course && (
            <Card className="border-slate-200 shadow-sm bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white">
              <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="font-mono text-xs font-bold bg-white/20 px-2 py-0.5 rounded text-white">
                      {course.code}
                    </span>
                    <span className="text-xs font-medium bg-blue-800/60 px-2 py-0.5 rounded text-blue-100 uppercase">
                      {course.deliveryMode === 'ONLINE' ? 'Online Virtual' : 'Physical Classroom'}
                    </span>
                    <span className="text-xs font-medium bg-white/10 px-2 py-0.5 rounded text-white">
                      {course.status}
                    </span>
                  </div>
                  <h2 className="text-xl font-bold">{course.title}</h2>
                  <p className="text-xs text-blue-200 mt-1 line-clamp-1">{course.description}</p>
                </div>
                <div className="text-right">
                  <span className="text-xs text-blue-200 block">Total Modules</span>
                  <span className="text-2xl font-bold">{modules.length}</span>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Modules List */}
          {modules.length === 0 ? (
            <Card className="border-slate-200 shadow-sm">
              <CardContent className="py-16 text-center">
                <Layers className="mx-auto h-12 w-12 text-slate-300" />
                <h3 className="mt-3 text-sm font-semibold text-slate-900">No Course Modules Yet</h3>
                <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                  Organize your course by creating modules (e.g. &quot;Week 1: Spoken Foundations&quot;). Then add lessons and PDF materials.
                </p>
                <Button
                  size="sm"
                  onClick={() => setIsModuleModalOpen(true)}
                  className="mt-4 h-8 gap-1.5 text-xs bg-blue-900 hover:bg-blue-800 text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create First Module
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {modules.map((mod, modIdx) => {
                const lessons = lessonsByModule[mod.id] || lessonsByModule[(mod as any)._id] || [];
                const isExpanded = !!expandedModules[mod.id] || !!expandedModules[(mod as any)._id];

                return (
                  <Card key={mod.id || (mod as any)._id || `tc-mod-${modIdx}`} className="border-slate-200 shadow-sm overflow-hidden">
                    {/* Module Header Bar */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 bg-slate-50/80 p-4 gap-3">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => toggleModuleExpand(mod.id)}
                          className="p-1 rounded text-slate-500 hover:bg-slate-200"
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
                              variant={
                                mod.status === 'PUBLISHED'
                                  ? 'success'
                                  : mod.status === 'DRAFT'
                                  ? 'warning'
                                  : 'secondary'
                              }
                              className="text-[10px] py-0 px-1.5"
                            >
                              {mod.status}
                            </Badge>
                          </div>
                          {mod.description && (
                            <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                              {mod.description}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Module Controls */}
                      <div className="flex items-center gap-1.5 ml-7 sm:ml-0">
                        {/* Order controls */}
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
                          <Edit className="h-3 w-3 mr-1" />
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

                        {/* Add Lesson */}
                        <Button
                          size="sm"
                          onClick={() => {
                            setSelectedModuleIdForLesson(mod.id);
                            setEditingLesson(null);
                            setLessonForm({
                              title: '',
                              description: '',
                              lessonType: 'TEXT',
                              content: '',
                              estimatedDuration: '45 mins',
                              status: 'DRAFT',
                            });
                            setIsLessonModalOpen(true);
                          }}
                          className="h-7 gap-1 px-2.5 text-[11px] bg-blue-900 hover:bg-blue-800 text-white ml-2"
                        >
                          <Plus className="h-3 w-3" />
                          Add Lesson
                        </Button>
                      </div>
                    </div>

                    {/* Lessons inside Module */}
                    {isExpanded && (
                      <CardContent className="p-4 space-y-3 bg-white">
                        {lessons.length === 0 ? (
                          <div className="py-6 text-center border border-dashed border-slate-200 rounded-lg">
                            <FileText className="mx-auto h-8 w-8 text-slate-300" />
                            <p className="mt-1 text-xs text-slate-500">
                              No lessons created in this module yet.
                            </p>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedModuleIdForLesson(mod.id);
                                setIsLessonModalOpen(true);
                              }}
                              className="mt-2 h-7 text-xs text-blue-900"
                            >
                              <Plus className="h-3 w-3 mr-1" />
                              Add Lesson
                            </Button>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {lessons.map((lesson, lessonIdx) => (
                              <div
                                key={lesson.id || (lesson as any)._id || `tc-les-${lessonIdx}`}
                                className="rounded-lg border border-slate-200 p-3 bg-slate-50/40 hover:bg-slate-50/90 transition-colors space-y-3"
                              >
                                {/* Lesson Header */}
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono text-[11px] font-bold text-slate-500">
                                      #{lesson.order || lessonIdx + 1}
                                    </span>
                                    <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                                      {lesson.lessonType}
                                    </span>
                                    <h4 className="text-xs font-bold text-slate-900">
                                      {lesson.title}
                                    </h4>
                                    <Badge
                                      variant={
                                        lesson.status === 'PUBLISHED'
                                          ? 'success'
                                          : lesson.status === 'DRAFT'
                                          ? 'warning'
                                          : 'secondary'
                                      }
                                      className="text-[9px] py-0 px-1"
                                    >
                                      {lesson.status}
                                    </Badge>
                                    {lesson.estimatedDuration && (
                                      <span className="flex items-center gap-1 text-[11px] text-slate-500">
                                        <Clock className="h-3 w-3" />
                                        {lesson.estimatedDuration}
                                      </span>
                                    )}
                                  </div>

                                  {/* Lesson Actions */}
                                  <div className="flex items-center gap-1.5">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => handleToggleLessonPublish(lesson)}
                                      className="h-6 px-1.5 text-[10px]"
                                    >
                                      {lesson.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                                    </Button>

                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => {
                                        setSelectedModuleIdForLesson(mod.id);
                                        setEditingLesson(lesson);
                                        setLessonForm({
                                          title: lesson.title,
                                          description: lesson.description || '',
                                          lessonType: lesson.lessonType,
                                          content: lesson.content || '',
                                          estimatedDuration: lesson.estimatedDuration || '',
                                          status: lesson.status,
                                        });
                                        setIsLessonModalOpen(true);
                                      }}
                                      className="h-6 px-1.5 text-[10px]"
                                    >
                                      <Edit className="h-3 w-3 mr-0.5" />
                                      Edit
                                    </Button>

                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => {
                                        setTargetLessonForUpload(lesson);
                                        setUploadTitle('');
                                        setUploadFile(null);
                                        setIsUploadModalOpen(true);
                                      }}
                                      className="h-6 gap-1 px-1.5 text-[10px] text-blue-900 border-blue-200"
                                    >
                                      <Upload className="h-3 w-3" />
                                      Upload PDF
                                    </Button>

                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => {
                                        setTargetLessonForResource(lesson);
                                        setResourceForm({
                                          title: '',
                                          description: '',
                                          url: '',
                                          resourceType: 'EXTERNAL_WEBSITE',
                                        });
                                        setIsResourceModalOpen(true);
                                      }}
                                      className="h-6 gap-1 px-1.5 text-[10px] text-indigo-700 border-indigo-200"
                                    >
                                      <LinkIcon className="h-3 w-3" />
                                      Add URL
                                    </Button>

                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() =>
                                        setDeleteConfirmation({
                                          type: 'lesson',
                                          id: lesson.id,
                                          name: lesson.title,
                                        })
                                      }
                                      className="h-6 px-1.5 text-[10px] text-red-600 hover:bg-red-50"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </Button>
                                  </div>
                                </div>

                                {lesson.description && (
                                  <p className="text-[11px] text-slate-600 pl-6 leading-relaxed">
                                    {lesson.description}
                                  </p>
                                )}

                                {/* Attached Materials (PDFs) */}
                                {lesson.materials && lesson.materials.length > 0 && (
                                  <div className="pl-6 space-y-1.5">
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                      Attached PDF Materials ({lesson.materials.length})
                                    </p>
                                    <div className="space-y-1">
                                      {lesson.materials.map((mat, matIdx) => (
                                        <div
                                          key={mat.id || (mat as any)._id || mat.storageKey || `tc-mat-${matIdx}`}
                                          className="flex items-center justify-between rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                                        >
                                          <div className="flex items-center gap-2">
                                            <FileText className="h-4 w-4 text-red-600" />
                                            <div>
                                              <span className="font-medium text-slate-900">
                                                {mat.title}
                                              </span>
                                              <span className="text-[10px] text-slate-400 ml-2">
                                                ({(mat.fileSize / 1024).toFixed(1)} KB)
                                              </span>
                                            </div>
                                          </div>
                                          <div className="flex items-center gap-1.5">
                                            <a
                                              href={contentApi.getMaterialViewUrl(mat.id)}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="p-1 text-slate-500 hover:text-blue-900"
                                              title="Preview PDF"
                                            >
                                              <Eye className="h-3.5 w-3.5" />
                                            </a>
                                            <button
                                              onClick={() =>
                                                setDeleteConfirmation({
                                                  type: 'material',
                                                  id: mat.id,
                                                  name: mat.title,
                                                })
                                              }
                                              className="p-1 text-slate-400 hover:text-red-600"
                                              title="Delete Material"
                                            >
                                              <Trash2 className="h-3.5 w-3.5" />
                                            </button>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {/* Attached External Resources (URLs) */}
                                {lesson.resources && lesson.resources.length > 0 && (
                                  <div className="pl-6 space-y-1.5">
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                      External Resources ({lesson.resources.length})
                                    </p>
                                    <div className="space-y-1">
                                      {lesson.resources.map((res, resIdx) => (
                                        <div
                                          key={res.id || (res as any)._id || res.url || `tc-res-${resIdx}`}
                                          className="flex items-center justify-between rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                                        >
                                          <div className="flex items-center gap-2">
                                            <ExternalLink className="h-3.5 w-3.5 text-blue-700" />
                                            <div>
                                              <span className="font-medium text-slate-900">
                                                {res.title}
                                              </span>
                                              <span className="rounded bg-slate-100 px-1 py-0.2 text-[9px] text-slate-600 ml-2">
                                                {res.resourceType}
                                              </span>
                                            </div>
                                          </div>
                                          <div className="flex items-center gap-1.5">
                                            <a
                                              href={res.url}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="text-[11px] text-blue-900 hover:underline flex items-center gap-1"
                                            >
                                              Open Link
                                              <ExternalLink className="h-3 w-3" />
                                            </a>
                                            <button
                                              onClick={() =>
                                                setDeleteConfirmation({
                                                  type: 'resource',
                                                  id: res.id,
                                                  name: res.title,
                                                })
                                              }
                                              className="p-1 text-slate-400 hover:text-red-600"
                                              title="Delete Resource"
                                            >
                                              <Trash2 className="h-3.5 w-3.5" />
                                            </button>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </CardContent>
                    )}
                  </Card>
                );
              })}
            </div>
          )}

          {/* Modal: Create/Edit Module */}
          {isModuleModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
              <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-900">
                    {editingModule ? 'Edit Module' : 'Create Course Module'}
                  </h3>
                  <button onClick={() => setIsModuleModalOpen(false)} className="text-slate-400">
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <form onSubmit={handleSaveModule} className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Module Title *</label>
                    <Input
                      type="text"
                      placeholder="e.g. Week 1: Everyday Conversations"
                      value={moduleForm.title}
                      onChange={(e) => setModuleForm({ ...moduleForm, title: e.target.value })}
                      required
                      className="text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Description</label>
                    <textarea
                      rows={2}
                      placeholder="Brief overview of module outcomes..."
                      value={moduleForm.description || ''}
                      onChange={(e) => setModuleForm({ ...moduleForm, description: e.target.value })}
                      className="w-full rounded border border-slate-300 p-2 text-xs focus:border-blue-900 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Status</label>
                    <Select
                      value={moduleForm.status}
                      onChange={(e) => setModuleForm({ ...moduleForm, status: e.target.value as any })}
                      className="text-xs"
                    >
                      <option value="DRAFT">Draft (Hidden from students)</option>
                      <option value="PUBLISHED">Published (Visible to enrolled students)</option>
                      <option value="UNPUBLISHED">Unpublished</option>
                    </Select>
                  </div>

                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsModuleModalOpen(false)}
                      className="text-xs"
                    >
                      Cancel
                    </Button>
                    <Button type="submit" className="text-xs bg-blue-900 hover:bg-blue-800 text-white">
                      {editingModule ? 'Save Changes' : 'Create Module'}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Modal: Create/Edit Lesson */}
          {isLessonModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
              <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-900">
                    {editingLesson ? 'Edit Lesson' : 'Add New Lesson'}
                  </h3>
                  <button onClick={() => setIsLessonModalOpen(false)} className="text-slate-400">
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <form onSubmit={handleSaveLesson} className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Lesson Title *</label>
                    <Input
                      type="text"
                      placeholder="e.g. Lesson 1.1: Common Greetings and Idioms"
                      value={lessonForm.title}
                      onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                      required
                      className="text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Lesson Type</label>
                      <Select
                        value={lessonForm.lessonType}
                        onChange={(e) =>
                          setLessonForm({ ...lessonForm, lessonType: e.target.value as LessonType })
                        }
                        className="text-xs"
                      >
                        <option value="TEXT">Text Article / Notes</option>
                        <option value="PDF">PDF Material & Slides</option>
                        <option value="URL">External Resource / Drive</option>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Est. Duration</label>
                      <Input
                        type="text"
                        placeholder="e.g. 45 mins"
                        value={lessonForm.estimatedDuration || ''}
                        onChange={(e) =>
                          setLessonForm({ ...lessonForm, estimatedDuration: e.target.value })
                        }
                        className="text-xs"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Description / Summary</label>
                    <textarea
                      rows={2}
                      placeholder="Brief instructions or summary..."
                      value={lessonForm.description || ''}
                      onChange={(e) => setLessonForm({ ...lessonForm, description: e.target.value })}
                      className="w-full rounded border border-slate-300 p-2 text-xs focus:border-blue-900 focus:outline-none"
                    />
                  </div>

                  {lessonForm.lessonType === 'TEXT' && (
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Lesson Text Content</label>
                      <textarea
                        rows={4}
                        placeholder="Detailed instructional notes, exercises, and examples..."
                        value={lessonForm.content || ''}
                        onChange={(e) => setLessonForm({ ...lessonForm, content: e.target.value })}
                        className="w-full rounded border border-slate-300 p-2 text-xs font-mono focus:border-blue-900 focus:outline-none"
                      />
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Status</label>
                    <Select
                      value={lessonForm.status}
                      onChange={(e) => setLessonForm({ ...lessonForm, status: e.target.value as any })}
                      className="text-xs"
                    >
                      <option value="DRAFT">Draft (Hidden from students)</option>
                      <option value="PUBLISHED">Published (Visible to enrolled students)</option>
                      <option value="UNPUBLISHED">Unpublished</option>
                    </Select>
                  </div>

                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsLessonModalOpen(false)}
                      className="text-xs"
                    >
                      Cancel
                    </Button>
                    <Button type="submit" className="text-xs bg-blue-900 hover:bg-blue-800 text-white">
                      {editingLesson ? 'Save Changes' : 'Create Lesson'}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Modal: Upload PDF Material */}
          {isUploadModalOpen && targetLessonForUpload && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
              <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <Upload className="h-4 w-4 text-blue-900" />
                    <h3 className="text-sm font-bold text-slate-900">
                      Upload PDF to {targetLessonForUpload.title}
                    </h3>
                  </div>
                  <button onClick={() => setIsUploadModalOpen(false)} className="text-slate-400">
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <form onSubmit={handleUploadPdf} className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Document Title</label>
                    <Input
                      type="text"
                      placeholder="e.g. Vocabulary Study Sheet"
                      value={uploadTitle}
                      onChange={(e) => setUploadTitle(e.target.value)}
                      className="text-xs"
                    />
                    <p className="text-[11px] text-slate-400">
                      Leave empty to use the original file name.
                    </p>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Select PDF File *</label>
                    <input
                      type="file"
                      accept="application/pdf"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          setUploadFile(e.target.files[0]);
                        }
                      }}
                      required
                      className="w-full text-xs text-slate-600 file:mr-2 file:rounded file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-blue-900 hover:file:bg-blue-100"
                    />
                    <p className="text-[11px] text-slate-400">
                      Only valid PDF documents allowed. Maximum size: 25 MB.
                    </p>
                  </div>

                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsUploadModalOpen(false)}
                      className="text-xs"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={uploadLoading || !uploadFile}
                      className="text-xs bg-blue-900 hover:bg-blue-800 text-white"
                    >
                      {uploadLoading ? 'Uploading...' : 'Confirm Upload'}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Modal: Add External Resource */}
          {isResourceModalOpen && targetLessonForResource && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
              <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <LinkIcon className="h-4 w-4 text-indigo-700" />
                    <h3 className="text-sm font-bold text-slate-900">
                      Add External Resource to {targetLessonForResource.title}
                    </h3>
                  </div>
                  <button onClick={() => setIsResourceModalOpen(false)} className="text-slate-400">
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <form onSubmit={handleSaveResource} className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Resource Title *</label>
                    <Input
                      type="text"
                      placeholder="e.g. Google Drive Audio Recordings"
                      value={resourceForm.title}
                      onChange={(e) => setResourceForm({ ...resourceForm, title: e.target.value })}
                      required
                      className="text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Resource Type</label>
                    <Select
                      value={resourceForm.resourceType}
                      onChange={(e) =>
                        setResourceForm({
                          ...resourceForm,
                          resourceType: e.target.value as ResourceType,
                        })
                      }
                      className="text-xs"
                    >
                      <option value="GOOGLE_DRIVE">Google Drive</option>
                      <option value="YOUTUBE">YouTube Video</option>
                      <option value="DOCUMENTATION">Documentation / Guide</option>
                      <option value="EXTERNAL_WEBSITE">External Website</option>
                      <option value="OTHER">Other Link</option>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Secure URL *</label>
                    <Input
                      type="url"
                      placeholder="https://drive.google.com/..."
                      value={resourceForm.url}
                      onChange={(e) => setResourceForm({ ...resourceForm, url: e.target.value })}
                      required
                      className="text-xs font-mono"
                    />
                    <p className="text-[11px] text-slate-400">Must start with https://</p>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Description</label>
                    <textarea
                      rows={2}
                      placeholder="Access notes or instructions for students..."
                      value={resourceForm.description || ''}
                      onChange={(e) =>
                        setResourceForm({ ...resourceForm, description: e.target.value })
                      }
                      className="w-full rounded border border-slate-300 p-2 text-xs focus:border-blue-900 focus:outline-none"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsResourceModalOpen(false)}
                      className="text-xs"
                    >
                      Cancel
                    </Button>
                    <Button type="submit" className="text-xs bg-blue-900 hover:bg-blue-800 text-white">
                      Add Resource
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Modal: Delete Confirmation */}
          {deleteConfirmation && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
              <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-5 shadow-xl space-y-3">
                <div className="flex items-center gap-2 text-red-600">
                  <AlertTriangle className="h-5 w-5" />
                  <h3 className="text-sm font-bold text-slate-900">
                    Delete {deleteConfirmation.type.toUpperCase()}
                  </h3>
                </div>
                <p className="text-xs text-slate-600">
                  Are you sure you want to delete{' '}
                  <span className="font-semibold text-slate-900">
                    &quot;{deleteConfirmation.name}&quot;
                  </span>
                  ? This action is permanent and cannot be undone.
                </p>
                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDeleteConfirmation(null)}
                    className="text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={executeDelete}
                    className="text-xs bg-red-600 hover:bg-red-700 text-white"
                  >
                    Confirm Delete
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
