'use client';

import React, { useState, useEffect, useCallback } from 'react';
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
import { Course } from '@/types';
import { formatLKR } from '@/lib/utils';
import { BookOpen, Search, RefreshCw, Building, Info, Users } from 'lucide-react';
import { ErrorMessage } from '@/components/common/error-message';
import { LoadingIndicator } from '@/components/common/loading-indicator';

export default function CenterManagerCoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await coursesApi.getCourses({
        page,
        limit: 10,
        search: search.trim() || undefined,
        category: category || undefined,
      });

      setCourses(res.data || []);
      if (res.meta) {
        setTotalPages(res.meta.totalPages || 1);
        setTotalCount(res.meta.total || 0);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch institute courses catalog');
    } finally {
      setLoading(false);
    }
  }, [page, search, category]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  return (
    <ProtectedRoute allowedRoles={['CENTER_MANAGER']}>
      <DashboardLayout
        currentRole="CENTER_MANAGER"
        title="Institute Course Catalog"
        subtitle="View curriculum offerings and academic courses available for center enrollments."
        breadcrumbs={[
          { label: 'Manager Dashboard', href: '/center-manager/dashboard' },
          { label: 'Courses Catalog' },
        ]}
        action={
          <div className="flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-200">
            <Building className="h-4 w-4 text-slate-600" />
            <span>Center Management Access</span>
          </div>
        }
      >
        <div className="space-y-6">
          {/* Info Banner */}
          <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-xs text-blue-900">
            <Info className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Course creation, syllabus updates, and faculty assignments are centrally managed by EnglishGate
              Academic Administration. Center Managers can view active courses to advise branch students and coordinate physical classroom allocations.
            </p>
          </div>

          {error && <ErrorMessage message={error} />}

          {/* Search and Category Filter */}
          <Card className="border-slate-200 shadow-sm">
            <CardContent className="p-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    type="text"
                    placeholder="Search by course title or code..."
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    className="pl-9 text-xs"
                  />
                </div>

                <Select
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    setPage(1);
                  }}
                  className="text-xs"
                >
                  <option value="">All Categories</option>
                  <option value="Spoken English">Spoken English</option>
                  <option value="General English">General English</option>
                  <option value="IELTS">IELTS Preparation</option>
                  <option value="English Grammar">English Grammar</option>
                  <option value="Kids English">Kids English</option>
                  <option value="Business English">Business English</option>
                </Select>

                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch('');
                    setCategory('');
                    setPage(1);
                  }}
                  className="flex items-center justify-center gap-1.5 text-xs border-slate-200"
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
              <CardTitle className="text-base font-semibold text-slate-900">
                Available Courses ({totalCount})
              </CardTitle>
              <CardDescription>
                Page {page} of {totalPages}
              </CardDescription>
            </CardHeader>

            <CardContent className="p-0">
              {loading ? (
                <div className="py-16">
                  <LoadingIndicator message="Loading available course catalog..." />
                </div>
              ) : courses.length === 0 ? (
                <div className="py-16 text-center">
                  <BookOpen className="mx-auto h-12 w-12 text-slate-300" />
                  <h3 className="mt-2 text-sm font-semibold text-slate-900">No courses available</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    No courses match the current category or search filter.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-28">Code</TableHead>
                        <TableHead>Course Name & Curriculum</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Duration & Level</TableHead>
                        <TableHead>Delivery Mode</TableHead>
                        <TableHead>Tuition Fee</TableHead>
                        <TableHead>Faculty</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {courses.map((course, idx) => (
                        <TableRow key={course.id || (course as any)._id || `cm-crs-${idx}`} className="hover:bg-slate-50/75">
                          <TableCell className="font-mono text-xs font-bold text-blue-900">
                            {course.code}
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-semibold text-xs text-slate-900">{course.title}</p>
                              <p className="line-clamp-1 text-[11px] text-slate-500 mt-0.5">
                                {course.description}
                              </p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                              {course.category}
                            </span>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-0.5">
                              <span className="text-xs font-medium text-slate-900 block">
                                {course.duration}
                              </span>
                              <span className="text-[10px] text-slate-500 font-semibold uppercase">
                                {course.level}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className="text-xs font-medium text-slate-700">
                              {course.deliveryMode}
                            </span>
                          </TableCell>
                          <TableCell className="text-xs font-semibold text-slate-900">
                            {course.feeLKR ? formatLKR(course.feeLKR) : 'Free / Included'}
                          </TableCell>
                          <TableCell>
                            <span className="inline-flex items-center gap-1 text-xs text-indigo-700 font-medium">
                              <Users className="h-3.5 w-3.5" />
                              {course.assignedTeachersCount ?? 0} Teacher(s)
                            </span>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                course.status === 'ACTIVE'
                                  ? 'success'
                                  : course.status === 'DRAFT'
                                  ? 'warning'
                                  : 'secondary'
                              }
                              className="text-[10px]"
                            >
                              {course.status}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
