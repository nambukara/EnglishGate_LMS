'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { ProtectedRoute } from '@/components/common/protected-route';
import { coursesApi, CreateCoursePayload } from '@/services/courses';
import { usersApi } from '@/services/users';
import { CourseStatus, DeliveryMode, TeacherUser } from '@/types';
import { ArrowLeft, BookOpen, CheckCircle, Save, Sparkles, UserCheck } from 'lucide-react';
import { ErrorMessage } from '@/components/common/error-message';
import { CourseThumbnailUploader } from '@/components/common/course-thumbnail-uploader';

export default function CreateCoursePage() {
  const router = useRouter();

  const [formData, setFormData] = useState<CreateCoursePayload>({
    title: '',
    description: '',
    deliveryMode: 'PHYSICAL',
    feeLKR: 0,
    thumbnailUrl: '',
    status: 'DRAFT',
    teacherId: '',
  });

  const [teachers, setTeachers] = useState<TeacherUser[]>([]);
  const [loadingTeachers, setLoadingTeachers] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    async function loadTeachers() {
      setLoadingTeachers(true);
      try {
        let teacherList: TeacherUser[] = [];
        try {
          const res = await coursesApi.getAvailableTeachers();
          if (Array.isArray(res.data) && res.data.length > 0) {
            teacherList = res.data;
          }
        } catch {
          // Fallback to user directory
        }

        if (teacherList.length === 0) {
          const userRes = await usersApi.getUsers({ role: 'TEACHER', limit: 100 });
          teacherList = (userRes.data || []) as unknown as TeacherUser[];
        }

        setTeachers(teacherList);
      } catch {
        setTeachers([]);
      } finally {
        setLoadingTeachers(false);
      }
    }
    loadTeachers();
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'feeLKR' ? (value === '' ? 0 : Math.max(0, Number(value))) : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    // Client-side Validation
    if (!formData.title.trim() || formData.title.trim().length < 3) {
      setError('Course title must be at least 3 characters long.');
      return;
    }
    if (!formData.description.trim() || formData.description.trim().length < 5) {
      setError('Course description must be at least 5 characters long.');
      return;
    }
    if (formData.feeLKR < 0) {
      setError('Tuition fee cannot be negative.');
      return;
    }
    if (formData.thumbnailUrl && formData.thumbnailUrl.startsWith('data:image/') && !formData.thumbnailUrl.startsWith('data:image/png;base64,')) {
      setError('Course thumbnail must be a PNG image (.png).');
      return;
    }

    setLoading(true);
    try {
      const res = await coursesApi.createCourse({
        title: formData.title.trim(),
        description: formData.description.trim(),
        deliveryMode: formData.deliveryMode,
        feeLKR: formData.feeLKR || 0,
        thumbnailUrl: formData.thumbnailUrl || undefined,
        status: formData.status || 'DRAFT',
        teacherId: formData.teacherId?.trim() || undefined,
      });

      setSuccess(`Course "${res.data.title}" (${res.data.code}) created successfully!`);
      setTimeout(() => {
        router.push(`/admin/courses/${res.data.id}`);
      }, 1500);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create course. Please review the inputs.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProtectedRoute allowedRoles={['ADMIN']}>
      <DashboardLayout
        currentRole="ADMIN"
        title="Create New Course"
        subtitle="Configure course title, delivery mode, tuition fee, cover image, and assign a faculty teacher."
        breadcrumbs={[
          { label: 'Admin Dashboard', href: '/admin/dashboard' },
          { label: 'Courses', href: '/admin/courses' },
          { label: 'Create Course' },
        ]}
        action={
          <Link href="/admin/courses">
            <Button variant="outline" size="sm" className="h-9 gap-1.5 text-xs text-slate-700">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Courses
            </Button>
          </Link>
        }
      >
        <div className="max-w-3xl space-y-6">
          {error && <ErrorMessage message={error} />}

          {success && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs font-semibold text-emerald-800 flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="border-b border-slate-100 bg-slate-50/50 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-xl bg-blue-900 p-2 text-white shadow-xs">
                    <BookOpen className="h-4 w-4" />
                  </div>
                  <div>
                    <CardTitle className="text-sm font-bold text-slate-900">
                      Course Specification & Details
                    </CardTitle>
                    <CardDescription className="text-xs">
                      All fields marked with an asterisk (*) are required. Course code is automatically generated.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-5 pt-6">
                {/* 1. Course Title & Course Code (System Generated) */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Course Title <span className="text-red-500">*</span>
                    </label>
                    <Input
                      type="text"
                      name="title"
                      placeholder="e.g. Diploma in English & Public Speaking"
                      value={formData.title}
                      onChange={handleChange}
                      required
                      className="text-xs h-10"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Course Code
                    </label>
                    <div className="flex h-10 w-full items-center justify-between rounded-md border border-slate-200 bg-slate-100 px-3 text-xs font-mono font-bold text-blue-900">
                      <span>CRS-26XXXX</span>
                      <span className="text-[10px] text-slate-500 font-sans font-medium bg-white px-2 py-0.5 rounded border border-slate-200">
                        System Generated
                      </span>
                    </div>
                  </div>
                </div>

                {/* 2. Course Description */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    Course Description <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="description"
                    rows={4}
                    placeholder="Provide a comprehensive summary of the course outcomes, targeted students, and key syllabus areas..."
                    value={formData.description}
                    onChange={handleChange}
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-900 focus:outline-none focus:ring-1 focus:ring-blue-900 leading-relaxed"
                    required
                  />
                </div>

                {/* 3. Delivery Mode & Tuition Fee (LKR) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Delivery Mode <span className="text-red-500">*</span>
                    </label>
                    <Select
                      name="deliveryMode"
                      value={formData.deliveryMode}
                      onChange={handleChange}
                      className="text-xs h-10"
                      required
                    >
                      <option value="PHYSICAL">Physical Classroom</option>
                      <option value="ONLINE">Online Virtual</option>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Tuition Fee (LKR) <span className="text-red-500">*</span>
                    </label>
                    <Input
                      type="number"
                      name="feeLKR"
                      min={0}
                      step={100}
                      placeholder="e.g. 25000"
                      value={formData.feeLKR || ''}
                      onChange={handleChange}
                      required
                      className="text-xs h-10 font-mono"
                    />
                  </div>
                </div>

                {/* 4. Initial Status & Assign Teacher */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Initial Status <span className="text-red-500">*</span>
                    </label>
                    <Select
                      name="status"
                      value={formData.status}
                      onChange={handleChange}
                      className="text-xs h-10 font-medium"
                      required
                    >
                      <option value="DRAFT">Draft (Under Preparation)</option>
                      <option value="ACTIVE">Active (Published & Enrolling)</option>
                      <option value="ARCHIVED">Archived (Closed)</option>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Assign Teacher <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <Select
                      name="teacherId"
                      value={formData.teacherId || ''}
                      onChange={handleChange}
                      className="text-xs h-10"
                      disabled={loadingTeachers}
                    >
                      <option value="">-- No Teacher Assigned --</option>
                      {teachers
                        .filter((t) => !t.status || t.status === 'ACTIVE')
                        .map((t) => {
                          const id = (t.id || (t as any)._id || '').toString();
                          return (
                            <option key={id} value={id}>
                              {t.userCode ? `[${t.userCode}] ` : ''}
                              {t.firstName} {t.lastName} ({t.email})
                            </option>
                          );
                        })}
                    </Select>
                  </div>
                </div>

                {/* 5. Course Thumbnail / Cover Image png (Optional) */}
                <div className="pt-2 border-t border-slate-100">
                  <CourseThumbnailUploader
                    currentImage={formData.thumbnailUrl}
                    onImageChange={(img) => setFormData((prev) => ({ ...prev, thumbnailUrl: img }))}
                    disabled={loading}
                  />
                </div>

                {/* Submit Actions */}
                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                  <Link href="/admin/courses">
                    <Button type="button" variant="outline" size="sm" className="text-xs">
                      Cancel
                    </Button>
                  </Link>

                  <Button
                    type="submit"
                    disabled={loading}
                    size="sm"
                    className="bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold gap-1.5 h-10 px-5"
                  >
                    <Save className="h-4 w-4" />
                    <span>{loading ? 'Creating Course...' : 'Save & Publish Course'}</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </form>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
