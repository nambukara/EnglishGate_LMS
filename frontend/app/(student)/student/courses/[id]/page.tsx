'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ProtectedRoute } from '@/components/common/protected-route';
import { coursesApi } from '@/services/courses';
import { contentApi } from '@/services/content';
import { Course, CourseModule, Lesson, Material } from '@/types';
import {
  ArrowLeft,
  BookOpen,
  FileText,
  Download,
  Eye,
  ExternalLink,
  Lock,
  Layers,
  Clock,
  CheckCircle,
  AlertCircle,
  X,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { ErrorMessage } from '@/components/common/error-message';
import { LoadingIndicator } from '@/components/common/loading-indicator';

export default function StudentCourseLearningPage() {
  const params = useParams();
  const courseId = params.id as string;

  const [course, setCourse] = useState<Course | null>(null);
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [lessonsByModule, setLessonsByModule] = useState<Record<string, Lesson[]>>({});
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});

  // PDF Preview modal state
  const [previewMaterial, setPreviewMaterial] = useState<Material | null>(null);

  const fetchClassroomData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [courseRes, modulesRes] = await Promise.all([
        coursesApi.getCourseById(courseId),
        contentApi.getModulesByCourse(courseId),
      ]);

      setCourse(courseRes.data);
      const fetchedModules = modulesRes.data || [];
      setModules(fetchedModules);

      // Fetch published lessons for each module
      const lessonsMap: Record<string, Lesson[]> = {};
      const expandMap: Record<string, boolean> = {};
      let firstLessonToSelect: Lesson | null = null;

      for (let i = 0; i < fetchedModules.length; i++) {
        const mod = fetchedModules[i];
        expandMap[mod.id] = true;
        try {
          const lessonsRes = await contentApi.getLessonsByModule(mod.id);
          const publishedLessons = lessonsRes.data || [];
          lessonsMap[mod.id] = publishedLessons;

          if (!firstLessonToSelect && publishedLessons.length > 0) {
            firstLessonToSelect = publishedLessons[0];
          }
        } catch {
          lessonsMap[mod.id] = [];
        }
      }

      setLessonsByModule(lessonsMap);
      setExpandedModules(expandMap);
      if (firstLessonToSelect) {
        setSelectedLesson(firstLessonToSelect);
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

  const toggleModule = (modId: string) => {
    setExpandedModules((prev) => ({
      ...prev,
      [modId]: !prev[modId],
    }));
  };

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
            <LoadingIndicator label="Loading course syllabus, lessons, and learning materials..." />
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute allowedRoles={['STUDENT']}>
      <DashboardLayout
        currentRole="STUDENT"
        title={course ? `${course.code} - ${course.title}` : 'Digital Classroom'}
        subtitle="Learn sequentially through course modules, access lecture notes, and download study PDFs."
        breadcrumbs={[
          { label: 'My Courses', href: '/student/courses' },
          { label: course?.code || 'Course' },
        ]}
        action={
          <Link href="/student/courses">
            <Button variant="outline" size="sm" className="h-9 gap-1.5 text-xs text-slate-700">
              <ArrowLeft className="h-3.5 w-3.5" />
              All My Courses
            </Button>
          </Link>
        }
      >
        <div className="space-y-6">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50/80 p-5 text-xs text-red-900 space-y-2">
              <div className="flex items-center gap-2 font-bold text-sm text-red-800">
                <AlertCircle className="h-4 w-4 text-red-600" />
                <span>Classroom Access Restricted</span>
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
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Left Column: Modules & Lessons Navigation */}
              <div className="lg:col-span-4 space-y-4">
                <Card className="border-slate-200 shadow-sm overflow-hidden">
                  <CardHeader className="bg-slate-50/80 border-b border-slate-100 p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Layers className="h-4 w-4 text-blue-900" />
                        <CardTitle className="text-sm font-bold text-slate-900">
                          Course Curriculum
                        </CardTitle>
                      </div>
                      <Badge variant="outline" className="text-[10px]">
                        {modules.length} Modules
                      </Badge>
                    </div>
                  </CardHeader>

                  <CardContent className="p-2 space-y-2 max-h-[600px] overflow-y-auto">
                    {modules.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-500">
                        No published modules yet for this course.
                      </div>
                    ) : (
                      modules.map((mod, modIdx) => {
                        const lessons = lessonsByModule[mod.id] || lessonsByModule[(mod as any)._id] || [];
                        const isExpanded = !!expandedModules[mod.id] || !!expandedModules[(mod as any)._id];

                        return (
                          <div
                            key={mod.id || (mod as any)._id || `mod-${modIdx}`}
                            className="rounded-lg border border-slate-200 overflow-hidden bg-white"
                          >
                            <button
                              onClick={() => toggleModule(mod.id)}
                              className="w-full flex items-center justify-between p-3 bg-slate-50/70 hover:bg-slate-100 text-left transition-colors"
                            >
                              <div>
                                <span className="font-mono text-[10px] font-bold text-slate-500 block uppercase">
                                  Module {mod.order || modIdx + 1}
                                </span>
                                <h4 className="text-xs font-bold text-slate-900 leading-snug">
                                  {mod.title}
                                </h4>
                              </div>
                              <div className="flex items-center gap-1.5 text-slate-400">
                                <span className="text-[10px] font-medium text-slate-500">
                                  {lessons.length}
                                </span>
                                {isExpanded ? (
                                  <ChevronUp className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                )}
                              </div>
                            </button>

                            {isExpanded && (
                              <div className="divide-y divide-slate-100 p-1 bg-white">
                                {lessons.length === 0 ? (
                                  <div className="p-3 text-[11px] text-slate-400 text-center">
                                    No published lessons
                                  </div>
                                ) : (
                                  lessons.map((lesson, lesIdx) => {
                                    const isSelected = selectedLesson?.id === lesson.id || (selectedLesson as any)?._id === (lesson as any)._id;

                                    return (
                                      <button
                                        key={lesson.id || (lesson as any)._id || `stu-les-${lesIdx}`}
                                        onClick={() => setSelectedLesson(lesson)}
                                        className={`w-full flex items-center justify-between p-2.5 rounded text-left transition-colors text-xs ${
                                          isSelected
                                            ? 'bg-blue-50 text-blue-900 font-semibold border-l-2 border-blue-900'
                                            : 'text-slate-700 hover:bg-slate-50'
                                        }`}
                                      >
                                        <div className="flex items-center gap-2">
                                          <FileText
                                            className={`h-3.5 w-3.5 shrink-0 ${
                                              isSelected ? 'text-blue-900' : 'text-slate-400'
                                            }`}
                                          />
                                          <span className="line-clamp-1">{lesson.title}</span>
                                        </div>
                                        <span className="text-[10px] text-slate-400 shrink-0 ml-1">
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

              {/* Right Column: Selected Lesson Content & Protected Materials */}
              <div className="lg:col-span-8 space-y-6">
                {selectedLesson ? (
                  <Card className="border-slate-200 shadow-sm overflow-hidden">
                    <CardHeader className="border-b border-slate-100 bg-slate-50/50 p-6">
                      <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-indigo-50 px-2 py-0.5 font-mono text-xs font-bold text-indigo-700">
                            {selectedLesson.lessonType}
                          </span>
                          <span className="text-xs text-slate-500 font-medium">
                            Lesson #{selectedLesson.order}
                          </span>
                        </div>
                        {selectedLesson.estimatedDuration && (
                          <span className="flex items-center gap-1.5 text-xs text-slate-600 bg-white border border-slate-200 px-2.5 py-1 rounded-full">
                            <Clock className="h-3.5 w-3.5 text-slate-500" />
                            {selectedLesson.estimatedDuration}
                          </span>
                        )}
                      </div>
                      <CardTitle className="text-xl font-bold text-slate-900">
                        {selectedLesson.title}
                      </CardTitle>
                      {selectedLesson.description && (
                        <CardDescription className="text-xs text-slate-600 mt-1 leading-relaxed">
                          {selectedLesson.description}
                        </CardDescription>
                      )}
                    </CardHeader>

                    <CardContent className="p-6 space-y-6">
                      {/* Lesson Text Instructions / Summary */}
                      {selectedLesson.content && (
                        <div className="rounded-lg bg-slate-50/70 p-4 border border-slate-100 space-y-2">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                            Instructional Content & Reading Notes
                          </h4>
                          <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line font-sans">
                            {selectedLesson.content}
                          </p>
                        </div>
                      )}

                      {/* PDF Materials Section */}
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-red-600" />
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                            Protected Learning Materials (PDF)
                          </h4>
                        </div>

                        {!selectedLesson.materials || selectedLesson.materials.length === 0 ? (
                          <p className="text-xs text-slate-400 italic">
                            No downloadable PDF documents attached to this lesson.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {selectedLesson.materials.map((mat, matIdx) => (
                              <div
                                key={mat.id || (mat as any)._id || mat.storageKey || `stu-mat-${matIdx}`}
                                className="flex flex-col sm:flex-row sm:items-center sm:justify-between rounded-lg border border-slate-200 p-3 bg-white hover:border-blue-200 transition-colors gap-3"
                              >
                                <div className="flex items-center gap-3">
                                  <div className="rounded bg-red-50 p-2 text-red-600">
                                    <FileText className="h-5 w-5" />
                                  </div>
                                  <div>
                                    <p className="text-xs font-bold text-slate-900">{mat.title}</p>
                                    <p className="text-[11px] text-slate-500">
                                      {mat.originalFilename} • {(mat.fileSize / 1024).toFixed(1)} KB
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setPreviewMaterial(mat)}
                                    className="h-8 gap-1.5 text-xs text-blue-900 hover:bg-blue-50 border-blue-200"
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                    View in Browser
                                  </Button>
                                  <a
                                    href={contentApi.getMaterialDownloadUrl(mat.id)}
                                    download={mat.originalFilename}
                                    className="inline-flex"
                                  >
                                    <Button
                                      size="sm"
                                      className="h-8 gap-1.5 text-xs bg-blue-900 hover:bg-blue-800 text-white"
                                    >
                                      <Download className="h-3.5 w-3.5" />
                                      Download PDF
                                    </Button>
                                  </a>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* External Resources Section */}
                      <div className="space-y-3 pt-3 border-t border-slate-100">
                        <div className="flex items-center gap-2">
                          <ExternalLink className="h-4 w-4 text-blue-900" />
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                            Approved External Learning Resources
                          </h4>
                        </div>

                        {!selectedLesson.resources || selectedLesson.resources.length === 0 ? (
                          <p className="text-xs text-slate-400 italic">
                            No external resource links provided for this lesson.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {selectedLesson.resources.map((res, resIdx) => (
                              <div
                                key={res.id || (res as any)._id || res.url || `stu-res-${resIdx}`}
                                className="flex items-center justify-between rounded-lg border border-slate-200 p-3 bg-white hover:border-blue-200 transition-colors"
                              >
                                <div>
                                  <div className="flex items-center gap-2">
                                    <p className="text-xs font-bold text-slate-900">{res.title}</p>
                                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold text-slate-600">
                                      {res.resourceType}
                                    </span>
                                  </div>
                                  {res.description && (
                                    <p className="text-[11px] text-slate-500 mt-0.5">
                                      {res.description}
                                    </p>
                                  )}
                                </div>

                                <a
                                  href={res.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 hover:bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-900 transition-colors"
                                >
                                  Open Resource
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </a>
                              </div>
                            ))}
                          </div>
                        )}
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
                      <p className="mt-1 text-xs text-slate-500">
                        Choose a lesson from the left curriculum sidebar to view study notes and access protected PDF materials.
                      </p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          )}

          {/* Modal: Protected PDF Preview */}
          {previewMaterial && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
              <div className="w-full max-w-4xl h-[85vh] rounded-xl border border-slate-200 bg-white shadow-2xl flex flex-col overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 bg-slate-50">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-red-600" />
                    <h3 className="text-sm font-bold text-slate-900">
                      {previewMaterial.title}
                    </h3>
                    <span className="text-xs text-slate-400">
                      ({previewMaterial.originalFilename})
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={contentApi.getMaterialDownloadUrl(previewMaterial.id)}
                      download={previewMaterial.originalFilename}
                    >
                      <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs">
                        <Download className="h-3.5 w-3.5" />
                        Download
                      </Button>
                    </a>
                    <button
                      onClick={() => setPreviewMaterial(null)}
                      className="p-1 rounded text-slate-400 hover:text-slate-600 hover:bg-slate-200"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                </div>

                <div className="flex-1 bg-slate-100 p-1">
                  <iframe
                    src={contentApi.getMaterialViewUrl(previewMaterial.id)}
                    className="w-full h-full rounded border-0"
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

