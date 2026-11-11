'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { ProtectedRoute } from '@/components/common/protected-route';
import { coursesApi, CreateCoursePayload } from '@/services/courses';
import { CourseLevel, CourseStatus, DeliveryMode } from '@/types';
import { ArrowLeft, BookOpen, CheckCircle, Save } from 'lucide-react';
import { ErrorMessage } from '@/components/common/error-message';

export default function CreateCoursePage() {
  const router = useRouter();
  const [formData, setFormData] = useState<CreateCoursePayload>({
    title: '',
    code: '',
    description: '',
    category: 'Spoken English',
    thumbnailUrl: '',
    duration: '12 Weeks',
    durationWeeks: 12,
    level: 'BEGINNER',
    deliveryMode: 'HYBRID',
    feeLKR: 15000,
    status: 'DRAFT',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]:
        name === 'feeLKR' || name === 'durationWeeks'
          ? value === ''
            ? 0
            : Number(value)
          : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    // Validation
    if (!formData.title.trim()) {
      setError('Course title is required');
      return;
    }
    if (!formData.code.trim()) {
      setError('Course code is required');
      return;
    }
    if (!formData.description.trim()) {
      setError('Course description is required');
      return;
    }
    if (!formData.duration.trim()) {
      setError('Course duration is required');
      return;
    }

    setLoading(true);
    try {
      const res = await coursesApi.createCourse({
        ...formData,
        code: formData.code.toUpperCase().trim(),
        title: formData.title.trim(),
        description: formData.description.trim(),
        duration: formData.duration.trim(),
        thumbnailUrl: formData.thumbnailUrl?.trim() || undefined,
      });

      setSuccess(`Course "${res.data.title}" (${res.data.code}) created successfully!`);
      setTimeout(() => {
        router.push(`/admin/courses/${res.data.id}`);
      }, 1500);
    } catch (err: any) {
      setError(err.message || 'Failed to create course. Please review the inputs.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProtectedRoute allowedRoles={['ADMIN']}>
      <DashboardLayout
        currentRole="ADMIN"
        title="Create New Academic Course"
        subtitle="Configure course details, category, curriculum duration, and initial status."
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
        <div className="max-w-4xl space-y-6">

          {error && <ErrorMessage message={error} />}

          {success && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-800 flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-emerald-600" />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="border-b border-slate-100 bg-slate-50/50 pb-4">
                <div className="flex items-center gap-2">
                  <div className="rounded-lg bg-blue-50 p-2 text-blue-900">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base font-semibold text-slate-900">
                      Course Information & Curriculum Details
                    </CardTitle>
                    <CardDescription>
                      All fields marked with an asterisk (*) are mandatory.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-6 pt-6">
                {/* Title & Code */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">
                      Course Title <span className="text-red-500">*</span>
                    </label>
                    <Input
                      type="text"
                      name="title"
                      placeholder="e.g. Advanced Spoken English & Public Speaking"
                      value={formData.title}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">
                      Course Code <span className="text-red-500">*</span>
                    </label>
                    <Input
                      type="text"
                      name="code"
                      placeholder="e.g. EG-SPK-01"
                      value={formData.code}
                      onChange={handleChange}
                      className="uppercase font-mono text-sm"
                      required
                    />
                    <p className="text-[11px] text-slate-500">Unique alphanumeric code</p>
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">
                    Course Description <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="description"
                    rows={4}
                    placeholder="Provide a comprehensive summary of the course outcomes, target students, and curriculum overview..."
                    value={formData.description}
                    onChange={handleChange}
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-900 focus:outline-none focus:ring-1 focus:ring-blue-900"
                    required
                  />
                </div>

                {/* Category, Level, Delivery Mode */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">
                      Category <span className="text-red-500">*</span>
                    </label>
                    <Select name="category" value={formData.category} onChange={handleChange} required>
                      <option value="Spoken English">Spoken English</option>
                      <option value="General English">General English</option>
                      <option value="IELTS">IELTS Preparation</option>
                      <option value="English Grammar">English Grammar</option>
                      <option value="Kids English">Kids English</option>
                      <option value="Business English">Business English</option>
                      <option value="Academic Writing">Academic Writing</option>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">
                      Course Level <span className="text-red-500">*</span>
                    </label>
                    <Select
                      name="level"
                      value={formData.level}
                      onChange={handleChange}
                      required
                    >
                      <option value="BEGINNER">Beginner</option>
                      <option value="INTERMEDIATE">Intermediate</option>
                      <option value="ADVANCED">Advanced</option>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">
                      Delivery Mode <span className="text-red-500">*</span>
                    </label>
                    <Select
                      name="deliveryMode"
                      value={formData.deliveryMode}
                      onChange={handleChange}
                      required
                    >
                      <option value="HYBRID">Hybrid (Physical & Online)</option>
                      <option value="PHYSICAL">Physical Only</option>
                      <option value="ONLINE">Online Only</option>
                    </Select>
                  </div>
                </div>

                {/* Duration, Duration Weeks, Fee LKR */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">
                      Duration (Text Label) <span className="text-red-500">*</span>
                    </label>
                    <Input
                      type="text"
                      name="duration"
                      placeholder="e.g. 12 Weeks, 3 Months, 40 Hours"
                      value={formData.duration}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">
                      Duration in Weeks (Numeric)
                    </label>
                    <Input
                      type="number"
                      name="durationWeeks"
                      min="1"
                      placeholder="12"
                      value={formData.durationWeeks || ''}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">
                      Tuition Fee (LKR)
                    </label>
                    <Input
                      type="number"
                      name="feeLKR"
                      min="0"
                      step="500"
                      placeholder="15000"
                      value={formData.feeLKR ?? ''}
                      onChange={handleChange}
                    />
                    <p className="text-[11px] text-slate-500">Sri Lankan Rupees</p>
                  </div>
                </div>

                {/* Thumbnail URL & Status */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">
                      Course Thumbnail / Cover Image URL (Optional)
                    </label>
                    <Input
                      type="url"
                      name="thumbnailUrl"
                      placeholder="https://images.unsplash.com/photo-..."
                      value={formData.thumbnailUrl}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">
                      Initial Status <span className="text-red-500">*</span>
                    </label>
                    <Select
                      name="status"
                      value={formData.status}
                      onChange={handleChange}
                      required
                    >
                      <option value="DRAFT">Draft (Unpublished)</option>
                      <option value="ACTIVE">Active (Published)</option>
                      <option value="INACTIVE">Inactive</option>
                    </Select>
                  </div>
                </div>

                {/* Form Actions */}
                <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-6">
                  <Link href="/admin/courses">
                    <Button type="button" variant="outline" className="border-slate-200">
                      Cancel
                    </Button>
                  </Link>
                  <Button
                    type="submit"
                    disabled={loading}
                    className="flex items-center gap-2 bg-blue-900 hover:bg-blue-800 text-white"
                  >
                    <Save className="h-4 w-4" />
                    {loading ? 'Creating Course...' : 'Save & Continue'}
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
