'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { ProtectedRoute } from '@/components/common/protected-route';
import { coursesApi } from '@/services/courses';
import { Course, CourseStats, CourseStatus } from '@/types';
import { formatLKR } from '@/lib/utils';
import {
  BookOpen,
  Plus,
  Search,
  RefreshCw,
  Users,
  CheckCircle,
  Calendar,
  Clock,
  Archive,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Layers,
  ClipboardCheck,
} from 'lucide-react';
import { ErrorMessage } from '@/components/common/error-message';
import { LoadingIndicator } from '@/components/common/loading-indicator';

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [stats, setStats] = useState<CourseStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedDeliveryMode, setSelectedDeliveryMode] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const fetchCoursesAndStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [coursesRes, statsRes] = await Promise.all([
        coursesApi.getCourses({
          page,
          limit: 10,
          search: search.trim() || undefined,
          deliveryMode: (selectedDeliveryMode as any) || undefined,
          status: (selectedStatus as CourseStatus) || undefined,
        }),
        coursesApi.getCourseStats().catch(() => null),
      ]);

      setCourses(coursesRes.data || []);
      if (coursesRes.meta) {
        setTotalPages(coursesRes.meta.totalPages || 1);
        setTotalCount(coursesRes.meta.total || 0);
      }
      if (statsRes?.data) {
        setStats(statsRes.data);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch courses');
    } finally {
      setLoading(false);
    }
  }, [page, search, selectedDeliveryMode, selectedStatus]);

  useEffect(() => {
    fetchCoursesAndStats();
  }, [fetchCoursesAndStats]);

  const handleStatusChange = async (courseId: string, newStatus: CourseStatus) => {
    try {
      await coursesApi.updateCourseStatus(courseId, newStatus);
      setActionSuccess(`Course status updated to ${newStatus}`);
      setTimeout(() => setActionSuccess(null), 3500);
      fetchCoursesAndStats();
    } catch (err: any) {
      setError(err.message || 'Failed to update course status');
    }
  };

  const getStatusBadgeVariant = (status: CourseStatus) => {
    switch (status) {
      case 'ACTIVE':
        return 'success';
      case 'DRAFT':
        return 'warning';
      case 'INACTIVE':
        return 'secondary';
      case 'ARCHIVED':
        return 'outline';
      default:
        return 'default';
    }
  };

  const getLevelBadgeVariant = (level: string) => {
    switch (level?.toUpperCase()) {
      case 'BEGINNER':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'INTERMEDIATE':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'ADVANCED':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <ProtectedRoute allowedRoles={['ADMIN']}>
      <DashboardLayout
        currentRole="ADMIN"
        title="Course Catalog & Management"
        subtitle="Create, organize, and assign faculty teachers to EnglishGate academic courses."
        breadcrumbs={[
          { label: 'Admin Dashboard', href: '/admin/dashboard' },
          { label: 'Courses' },
        ]}
        action={
          <Link href="/admin/courses/create">
            <Button className="flex items-center gap-2 bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white shadow-md shadow-blue-500/20">
              <Plus className="h-4 w-4" />
              Create New Course
            </Button>
          </Link>
        }
      >
        <div className="space-y-6">
          {/* Quick Statistics Banner */}
          {stats && (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <Card className="border-slate-200 shadow-sm">
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Total Courses
                    </p>
                    <p className="text-2xl font-bold text-slate-900 mt-1">{stats.totalCourses}</p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-blue-50 text-blue-700">
                    <BookOpen className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-slate-200 shadow-sm">
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Active
                    </p>
                    <p className="text-2xl font-bold text-emerald-600 mt-1">{stats.activeCourses}</p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-600">
                    <CheckCircle className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-slate-200 shadow-sm">
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Draft
                    </p>
                    <p className="text-2xl font-bold text-amber-600 mt-1">{stats.draftCourses}</p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-amber-50 text-amber-600">
                    <Clock className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-slate-200 shadow-sm">
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Archived
                    </p>
                    <p className="text-2xl font-bold text-slate-600 mt-1">{stats.archivedCourses}</p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-100 text-slate-600">
                    <Archive className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-slate-200 shadow-sm">
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Faculty Assignments
                    </p>
                    <p className="text-2xl font-bold text-indigo-700 mt-1">
                      {stats.totalAssignments}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-indigo-50 text-indigo-700">
                    <Users className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {actionSuccess && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-800 flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-emerald-600" />
              <span>{actionSuccess}</span>
            </div>
          )}

          {error && <ErrorMessage message={error} />}

          {/* Search and Filters */}
          <Card className="border-slate-200 shadow-sm">
            <CardContent className="p-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    type="text"
                    placeholder="Search by title or code..."
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    className="pl-9 text-xs"
                  />
                </div>

                <Select
                  value={selectedDeliveryMode}
                  onChange={(e) => {
                    setSelectedDeliveryMode(e.target.value);
                    setPage(1);
                  }}
                  className="text-xs"
                >
                  <option value="">All Delivery Modes</option>
                  <option value="PHYSICAL">Physical Classroom</option>
                  <option value="ONLINE">Online Virtual</option>
                </Select>

                <Select
                  value={selectedStatus}
                  onChange={(e) => {
                    setSelectedStatus(e.target.value);
                    setPage(1);
                  }}
                  className="text-xs"
                >
                  <option value="">All Statuses</option>
                  <option value="ACTIVE">Active</option>
                  <option value="DRAFT">Draft</option>
                  <option value="INACTIVE">Inactive</option>
                  <option value="ARCHIVED">Archived</option>
                </Select>

                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch('');
                    setSelectedDeliveryMode('');
                    setSelectedStatus('');
                    setPage(1);
                  }}
                  className="flex items-center justify-center gap-2 border-slate-200 text-xs"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Reset Filters
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Courses Table */}
          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="border-b border-slate-100 bg-slate-50/50 pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base font-semibold text-slate-900">
                    Courses ({totalCount})
                  </CardTitle>
                  <CardDescription>
                    Page {page} of {totalPages}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <div className="py-16">
                  <LoadingIndicator message="Loading course directory..." />
                </div>
              ) : courses.length === 0 ? (
                <div className="py-16 text-center">
                  <BookOpen className="mx-auto h-12 w-12 text-slate-300" />
                  <h3 className="mt-2 text-sm font-semibold text-slate-900">No courses found</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    {search || selectedDeliveryMode || selectedStatus
                      ? 'No courses matched your current filter criteria.'
                      : 'Get started by creating your first course.'}
                  </p>
                  <div className="mt-4">
                    <Link href="/admin/courses/create">
                      <Button className="bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white shadow-md shadow-blue-500/20 text-xs">
                        <Plus className="mr-1.5 h-3.5 w-3.5" />
                        Create Course
                      </Button>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-16">Cover</TableHead>
                        <TableHead className="w-28">Code</TableHead>
                        <TableHead>Course Title & Description</TableHead>
                        <TableHead>Delivery Mode</TableHead>
                        <TableHead>Tuition Fee</TableHead>
                        <TableHead>Assigned Teacher</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {courses.map((course, idx) => (
                        <TableRow key={course.id || (course as any)._id || `crs-${idx}`} className="hover:bg-slate-50/75">
                          <TableCell>
                            <div className="h-10 w-16 rounded-md bg-slate-100 overflow-hidden flex items-center justify-center shrink-0 border border-slate-200">
                              {course.thumbnailUrl ? (
                                <img
                                  src={course.thumbnailUrl}
                                  alt={course.title}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <BookOpen className="h-4 w-4 text-slate-400" />
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="font-mono text-xs font-bold text-blue-900">
                            {course.code}
                          </TableCell>
                          <TableCell>
                            <div className="max-w-md">
                              <Link
                                href={`/admin/courses/${course.id}`}
                                className="font-semibold text-xs text-slate-900 hover:text-blue-900 hover:underline block"
                              >
                                {course.title}
                              </Link>
                              <p className="line-clamp-1 text-[11px] text-slate-500 mt-0.5">
                                {course.description}
                              </p>
                              {(course.classDate || course.classTime) && (
                                <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px]">
                                  {course.classDate && (
                                    <span className="inline-flex items-center gap-1 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100 text-blue-900 font-medium">
                                      <Calendar className="h-3 w-3 text-blue-800" />
                                      <span>{course.classDate}</span>
                                    </span>
                                  )}
                                  {course.classTime && (
                                    <span className="inline-flex items-center gap-1 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 text-slate-700 font-medium">
                                      <Clock className="h-3 w-3 text-slate-600" />
                                      <span>{course.classTime}</span>
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <span
                              className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold border ${
                                course.deliveryMode === 'ONLINE'
                                  ? 'bg-purple-50 text-purple-700 border-purple-200'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              }`}
                            >
                              {course.deliveryMode === 'ONLINE' ? 'Online Virtual' : 'Physical'}
                            </span>
                          </TableCell>
                          <TableCell className="font-semibold text-xs text-slate-900 font-mono">
                            {course.feeLKR ? formatLKR(course.feeLKR) : 'Free / Included'}
                          </TableCell>
                          <TableCell>
                            {course.assignedTeacher ? (
                              <div className="flex items-center gap-2">
                                <div className="h-7 w-7 rounded-full bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center overflow-hidden shrink-0">
                                  {course.assignedTeacher.profileImage ? (
                                    <img
                                      src={course.assignedTeacher.profileImage}
                                      alt={course.assignedTeacher.firstName}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <span>{course.assignedTeacher.firstName?.[0]}</span>
                                  )}
                                </div>
                                <div className="text-left">
                                  <span className="text-xs font-semibold text-slate-900 block leading-tight">
                                    {course.assignedTeacher.firstName} {course.assignedTeacher.lastName}
                                  </span>
                                  <span className="text-[10px] text-slate-400 font-mono">
                                    {course.assignedTeacher.userCode || ''}
                                  </span>
                                </div>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400 italic">Not Assigned</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge variant={getStatusBadgeVariant(course.status)}>
                              {course.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              {/* Quick status toggle */}
                              {course.status === 'DRAFT' && (
                                <button
                                  onClick={() => handleStatusChange(course.id, 'ACTIVE')}
                                  className="text-xs text-emerald-700 hover:underline font-medium"
                                  title="Publish Course"
                                >
                                  Activate
                                </button>
                              )}
                              {course.status === 'ACTIVE' && (
                                <button
                                  onClick={() => handleStatusChange(course.id, 'INACTIVE')}
                                  className="text-xs text-slate-600 hover:underline font-medium"
                                  title="Deactivate Course"
                                >
                                  Deactivate
                                </button>
                              )}
                              {course.status === 'INACTIVE' && (
                                <button
                                  onClick={() => handleStatusChange(course.id, 'ACTIVE')}
                                  className="text-xs text-emerald-700 hover:underline font-medium"
                                  title="Reactivate Course"
                                >
                                  Reactivate
                                </button>
                              )}
                              <Link href={`/admin/courses/${course.id}?tab=attendance`}>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-8 gap-1 px-2.5 text-xs text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                                  title="Mark & View Course Attendance"
                                >
                                  <ClipboardCheck className="h-3 w-3 text-emerald-600" />
                                  Attendance
                                </Button>
                              </Link>
                              <Link href={`/admin/courses/${course.id}?tab=content`}>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-8 gap-1 px-2.5 text-xs text-indigo-700 border-indigo-200 hover:bg-indigo-50"
                                  title="Manage Course Curriculum & Zoom Classes"
                                >
                                  <Layers className="h-3 w-3" />
                                  Content
                                </Button>
                              </Link>
                              <Link href={`/admin/courses/${course.id}`}>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-8 gap-1 px-2.5 text-xs text-blue-900 hover:bg-blue-50"
                                >
                                  Manage
                                  <ExternalLink className="h-3 w-3" />
                                </Button>
                              </Link>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}

              {/* Pagination controls */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4">
                  <p className="text-xs text-slate-500">
                    Showing {(page - 1) * 10 + 1} to {Math.min(page * 10, totalCount)} of{' '}
                    {totalCount} courses
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.max(p - 1, 1))}
                      disabled={page === 1}
                      className="h-8 w-8 p-0"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <span className="text-xs font-medium text-slate-700">
                      Page {page} of {totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                      disabled={page === totalPages}
                      className="h-8 w-8 p-0"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
