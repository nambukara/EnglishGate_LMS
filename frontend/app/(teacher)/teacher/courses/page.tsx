'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ProtectedRoute } from '@/components/common/protected-route';
import { coursesApi } from '@/services/courses';
import { Course } from '@/types';
import { formatLKR } from '@/lib/currency';
import { BookOpen, Calendar, Clock, Video, Building, ShieldCheck, CheckCircle, ClipboardCheck } from 'lucide-react';
import { ErrorMessage } from '@/components/common/error-message';
import { LoadingIndicator } from '@/components/common/loading-indicator';

export default function TeacherCoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);

  useEffect(() => {
    async function loadAssignedCourses() {
      setLoading(true);
      setError(null);
      try {
        const res = await coursesApi.getMyAssignedCourses();
        setCourses(res.data || []);
      } catch (err: any) {
        setError(err.message || 'Failed to fetch assigned courses');
      } finally {
        setLoading(false);
      }
    }

    loadAssignedCourses();
  }, []);

  return (
    <ProtectedRoute allowedRoles={['TEACHER']}>
      <DashboardLayout
        currentRole="TEACHER"
        title="My Assigned Courses"
        subtitle="View academic courses assigned to you by EnglishGate administration."
        breadcrumbs={[
          { label: 'Teacher Dashboard', href: '/teacher/dashboard' },
          { label: 'My Courses' },
        ]}
        action={
          <div className="flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-900 border border-blue-100">
            <ShieldCheck className="h-4 w-4 text-blue-700" />
            <span>Faculty Instructor View</span>
          </div>
        }
      >
        <div className="space-y-6">

          {error && <ErrorMessage message={error} />}

          {loading ? (
            <div className="py-20">
              <LoadingIndicator message="Loading your assigned courses..." />
            </div>
          ) : courses.length === 0 ? (
            <Card className="border-slate-200 shadow-sm">
              <CardContent className="py-16 text-center">
                <BookOpen className="mx-auto h-12 w-12 text-slate-300" />
                <h3 className="mt-3 text-sm font-semibold text-slate-900">
                  No Courses Assigned Yet
                </h3>
                <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
                  You are not currently assigned to any active courses. When the administrator assigns
                  you to a syllabus batch, it will appear here.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {courses.map((course, idx) => (
                <Card
                  key={course.id || (course as any)._id || `t-crs-${idx}`}
                  className="flex flex-col justify-between border-slate-200 shadow-sm hover:border-blue-200 hover:shadow-md transition-all overflow-hidden"
                >
                  {course.thumbnailUrl && (
                    <div className="relative w-full aspect-video bg-slate-900 border-b border-slate-100">
                      <Image
                        src={course.thumbnailUrl}
                        alt={course.title}
                        fill
                        className="object-cover"
                        sizes="(max-width: 768px) 100vw, 400px"
                      />
                    </div>
                  )}
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-mono text-xs font-bold text-blue-900 bg-blue-50 px-2 py-0.5 rounded">
                        {course.code}
                      </span>
                      <Badge variant="success" className="text-[10px]">
                        {course.status}
                      </Badge>
                    </div>
                    <CardTitle className="text-base font-bold text-slate-900 leading-snug">
                      {course.title}
                    </CardTitle>
                    <CardDescription className="line-clamp-2 text-xs mt-1">
                      {course.description}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-3 pt-0 pb-4">
                    <div className="flex flex-wrap gap-1.5">
                      <span className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium ${
                        course.deliveryMode === 'ONLINE' ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'
                      }`}>
                        {course.deliveryMode === 'ONLINE' ? <Video className="h-3 w-3" /> : <Building className="h-3 w-3" />}
                        {course.deliveryMode === 'ONLINE' ? 'Online Virtual' : 'Physical Classroom'}
                      </span>
                      {course.classDate && (
                        <span className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-900 border border-blue-100">
                          <Calendar className="h-3 w-3 text-blue-800" />
                          <span>{course.classDate}</span>
                        </span>
                      )}
                      {course.classTime && (
                        <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 border border-slate-200">
                          <Clock className="h-3 w-3 text-slate-600" />
                          <span>{course.classTime}</span>
                        </span>
                      )}
                    </div>

                    <div className="space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-slate-500">
                          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                          Tuition Fee
                        </span>
                        <span className="font-semibold text-emerald-600">
                          {formatLKR(course.feeLKR || 0)} / mo
                        </span>
                      </div>
                      {(course as any).assignedAt && (
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5 text-slate-500">
                            <Calendar className="h-3.5 w-3.5" />
                            Assigned On
                          </span>
                          <span className="font-medium text-slate-900">
                            {new Date((course as any).assignedAt).toLocaleDateString('en-GB')}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col gap-2 mt-3">
                      <div className="grid grid-cols-2 gap-2">
                        <Link href={`/teacher/courses/${course.id}/content`}>
                          <Button
                            size="sm"
                            className="w-full text-xs bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white shadow-md shadow-blue-500/20 font-semibold"
                          >
                            <BookOpen className="h-3.5 w-3.5 mr-1" />
                            Curriculum
                          </Button>
                        </Link>
                        <Link href={`/teacher/attendance?courseId=${course.id}`}>
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full text-xs border-emerald-300 text-emerald-800 hover:bg-emerald-50 font-semibold"
                          >
                            <ClipboardCheck className="h-3.5 w-3.5 mr-1 text-emerald-600" />
                            Attendance
                          </Button>
                        </Link>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedCourse(course)}
                        className="w-full text-xs border-slate-200 text-slate-700"
                      >
                        Course Information
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Modal: View Course Details */}
          {selectedCourse && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
              <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <span className="font-mono text-xs font-bold text-blue-900">
                      {selectedCourse.code}
                    </span>
                    <h3 className="text-base font-bold text-slate-900 mt-0.5">
                      {selectedCourse.title}
                    </h3>
                  </div>
                  <Badge variant="success" className="text-xs">
                    {selectedCourse.status}
                  </Badge>
                </div>

                <div className="space-y-3 text-xs text-slate-700">
                  <div>
                    <h4 className="font-semibold text-slate-900 uppercase tracking-wider text-[11px] mb-1">
                      Description
                    </h4>
                    <p className="leading-relaxed whitespace-pre-line text-slate-600">
                      {selectedCourse.description}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-3 border border-slate-100">
                    <div>
                      <span className="text-slate-500 block text-[11px]">Course Code</span>
                      <span className="font-semibold text-slate-900 font-mono">{selectedCourse.code}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">Status</span>
                      <span className="font-semibold text-slate-900">{selectedCourse.status}</span>
                    </div>
                    <div className="mt-2">
                      <span className="text-slate-500 block text-[11px]">Tuition Fee</span>
                      <span className="font-semibold text-emerald-600">{formatLKR(selectedCourse.feeLKR || 0)}</span>
                    </div>
                    <div className="mt-2">
                      <span className="text-slate-500 block text-[11px]">Delivery Mode</span>
                      <span className="font-semibold text-slate-900">
                        {selectedCourse.deliveryMode === 'ONLINE' ? 'Online Virtual' : 'Physical Classroom'}
                      </span>
                    </div>
                    {selectedCourse.classDate && (
                      <div className="mt-2">
                        <span className="text-slate-500 block text-[11px]">Class Days</span>
                        <span className="font-semibold text-blue-900">{selectedCourse.classDate}</span>
                      </div>
                    )}
                    {selectedCourse.classTime && (
                      <div className="mt-2">
                        <span className="text-slate-500 block text-[11px]">Class Time</span>
                        <span className="font-semibold text-blue-900">{selectedCourse.classTime}</span>
                      </div>
                    )}
                  </div>

                  <p className="text-[11px] text-slate-400 italic">
                    Note: Course syllabus and faculty assignments are administered by the Academic Directorate.
                  </p>
                </div>

                <div className="flex justify-end border-t border-slate-100 pt-3">
                  <Button
                    size="sm"
                    onClick={() => setSelectedCourse(null)}
                    className="bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white shadow-md shadow-blue-500/20 text-xs"
                  >
                    Close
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
