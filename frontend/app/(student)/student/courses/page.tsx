'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ProtectedRoute } from '@/components/common/protected-route';
import { coursesApi } from '@/services/courses';
import { Course } from '@/types';
import { BookOpen, GraduationCap, ArrowRight, Layers, Clock, ShieldCheck } from 'lucide-react';
import { ErrorMessage } from '@/components/common/error-message';
import { LoadingIndicator } from '@/components/common/loading-indicator';

export default function StudentCoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadStudentCourses() {
      setLoading(true);
      setError(null);
      try {
        // Fetches active courses accessible to enrolled student
        const res = await coursesApi.getCourses();
        setCourses(res.data || []);
      } catch (err: any) {
        setError(err.message || 'Failed to load your enrolled courses');
      } finally {
        setLoading(false);
      }
    }

    loadStudentCourses();
  }, []);

  return (
    <ProtectedRoute allowedRoles={['STUDENT']}>
      <DashboardLayout
        currentRole="STUDENT"
        title="My Enrolled Courses"
        subtitle="Access your academic courses, learning modules, downloadable PDFs, and study resources."
        breadcrumbs={[
          { label: 'Student Dashboard', href: '/student/dashboard' },
          { label: 'My Courses' },
        ]}
      >
        <div className="space-y-6">
          {error && <ErrorMessage message={error} />}

          {loading ? (
            <div className="py-20">
              <LoadingIndicator label="Loading your enrolled courses..." />
            </div>
          ) : courses.length === 0 ? (
            <Card className="border-slate-200 shadow-sm">
              <CardContent className="py-16 text-center">
                <GraduationCap className="mx-auto h-12 w-12 text-slate-300" />
                <h3 className="mt-3 text-sm font-semibold text-slate-900">
                  No Active Course Enrollments
                </h3>
                <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                  You are not currently enrolled in any active course batches. Please contact EnglishGate administration to complete your enrollment.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {courses.map((course, idx) => (
                <Card
                  key={course.id || (course as any)._id || `s-crs-${idx}`}
                  className="flex flex-col justify-between border-slate-200 shadow-sm hover:border-blue-200 hover:shadow-md transition-all overflow-hidden"
                >
                  <CardHeader className="bg-slate-50/60 pb-3 border-b border-slate-100">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-mono text-xs font-bold text-blue-900 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                        {course.code}
                      </span>
                      <Badge variant="success" className="text-[10px]">
                        ENROLLED
                      </Badge>
                    </div>
                    <CardTitle className="text-base font-bold text-slate-900">
                      {course.title}
                    </CardTitle>
                    <CardDescription className="line-clamp-2 text-xs mt-1">
                      {course.description}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-4 pt-4 pb-4">
                    <div className="flex flex-wrap gap-1.5">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        {course.category}
                      </span>
                      <span className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                        {course.level} Level
                      </span>
                      <span className="rounded bg-purple-50 px-2 py-0.5 text-[11px] font-medium text-purple-700">
                        {course.deliveryMode}
                      </span>
                    </div>

                    <div className="space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-slate-500">
                          <Clock className="h-3.5 w-3.5" />
                          Curriculum Duration
                        </span>
                        <span className="font-semibold text-slate-900">{course.duration}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-slate-500">
                          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                          Tuition Access
                        </span>
                        <span className="font-semibold text-emerald-600">Active Cycle</span>
                      </div>
                    </div>

                    <Link href={`/student/courses/${course.id}`} className="block w-full">
                      <Button
                        size="sm"
                        className="w-full text-xs bg-blue-900 hover:bg-blue-800 text-white gap-1.5"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        Enter Classroom & Materials
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}

