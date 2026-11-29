'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { formatLKR } from '@/lib/currency';
import {
  BookOpen,
  Video,
  ArrowRight,
  Calendar,
  Clock,
  GraduationCap,
  Building,
  User,
  ShieldCheck,
} from 'lucide-react';
import { ProtectedRoute } from '@/components/common/protected-route';
import { useAuth } from '@/hooks/use-auth';
import { enrollmentsApi } from '@/services/enrollments';
import { MyEnrolledCourseItem } from '@/types';
import { ErrorMessage } from '@/components/common/error-message';

function StudentDashboardContent() {
  const { user } = useAuth();
  const [enrolledItems, setEnrolledItems] = useState<MyEnrolledCourseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadStudentData = async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await enrollmentsApi.getMyEnrolledCourses();
      if (res?.data) {
        setEnrolledItems(res.data);
      } else {
        setEnrolledItems([]);
      }
    } catch (err: any) {
      setErrorMessage(err?.response?.data?.message || err?.message || 'Failed to load your enrolled courses.');
      setEnrolledItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudentData();
  }, []);

  return (
    <DashboardLayout
      currentRole="STUDENT"
      breadcrumbs={[{ label: 'Enrolled Courses' }]}
      title="My Enrolled Courses"
      subtitle="Access your active courses, classroom materials, and digital sessions."
      isLoading={loading}
      loadingMessage="Loading your enrolled courses..."
    >
      <div className="space-y-6">
        {errorMessage && <ErrorMessage message={errorMessage} />}

        {!loading && enrolledItems.length === 0 ? (
          <div className="rounded-[2rem] border-2 border-dashed border-slate-200 bg-white p-14 text-center space-y-3">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-[#2563eb]">
              <GraduationCap className="h-8 w-8" />
            </div>
            <h3 className="text-base font-bold text-slate-800">No Active Course Enrollments</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              You are not currently enrolled in any academic courses. If you have recently registered or paid for a class, please contact your branch center administrator to activate your course access.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {enrolledItems.map((item, idx) => {
              const { course, enrollment } = item;
              const courseId = course.id || (course as any)._id || `crs-${idx}`;

              return (
                <div
                  key={enrollment.id || courseId}
                  className="rounded-[2rem] border border-slate-200/80 bg-white shadow-xs hover:border-blue-300 hover:shadow-md transition-all overflow-hidden flex flex-col justify-between group"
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
                  <div className="p-6 pb-4 bg-slate-50/60 border-b border-slate-100">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-mono text-xs font-bold text-[#2563eb] bg-white px-2.5 py-0.5 rounded-full border border-blue-200/70">
                        {course.code}
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        ENROLLED
                      </span>
                    </div>
                    <h4 className="text-base font-extrabold text-slate-900 leading-snug group-hover:text-[#2563eb] transition-colors">
                      {course.title}
                    </h4>
                  </div>

                  <div className="p-6 pt-4 space-y-4 flex-1 flex flex-col justify-between">
                    <div>
                      {/* Learning Mode & Delivery Badges */}
                      <div className="flex flex-wrap gap-1.5 mb-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                            enrollment.learningMode === 'physical'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : enrollment.learningMode === 'online'
                                ? 'bg-purple-50 text-purple-700 border-purple-200'
                                : 'bg-blue-50 text-[#2563eb] border-blue-200'
                          }`}
                        >
                          {enrollment.learningMode === 'physical' ? (
                            <Building className="h-3 w-3" />
                          ) : (
                            <Video className="h-3 w-3" />
                          )}
                          Mode:{' '}
                          {enrollment.learningMode === 'physical'
                            ? 'Physical'
                            : enrollment.learningMode === 'online'
                              ? 'Online'
                              : 'Hybrid'}
                        </span>

                        {(course.classDate || course.classTime) && (
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
                            {course.classDate && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[#2563eb] border border-blue-200/70">
                                <Calendar className="h-3 w-3" />
                                <span>{course.classDate}</span>
                              </span>
                            )}
                            {course.classTime && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700 border border-slate-200">
                                <Clock className="h-3 w-3 text-slate-500" />
                                <span>{course.classTime}</span>
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5 text-slate-500">
                            <User className="h-3.5 w-3.5 text-blue-500" />
                            Lecturer Name
                          </span>
                          <span className="font-bold text-slate-900">
                            {course.assignedTeacher
                              ? `${course.assignedTeacher.firstName} ${course.assignedTeacher.lastName}`
                              : 'Not Assigned'}
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5 text-slate-500">
                            <Calendar className="h-3.5 w-3.5 text-blue-500" />
                            Enrolled Date
                          </span>
                          <span className="font-medium text-slate-700">
                            {enrollment.enrolledAt ? new Date(enrollment.enrolledAt).toLocaleDateString('en-GB') : 'Active'}
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5 text-slate-500">
                            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                            Tuition Fee
                          </span>
                          <span className="font-extrabold text-emerald-600 font-mono">
                            {formatLKR(course.feeLKR || 0)} / mo
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2">
                      <Link href={`/student/courses/${courseId}`} className="block w-full">
                        <button className="w-full bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold rounded-full h-10 shadow-md shadow-blue-500/20 hover:shadow-blue-500/35 hover:scale-[1.01] active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer">
                          <BookOpen className="h-3.5 w-3.5" />
                          <span>Enter Course Classroom</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export default function StudentDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={['STUDENT', 'ADMIN']}>
      <StudentDashboardContent />
    </ProtectedRoute>
  );
}
