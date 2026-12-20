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
import { ArrowLeft, BookOpen, CheckCircle, Save, Sparkles, UserCheck, Plus, Trash2, CheckCircle2, Calendar, Clock } from 'lucide-react';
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
    classDate: '',
    classTime: '',
    status: 'DRAFT',
    teacherId: '',
  });

  const [includedItems, setIncludedItems] = useState<string[]>([
    'Interactive Live Zoom Virtual Lectures',
    'Downloadable Digital PDF Handouts & Study Kits',
    'Access to Cloud Lecture Recording Archives',
    'Official Certificate of Completion',
  ]);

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

  const handleAddIncludedItem = () => {
    setIncludedItems((prev) => [...prev, '']);
  };

  const handleUpdateIncludedItem = (index: number, val: string) => {
    setIncludedItems((prev) => {
      const copy = [...prev];
      copy[index] = val;
      return copy;
    });
  };

  const handleRemoveIncludedItem = (index: number) => {
    setIncludedItems((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : ['']));
  };

  const handleAddPreset = (text: string) => {
    if (!includedItems.includes(text)) {
      if (includedItems.length === 1 && !includedItems[0].trim()) {
        setIncludedItems([text]);
      } else {
        setIncludedItems((prev) => [...prev, text]);
      }
    }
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
      const cleanIncluded = includedItems.map((s) => s.trim()).filter(Boolean);
      const res = await coursesApi.createCourse({
        title: formData.title.trim(),
        description: formData.description.trim(),
        deliveryMode: formData.deliveryMode,
        feeLKR: formData.feeLKR || 0,
        thumbnailUrl: formData.thumbnailUrl || undefined,
        classDate: formData.classDate?.trim() || undefined,
        classTime: formData.classTime?.trim() || undefined,
        status: formData.status || 'DRAFT',
        teacherId: formData.teacherId?.trim() || undefined,
        whatIsIncluded: cleanIncluded,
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
                  <div className="rounded-2xl bg-gradient-to-br from-[#2563eb] to-[#3b82f6] p-2 text-white shadow-xs">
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
                      <option value="HYBRID">Hybrid (Online &amp; Physical)</option>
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
                      placeholder="e.g. 25000 (or 0 for free)"
                      value={formData.feeLKR === undefined || Number.isNaN(formData.feeLKR) ? '' : formData.feeLKR}
                      onChange={handleChange}
                      required
                      className="text-xs h-10 font-mono"
                    />
                  </div>
                </div>

                {/* 4. Class Days & Session Time */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-blue-50/50 border border-blue-100">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-blue-900" />
                      <span>Class Days (Weekly Schedule)</span>
                    </label>
                    <Input
                      type="text"
                      name="classDate"
                      placeholder="e.g. Monday, Friday or Saturday & Sunday"
                      value={formData.classDate || ''}
                      onChange={handleChange}
                      className="text-xs h-10 bg-white"
                    />
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[10px] text-slate-500 font-medium mr-1">Quick Select:</span>
                      {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => {
                        const isSelected = (formData.classDate || '')
                          .toLowerCase()
                          .includes(day.toLowerCase());
                        return (
                          <button
                            type="button"
                            key={day}
                            onClick={() => {
                              const current = (formData.classDate || '')
                                .split(',')
                                .map((s) => s.trim())
                                .filter(Boolean);
                              let next: string[];
                              if (current.some((c) => c.toLowerCase() === day.toLowerCase())) {
                                next = current.filter((c) => c.toLowerCase() !== day.toLowerCase());
                              } else {
                                next = [...current, day];
                              }
                              setFormData((prev) => ({ ...prev, classDate: next.join(', ') }));
                            }}
                            className={`px-2 py-0.5 rounded text-[11px] font-medium border transition-colors ${
                              isSelected
                                ? 'bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white shadow-md shadow-blue-500/20 shadow-xs'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {day.slice(0, 3)}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({ ...prev, classDate: 'Saturday & Sunday' }))
                        }
                        className="px-2 py-0.5 rounded text-[11px] font-medium bg-white text-blue-900 border border-blue-200 hover:bg-blue-50"
                      >
                        Weekends
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({ ...prev, classDate: 'Monday to Friday' }))
                        }
                        className="px-2 py-0.5 rounded text-[11px] font-medium bg-white text-blue-900 border border-blue-200 hover:bg-blue-50"
                      >
                        Weekdays
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-blue-900" />
                      <span>Class Time (Session Hours)</span>
                    </label>
                    <Input
                      type="text"
                      name="classTime"
                      placeholder="e.g. 8.30 am, 1.30 pm or 8:30 AM - 11:30 AM"
                      value={formData.classTime || ''}
                      onChange={handleChange}
                      className="text-xs h-10 bg-white"
                    />
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[10px] text-slate-500 font-medium mr-1">Presets:</span>
                      {['8.30 am', '1.30 pm', '8:30 AM - 11:30 AM', '1:30 PM - 4:30 PM', '5.30 pm - 7.30 pm'].map(
                        (timeOption) => (
                          <button
                            type="button"
                            key={timeOption}
                            onClick={() => {
                              setFormData((prev) => ({ ...prev, classTime: timeOption }));
                            }}
                            className={`px-2 py-0.5 rounded text-[11px] font-medium border transition-colors ${
                              formData.classTime === timeOption
                                ? 'bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white shadow-md shadow-blue-500/20 shadow-xs'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {timeOption}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                </div>

                {/* 5. Initial Status & Assign Teacher */}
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

                {/* 5. What is Included (Multi Inputs) */}
                <div className="space-y-3 pt-4 border-t border-slate-100">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
                    <div>
                      <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        <span>What is Included in This Course (Multi-Item Deliverables)</span>
                      </label>
                      <p className="text-[11px] text-slate-500">
                        Add key learning materials, live sessions, certificates, or perks included with this program.
                      </p>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleAddIncludedItem}
                      className="text-xs h-8 text-blue-900 border-blue-200 hover:bg-blue-50 font-semibold gap-1 self-start sm:self-auto"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Item
                    </Button>
                  </div>

                  {/* Multi-Input Fields List */}
                  <div className="space-y-2">
                    {includedItems.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-600 shrink-0">
                          {idx + 1}
                        </span>
                        <Input
                          type="text"
                          value={item}
                          onChange={(e) => handleUpdateIncludedItem(idx, e.target.value)}
                          placeholder={`e.g. ${
                            idx === 0
                              ? 'Interactive Live Zoom Virtual Lectures'
                              : idx === 1
                              ? 'Official Institute Certificate of Completion'
                              : 'Downloadable Lesson Handouts & Worksheets'
                          }`}
                          className="text-xs h-9"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveIncludedItem(idx)}
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition-colors shrink-0"
                          title="Remove item"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Quick-add presets */}
                  <div className="pt-1.5">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                      Quick Suggestions (Click to Add):
                    </span>
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      {[
                        'Interactive Live Zoom Virtual Lectures',
                        'Official Certificate of Completion',
                        'Downloadable PDF Lesson Handouts & Study Kits',
                        'Access to Cloud Lecture Recording Archives',
                        'In-Person Campus Workshops & Lab Sessions',
                        'Direct Teacher Feedback & Speaking Practice',
                        'Monthly Mock Assessment Papers',
                      ].map((preset, pIdx) => {
                        const isAdded = includedItems.includes(preset);
                        return (
                          <button
                            key={pIdx}
                            type="button"
                            onClick={() => handleAddPreset(preset)}
                            disabled={isAdded}
                            className={`px-2.5 py-1 rounded-md border text-[11px] transition-all flex items-center gap-1 ${
                              isAdded
                                ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-blue-900 hover:text-blue-900 hover:bg-blue-50/50 cursor-pointer shadow-2xs'
                            }`}
                          >
                            <span>+</span>
                            <span>{preset}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* 6. Course Thumbnail / Cover Image png (Optional) */}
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
                    className="bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white shadow-md shadow-blue-500/20 text-xs font-bold gap-1.5 h-10 px-5"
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
