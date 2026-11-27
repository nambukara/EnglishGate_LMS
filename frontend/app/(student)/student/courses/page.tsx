'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ProtectedRoute } from '@/components/common/protected-route';
import { enrollmentsApi } from '@/services/enrollments';
import { coursesApi } from '@/services/courses';
import { MyEnrolledCourseItem, Course } from '@/types';
import { formatLKR } from '@/lib/currency';
import {
  BookOpen,
  GraduationCap,
  ArrowRight,
  Video,
  Building,
  User,
  ShieldCheck,
  Calendar,
  Clock,
  Sparkles,
  CheckCircle2,
  Compass,
  AlertCircle,
} from 'lucide-react';
import { ErrorMessage } from '@/components/common/error-message';
import { LoadingIndicator } from '@/components/common/loading-indicator';

export default function StudentCoursesPage() {
  const [activeTab, setActiveTab] = useState<'enrolled' | 'explore'>('enrolled');
  const [enrolledItems, setEnrolledItems] = useState<MyEnrolledCourseItem[]>([]);
  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [enrollSubmittingId, setEnrollSubmittingId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [resEnrolled, resCourses] = await Promise.allSettled([
        enrollmentsApi.getMyEnrolledCourses(),
        coursesApi.getCourses(),
      ]);

      let items: MyEnrolledCourseItem[] = [];
      if (resEnrolled.status === 'fulfilled' && resEnrolled.value?.data) {
        items = resEnrolled.value.data;
      }

      let catalogCourses: Course[] = [];
      if (resCourses.status === 'fulfilled' && resCourses.value?.data) {
        catalogCourses = resCourses.value.data;
      }
      setAllCourses(catalogCourses);
      setEnrolledItems(items);
    } catch (err: any) {
      setError(err.message || 'Failed to load your enrolled courses');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const enrolledCourseIds = new Set(
    enrolledItems.map((item) => item.course.id || (item.course as any)._id)
  );

  const availableForSelfEnrollment = allCourses.filter(
    (c) => !enrolledCourseIds.has(c.id) && (c.deliveryMode === 'ONLINE' || c.deliveryMode === 'HYBRID')
  );

  const handleSelfEnroll = async (courseId: string, courseTitle: string) => {
    try {
      setEnrollSubmittingId(courseId);
      setError(null);
      setSuccessMessage(null);

      const res = await enrollmentsApi.selfEnroll(courseId);
      if (res.success || res.data) {
        setSuccessMessage(`Congratulations! You have self-enrolled in "${courseTitle}". Confirmation SMS dispatched.`);
        await loadData();
        setActiveTab('enrolled');
      } else {
        setError(res.message || 'Self-enrollment could not be completed.');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred during self-enrollment.');
    } finally {
      setEnrollSubmittingId(null);
    }
  };

  return (
    <ProtectedRoute allowedRoles={['STUDENT']}>
      <DashboardLayout
        currentRole="STUDENT"
        title="My Academic Courses"
        subtitle="Access your academic courses, learning modules, downloadable PDFs, and study resources."
        breadcrumbs={[
          { label: 'Student Dashboard', href: '/student/dashboard' },
          { label: 'My Courses' },
        ]}
      >
        <div className="space-y-6">
          {error && <ErrorMessage message={error} />}

          {successMessage && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/90 p-4 text-xs text-emerald-800 flex items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span className="font-semibold">{successMessage}</span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-[11px] text-emerald-700 hover:bg-emerald-100"
                onClick={() => setSuccessMessage(null)}
              >
                Dismiss
              </Button>
            </div>
          )}

          {/* Tab Navigation & Grace Access Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('enrolled')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  activeTab === 'enrolled'
                    ? 'bg-blue-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                <BookOpen className="h-4 w-4" />
                <span>My Enrolled Courses ({enrolledItems.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('explore')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  activeTab === 'explore'
                    ? 'bg-blue-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                <Compass className="h-4 w-4" />
                <span>Explore Online Classes ({availableForSelfEnrollment.length})</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-blue-950 bg-blue-50 px-3 py-1.5 rounded-xl border border-blue-100">
              <Sparkles className="h-3.5 w-3.5 text-blue-700" />
              <span>1st Week Free Access: Enrolled students study free in days 1–7 of each month.</span>
            </div>
          </div>

          {loading ? (
            <div className="py-20">
              <LoadingIndicator label="Loading courses..." />
            </div>
          ) : activeTab === 'enrolled' ? (
            /* ENROLLED COURSES TAB */
            enrolledItems.length === 0 ? (
              <Card className="border-slate-200 shadow-sm">
                <CardContent className="py-16 text-center space-y-3">
                  <GraduationCap className="mx-auto h-12 w-12 text-slate-300" />
                  <h3 className="text-sm font-semibold text-slate-900">
                    No Active Course Enrollments
                  </h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    You are not currently enrolled in any courses. Browse available online courses or visit the institute center to register for physical batches.
                  </p>
                  <Button
                    size="sm"
                    className="bg-blue-900 hover:bg-blue-800 text-white text-xs gap-1.5"
                    onClick={() => setActiveTab('explore')}
                  >
                    <Compass className="h-3.5 w-3.5" />
                    Explore Online Classes
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {enrolledItems.map((item, idx) => {
                  const { course, enrollment } = item;
                  const courseId = course.id || (course as any)._id || `s-crs-${idx}`;

                  return (
                    <Card
                      key={enrollment.id || courseId}
                      className="flex flex-col justify-between border-slate-200 shadow-sm hover:border-blue-300 hover:shadow-md transition-all overflow-hidden"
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
                        {/* Learning Mode & Delivery Badges */}
                        <div className="flex flex-wrap gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold border ${
                              enrollment.learningMode === 'physical'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : enrollment.learningMode === 'online'
                                ? 'bg-purple-50 text-purple-700 border-purple-200'
                                : 'bg-blue-50 text-blue-700 border-blue-200'
                            }`}
                          >
                            {enrollment.learningMode === 'physical' ? (
                              <Building className="h-3 w-3" />
                            ) : (
                              <Video className="h-3 w-3" />
                            )}
                            Mode:{' '}
                            {enrollment.learningMode === 'physical'
                              ? 'Physical Classroom'
                              : enrollment.learningMode === 'online'
                              ? 'Online Virtual'
                              : 'Hybrid'}
                          </span>
                          {(course.classDate || course.classTime) && (
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
                              {course.classDate && (
                                <span className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-0.5 text-blue-900 border border-blue-100">
                                  <Calendar className="h-3 w-3 text-blue-800" />
                                  <span>{course.classDate}</span>
                                </span>
                              )}
                              {course.classTime && (
                                <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-slate-700 border border-slate-200">
                                  <Clock className="h-3 w-3 text-slate-600" />
                                  <span>{course.classTime}</span>
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 text-slate-500">
                              <User className="h-3.5 w-3.5" />
                              Faculty Teacher
                            </span>
                            <span className="font-semibold text-slate-900">
                              {course.assignedTeacher
                                ? `${course.assignedTeacher.firstName} ${course.assignedTeacher.lastName}`
                                : 'Assigned Faculty'}
                            </span>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 text-slate-500">
                              <Calendar className="h-3.5 w-3.5" />
                              Enrolled Date
                            </span>
                            <span className="font-medium text-slate-700">
                              {new Date(enrollment.enrolledAt).toLocaleDateString('en-GB')}
                            </span>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 text-slate-500">
                              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                              Tuition Fee
                            </span>
                            <span className="font-semibold text-emerald-600">
                              {formatLKR(course.feeLKR || 0)} / mo
                            </span>
                          </div>
                        </div>

                        <Link href={`/student/courses/${courseId}`} className="block w-full">
                          <Button
                            size="sm"
                            className="w-full text-xs bg-blue-900 hover:bg-blue-800 text-white gap-1.5 shadow-xs"
                          >
                            <BookOpen className="h-3.5 w-3.5" />
                            Enter Classroom & Materials
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Button>
                        </Link>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )
          ) : (
            /* EXPLORE ONLINE CLASSES TAB (SELF-ENROLLMENT) */
            <div className="space-y-5">
              <div className="rounded-xl border border-blue-200/80 bg-blue-50/60 p-4 text-xs text-blue-950 flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-blue-700 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold">Instant Online Self-Enrollment</p>
                  <p className="text-slate-600 leading-relaxed">
                    Students can self-enroll into any <strong>Online Virtual</strong> or <strong>Hybrid</strong> course instantly. For strictly physical classroom batches, please contact your EnglishGate branch center manager.
                  </p>
                </div>
              </div>

              {availableForSelfEnrollment.length === 0 ? (
                <Card className="border-slate-200 shadow-sm">
                  <CardContent className="py-16 text-center space-y-2">
                    <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
                    <h3 className="text-sm font-bold text-slate-900">
                      You are Enrolled in All Available Online Courses!
                    </h3>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto">
                      There are currently no additional open online courses. Check back soon for new semester schedules.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {availableForSelfEnrollment.map((course) => (
                    <Card
                      key={course.id}
                      className="flex flex-col justify-between border-slate-200 shadow-sm hover:border-blue-300 hover:shadow-md transition-all overflow-hidden"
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
                      <CardHeader className="bg-slate-50/60 pb-3 border-b border-slate-100">
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="font-mono text-xs font-bold text-blue-900 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                            {course.code}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded bg-purple-50 text-purple-700 border border-purple-200 px-2 py-0.5 text-[10px] font-bold">
                            <Video className="h-3 w-3" />
                            {course.deliveryMode}
                          </span>
                        </div>
                        <CardTitle className="text-base font-bold text-slate-900">
                          {course.title}
                        </CardTitle>
                        <CardDescription className="line-clamp-2 text-xs mt-1">
                          {course.description}
                        </CardDescription>
                      </CardHeader>

                      <CardContent className="space-y-4 pt-4 pb-4">
                        <div className="space-y-1.5 text-xs text-slate-600">
                          <div className="flex items-center justify-between">
                            <span className="text-slate-500">Tuition Fee:</span>
                            <span className="font-bold text-emerald-700">
                              {formatLKR(course.feeLKR || 0)} / mo
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-500">Instructor:</span>
                            <span className="font-medium text-slate-900">
                              {course.assignedTeacher
                                ? `${course.assignedTeacher.firstName} ${course.assignedTeacher.lastName}`
                                : 'Assigned Faculty'}
                            </span>
                          </div>
                          {(course.classDate || course.classTime) && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] font-medium">
                              {course.classDate && (
                                <span className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-0.5 text-blue-900 border border-blue-100">
                                  <Calendar className="h-3 w-3 text-blue-800" />
                                  <span>{course.classDate}</span>
                                </span>
                              )}
                              {course.classTime && (
                                <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-slate-700 border border-slate-200">
                                  <Clock className="h-3 w-3 text-slate-600" />
                                  <span>{course.classTime}</span>
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        <Button
                          size="sm"
                          disabled={enrollSubmittingId === course.id}
                          onClick={() => handleSelfEnroll(course.id, course.title)}
                          className="w-full text-xs bg-emerald-700 hover:bg-emerald-600 text-white font-bold gap-1.5 shadow-xs"
                        >
                          {enrollSubmittingId === course.id ? (
                            'Enrolling...'
                          ) : (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Self-Enroll in Online Class
                            </>
                          )}
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
