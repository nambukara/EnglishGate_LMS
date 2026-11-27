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
import { enrollmentsApi } from '@/services/enrollments';
import { usersApi } from '@/services/users';
import { Course, EnrolledStudentItem, StudentEnrollmentLearningMode, User } from '@/types';
import { formatLKR } from '@/lib/utils';
import {
  BookOpen,
  Search,
  RefreshCw,
  Building,
  Info,
  Users,
  UserPlus,
  X,
  CheckCircle,
  AlertTriangle,
  UserCheck,
  UserX,
  Mail,
  Phone,
  GraduationCap,
  ClipboardCheck,
  Layers,
  ExternalLink,
} from 'lucide-react';
import { ErrorMessage } from '@/components/common/error-message';
import { LoadingIndicator } from '@/components/common/loading-indicator';

export default function CenterManagerCoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [deliveryMode, setDeliveryMode] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Enrolled Students Modal State
  const [selectedCourseForStudents, setSelectedCourseForStudents] = useState<Course | null>(null);
  const [isStudentsModalOpen, setIsStudentsModalOpen] = useState(false);
  const [enrolledStudents, setEnrolledStudents] = useState<EnrolledStudentItem[]>([]);
  const [enrolledStudentsLoading, setEnrolledStudentsLoading] = useState(false);
  const [enrolledStudentsError, setEnrolledStudentsError] = useState<string | null>(null);
  const [studentSearchQuery, setStudentSearchQuery] = useState('');

  // Enroll Student Modal State
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false);
  const [enrollCourseId, setEnrollCourseId] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [enrollLearningMode, setEnrollLearningMode] = useState<StudentEnrollmentLearningMode>('hybrid');
  const [enrollNotes, setEnrollNotes] = useState('');
  const [availableStudents, setAvailableStudents] = useState<User[]>([]);
  const [studentSearchInput, setStudentSearchInput] = useState('');
  const [enrollLoading, setEnrollLoading] = useState(false);
  const [enrollError, setEnrollError] = useState<string | null>(null);

  // Cancel Enrollment Modal State
  const [enrollmentToCancel, setEnrollmentToCancel] = useState<EnrolledStudentItem | null>(null);
  const [cancelLoading, setCancelLoading] = useState(false);

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await coursesApi.getCourses({
        page,
        limit: 10,
        search: search.trim() || undefined,
        deliveryMode: (deliveryMode as any) || undefined,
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
  }, [page, search, deliveryMode]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  // Load students for enrollment dropdown
  const loadAvailableStudents = async () => {
    try {
      const res = await usersApi.getUsers({ role: 'STUDENT', limit: 100 });
      setAvailableStudents(res.data || []);
    } catch {
      setAvailableStudents([]);
    }
  };

  // Open Enrolled Students view for a specific course
  const handleViewEnrolledStudents = async (course: Course) => {
    setSelectedCourseForStudents(course);
    setIsStudentsModalOpen(true);
    setEnrolledStudentsLoading(true);
    setEnrolledStudentsError(null);
    setStudentSearchQuery('');

    try {
      const res = await enrollmentsApi.getCourseEnrolledStudents(course.id);
      setEnrolledStudents(res.data?.enrollments || []);
    } catch (err: any) {
      setEnrolledStudentsError(err.message || 'Failed to fetch enrolled students for this course');
      setEnrolledStudents([]);
    } finally {
      setEnrolledStudentsLoading(false);
    }
  };

  // Open Enroll Student modal
  const handleOpenEnrollModal = async (course?: Course) => {
    setEnrollError(null);
    setEnrollCourseId(course ? course.id : (courses[0]?.id || ''));
    setSelectedStudentId('');
    setEnrollLearningMode('hybrid');
    setEnrollNotes('');
    setStudentSearchInput('');
    setIsEnrollModalOpen(true);
    await loadAvailableStudents();
  };

  // Submit student enrollment
  const handleSubmitEnrollment = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnrollError(null);

    if (!enrollCourseId) {
      setEnrollError('Please select a course to enroll into.');
      return;
    }
    if (!selectedStudentId) {
      setEnrollError('Please select a registered student to enroll.');
      return;
    }

    setEnrollLoading(true);
    try {
      await enrollmentsApi.enrollStudent({
        courseId: enrollCourseId,
        userId: selectedStudentId,
        learningMode: enrollLearningMode,
        notes: enrollNotes.trim() || undefined,
      });

      const enrolledStudent = availableStudents.find((s) => s.id === selectedStudentId);
      const studentName = enrolledStudent ? `${enrolledStudent.firstName} ${enrolledStudent.lastName}` : 'Student';

      setSuccessMessage(`Successfully enrolled ${studentName} into the course!`);
      setTimeout(() => setSuccessMessage(null), 4000);
      setIsEnrollModalOpen(false);

      // If the enrolled students modal was open for this course, refresh its list
      if (selectedCourseForStudents && selectedCourseForStudents.id === enrollCourseId) {
        const res = await enrollmentsApi.getCourseEnrolledStudents(enrollCourseId);
        setEnrolledStudents(res.data?.enrollments || []);
      }
    } catch (err: any) {
      setEnrollError(err.message || 'Failed to enroll student. Please check inputs and try again.');
    } finally {
      setEnrollLoading(false);
    }
  };

  // Cancel/Unenroll student
  const handleCancelEnrollment = async () => {
    if (!enrollmentToCancel) return;
    setCancelLoading(true);
    try {
      await enrollmentsApi.cancelEnrollment(enrollmentToCancel.enrollmentId);
      setSuccessMessage(`Enrollment cancelled for ${enrollmentToCancel.student.firstName} ${enrollmentToCancel.student.lastName}`);
      setTimeout(() => setSuccessMessage(null), 4000);
      setEnrollmentToCancel(null);

      // Refresh list
      if (selectedCourseForStudents) {
        const res = await enrollmentsApi.getCourseEnrolledStudents(selectedCourseForStudents.id);
        setEnrolledStudents(res.data?.enrollments || []);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to cancel enrollment');
    } finally {
      setCancelLoading(false);
    }
  };

  // Filter enrolled students by search query
  const filteredEnrolledStudents = enrolledStudents.filter((item) => {
    if (!studentSearchQuery.trim()) return true;
    const q = studentSearchQuery.toLowerCase();
    const fullName = `${item.student.firstName} ${item.student.lastName}`.toLowerCase();
    const code = (item.student.userCode || '').toLowerCase();
    const email = (item.student.email || '').toLowerCase();
    return fullName.includes(q) || code.includes(q) || email.includes(q);
  });

  // Filter available students for search dropdown in enroll modal
  const filteredAvailableStudents = availableStudents.filter((student) => {
    if (!studentSearchInput.trim()) return true;
    const q = studentSearchInput.toLowerCase();
    const fullName = `${student.firstName} ${student.lastName}`.toLowerCase();
    const code = (student.userCode || '').toLowerCase();
    const email = (student.email || '').toLowerCase();
    return fullName.includes(q) || code.includes(q) || email.includes(q);
  });

  return (
    <ProtectedRoute allowedRoles={['CENTER_MANAGER']}>
      <DashboardLayout
        currentRole="CENTER_MANAGER"
        title="Institute Course Catalog & Enrollments"
        subtitle="Manage student course admissions, review enrolled rosters, and coordinate branch allocations."
        breadcrumbs={[
          { label: 'Manager Dashboard', href: '/center-manager/dashboard' },
          { label: 'Courses & Enrollments' },
        ]}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              onClick={() => handleOpenEnrollModal()}
              className="flex items-center gap-1.5 text-xs bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white shadow-md shadow-blue-500/20 font-medium"
            >
              <UserPlus className="h-4 w-4" />
              <span>Enroll Student to Course</span>
            </Button>
            <div className="flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-200">
              <Building className="h-4 w-4 text-slate-600" />
              <span>Center Management Access</span>
            </div>
          </div>
        }
      >
        <div className="space-y-6">
          {/* Info Banner */}
          <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-xs text-blue-900">
            <Info className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Course syllabus and faculty assignments are centrally maintained by EnglishGate Academic Administration.
              As Center Manager, you can enroll registered students directly into course batches, select their learning mode (Physical, Online, or Hybrid), and inspect real-time student rosters.
            </p>
          </div>

          {successMessage && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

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
                  value={deliveryMode}
                  onChange={(e) => {
                    setDeliveryMode(e.target.value);
                    setPage(1);
                  }}
                  className="text-xs"
                >
                  <option value="">All Delivery Modes</option>
                  <option value="PHYSICAL">Physical Classroom</option>
                  <option value="ONLINE">Online Virtual</option>
                </Select>

                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch('');
                    setDeliveryMode('');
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
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <CardTitle className="text-base font-semibold text-slate-900">
                    Available Courses ({totalCount})
                  </CardTitle>
                  <CardDescription>
                    Page {page} of {totalPages} &bull; Click "Enrolled Students" to view class rosters
                  </CardDescription>
                </div>
                <Button
                  size="sm"
                  onClick={() => handleOpenEnrollModal()}
                  className="h-8 gap-1 text-xs bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white shadow-md shadow-blue-500/20 self-start sm:self-auto"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Enroll Student
                </Button>
              </div>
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
                    No courses match the current delivery mode or search filter.
                  </p>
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
                        <TableHead>Assigned Faculty</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Roster & Enrollment</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {courses.map((course, idx) => (
                        <TableRow key={course.id || (course as any)._id || `cm-crs-${idx}`} className="hover:bg-slate-50/75">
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
                              <p className="font-semibold text-xs text-slate-900">{course.title}</p>
                              <p className="line-clamp-1 text-[11px] text-slate-500 mt-0.5">
                                {course.description}
                              </p>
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
                          <TableCell className="text-xs font-semibold text-slate-900 font-mono">
                            {course.feeLKR ? formatLKR(course.feeLKR) : 'Free / Included'}
                          </TableCell>
                          <TableCell>
                            {course.assignedTeacher ? (
                              <span className="text-xs text-slate-800 font-medium block">
                                {course.assignedTeacher.firstName} {course.assignedTeacher.lastName}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-xs text-indigo-700 font-medium">
                                <Users className="h-3.5 w-3.5" />
                                {course.assignedTeachersCount ?? 0} Teacher(s)
                              </span>
                            )}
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
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <Link href={`/center-manager/courses/${course.id}?tab=attendance`}>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 gap-1 text-[11px] border-emerald-300 text-emerald-800 hover:bg-emerald-50"
                                  title="Mark & View Attendance"
                                >
                                  <ClipboardCheck className="h-3.5 w-3.5 text-emerald-600" />
                                  <span>Attendance</span>
                                </Button>
                              </Link>
                              <Link href={`/center-manager/courses/${course.id}?tab=content`}>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 gap-1 text-[11px] border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                                  title="Curriculum & Zoom Classes"
                                >
                                  <Layers className="h-3.5 w-3.5" />
                                  <span>Content</span>
                                </Button>
                              </Link>
                              <Link href={`/center-manager/courses/${course.id}`}>
                                <Button
                                  size="sm"
                                  className="h-7 gap-1 text-[11px] bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white shadow-md shadow-blue-500/20"
                                  title="Manage course overview, attendance, payments, and students"
                                >
                                  <span>Manage</span>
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
            </CardContent>
          </Card>
        </div>

        {/* ==================================================== */}
        {/* VIEW ENROLLED STUDENTS MODAL                         */}
        {/* ==================================================== */}
        {isStudentsModalOpen && selectedCourseForStudents && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
            <div className="relative w-full max-w-4xl rounded-xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-8 max-h-[90vh] flex flex-col">
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-900">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Enrolled Students: {selectedCourseForStudents.code} - {selectedCourseForStudents.title}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Class roster &bull; {enrolledStudents.filter((e) => e.status === 'active').length} actively enrolled student(s)
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Link href={`/center-manager/attendance?courseId=${selectedCourseForStudents.id}`}>
                    <Button
                      size="sm"
                      className="h-8 gap-1.5 text-xs bg-emerald-700 hover:bg-emerald-800 text-white"
                      title="Open interactive attendance sheet for this course"
                    >
                      <ClipboardCheck className="h-3.5 w-3.5" />
                      Mark Attendance
                    </Button>
                  </Link>
                  <Button
                    size="sm"
                    onClick={() => handleOpenEnrollModal(selectedCourseForStudents)}
                    className="h-8 gap-1.5 text-xs bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white shadow-md shadow-blue-500/20"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Enroll Student
                  </Button>
                  <button
                    onClick={() => setIsStudentsModalOpen(false)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Search Filter Bar */}
              <div className="border-b border-slate-100 bg-white px-6 py-3">
                <div className="relative max-w-sm">
                  <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <Input
                    type="text"
                    placeholder="Filter by student name, STU code, or email..."
                    value={studentSearchQuery}
                    onChange={(e) => setStudentSearchQuery(e.target.value)}
                    className="h-8 pl-8 text-xs"
                  />
                </div>
              </div>

              {/* Modal Body: Students List */}
              <div className="flex-1 overflow-y-auto p-6">
                {enrolledStudentsError && <ErrorMessage message={enrolledStudentsError} />}

                {enrolledStudentsLoading ? (
                  <div className="py-16">
                    <LoadingIndicator message="Loading enrolled student roster..." />
                  </div>
                ) : filteredEnrolledStudents.length === 0 ? (
                  <div className="py-16 text-center">
                    <Users className="mx-auto h-12 w-12 text-slate-300" />
                    <h4 className="mt-2 text-sm font-semibold text-slate-800">No Enrolled Students</h4>
                    <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                      {studentSearchQuery
                        ? 'No enrolled students match your search filter.'
                        : 'No students have been enrolled in this course yet. Use the Enroll Student button above to add students.'}
                    </p>
                    <Button
                      size="sm"
                      onClick={() => handleOpenEnrollModal(selectedCourseForStudents)}
                      className="mt-4 h-8 gap-1.5 text-xs bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white shadow-md shadow-blue-500/20"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      Enroll Student Now
                    </Button>
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-slate-200 rounded-lg">
                    <Table>
                      <TableHeader className="bg-slate-50">
                        <TableRow>
                          <TableHead className="w-12">Avatar</TableHead>
                          <TableHead>Student Code</TableHead>
                          <TableHead>Student Full Name</TableHead>
                          <TableHead>Contact Details</TableHead>
                          <TableHead>Learning Mode</TableHead>
                          <TableHead>Enrolled Date</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Action</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredEnrolledStudents.map((enrollment, idx) => (
                          <TableRow key={enrollment.enrollmentId || `enr-${idx}`} className="hover:bg-slate-50/75">
                            <TableCell>
                              <div className="h-8 w-8 rounded-full overflow-hidden bg-blue-100 flex items-center justify-center text-blue-900 font-bold text-xs shrink-0 border border-blue-200">
                                {enrollment.student.profileImage ? (
                                  <img
                                    src={enrollment.student.profileImage}
                                    alt={enrollment.student.firstName}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  `${enrollment.student.firstName?.[0] || 'S'}${enrollment.student.lastName?.[0] || ''}`
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="font-mono text-xs font-bold text-blue-900">
                              {enrollment.student.userCode}
                            </TableCell>
                            <TableCell>
                              <span className="text-xs font-semibold text-slate-900">
                                {enrollment.student.firstName} {enrollment.student.lastName}
                              </span>
                            </TableCell>
                            <TableCell>
                              <div className="text-[11px] text-slate-600 space-y-0.5">
                                <div className="flex items-center gap-1">
                                  <Mail className="h-3 w-3 text-slate-400" />
                                  <span>{enrollment.student.email}</span>
                                </div>
                                {enrollment.student.phoneNumber && (
                                  <div className="flex items-center gap-1">
                                    <Phone className="h-3 w-3 text-slate-400" />
                                    <span>{enrollment.student.phoneNumber}</span>
                                  </div>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <span
                                className={`inline-flex rounded-md px-2 py-0.5 text-[10px] font-semibold border ${
                                  enrollment.learningMode === 'physical'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : enrollment.learningMode === 'online'
                                    ? 'bg-purple-50 text-purple-700 border-purple-200'
                                    : 'bg-blue-50 text-blue-700 border-blue-200'
                                }`}
                              >
                                {enrollment.learningMode === 'physical'
                                  ? 'Physical Classroom'
                                  : enrollment.learningMode === 'online'
                                  ? 'Online Virtual'
                                  : 'Hybrid'}
                              </span>
                            </TableCell>
                            <TableCell className="text-xs text-slate-500">
                              {new Date(enrollment.enrolledAt).toLocaleDateString('en-GB')}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={enrollment.status === 'active' ? 'success' : 'secondary'}
                                className="text-[10px]"
                              >
                                {enrollment.status.toUpperCase()}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              {enrollment.status === 'active' && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setEnrollmentToCancel(enrollment)}
                                  className="h-7 text-[11px] text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
                                >
                                  <UserX className="h-3.5 w-3.5 mr-1" />
                                  Unenroll
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="border-t border-slate-200 bg-slate-50 px-6 py-3 flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  Showing {filteredEnrolledStudents.length} of {enrolledStudents.length} student record(s)
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsStudentsModalOpen(false)}
                  className="text-xs"
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* ENROLL STUDENT MODAL                                 */}
        {/* ==================================================== */}
        {isEnrollModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
            <div className="relative w-full max-w-lg rounded-xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-8">
              <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
                <div className="flex items-center gap-2">
                  <UserPlus className="h-5 w-5 text-blue-900" />
                  <h3 className="text-sm font-bold text-slate-900">Enroll Student to Course</h3>
                </div>
                <button
                  onClick={() => setIsEnrollModalOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSubmitEnrollment} className="p-6 space-y-4">
                {enrollError && <ErrorMessage message={enrollError} />}

                {/* Course Selection */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Select Course <span className="text-red-500">*</span>
                  </label>
                  <Select
                    value={enrollCourseId}
                    onChange={(e) => setEnrollCourseId(e.target.value)}
                    className="text-xs"
                    required
                  >
                    <option value="">-- Choose Course --</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} - {c.title} ({c.deliveryMode})
                      </option>
                    ))}
                  </Select>
                </div>

                {/* Student Selection with Search Filter */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Select Student <span className="text-red-500">*</span>
                  </label>
                  <div className="mb-2">
                    <Input
                      type="text"
                      placeholder="Search registered students by name or STU code..."
                      value={studentSearchInput}
                      onChange={(e) => setStudentSearchInput(e.target.value)}
                      className="text-xs h-8"
                    />
                  </div>
                  <Select
                    value={selectedStudentId}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                    className="text-xs"
                    required
                  >
                    <option value="">-- Choose Registered Student ({filteredAvailableStudents.length} available) --</option>
                    {filteredAvailableStudents.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.userCode || 'STU'} &bull; {s.firstName} {s.lastName} ({s.email})
                      </option>
                    ))}
                  </Select>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Students must be registered in the system before they can be enrolled into courses.
                  </p>
                </div>

                {/* Learning Mode */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Learning Mode <span className="text-red-500">*</span>
                  </label>
                  <Select
                    value={enrollLearningMode}
                    onChange={(e) => setEnrollLearningMode(e.target.value as StudentEnrollmentLearningMode)}
                    className="text-xs"
                  >
                    <option value="hybrid">Hybrid (Physical Classes & Online Resources)</option>
                    <option value="physical">Physical Classroom Only</option>
                    <option value="online">Online Virtual Only</option>
                  </Select>
                </div>

                {/* Notes (Optional) */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Enrollment Notes (Optional)
                  </label>
                  <Input
                    type="text"
                    placeholder="e.g. Branch allocation, special batch remarks, fee concession..."
                    value={enrollNotes}
                    onChange={(e) => setEnrollNotes(e.target.value)}
                    className="text-xs"
                    maxLength={500}
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsEnrollModalOpen(false)}
                    className="text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={enrollLoading}
                    className="text-xs bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white shadow-md shadow-blue-500/20"
                  >
                    {enrollLoading ? 'Enrolling...' : 'Confirm Enrollment'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* CANCEL ENROLLMENT CONFIRMATION MODAL                 */}
        {/* ==================================================== */}
        {enrollmentToCancel && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
            <div className="relative w-full max-w-md rounded-xl bg-white shadow-2xl border border-slate-200 p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100 text-red-600">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Unenroll Student</h3>
                  <p className="text-xs text-slate-500">
                    Are you sure you want to unenroll this student?
                  </p>
                </div>
              </div>

              <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs space-y-1">
                <p>
                  <strong className="text-slate-700">Student:</strong>{' '}
                  {enrollmentToCancel.student.firstName} {enrollmentToCancel.student.lastName} (
                  {enrollmentToCancel.student.userCode})
                </p>
                <p>
                  <strong className="text-slate-700">Course:</strong>{' '}
                  {selectedCourseForStudents?.code} - {selectedCourseForStudents?.title}
                </p>
              </div>

              <p className="text-xs text-slate-500">
                This will set the student's enrollment status to cancelled. The student will lose access to course materials until re-enrolled.
              </p>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEnrollmentToCancel(null)}
                  className="text-xs"
                >
                  Keep Enrolled
                </Button>
                <Button
                  type="button"
                  disabled={cancelLoading}
                  onClick={handleCancelEnrollment}
                  className="text-xs bg-red-600 hover:bg-red-700 text-white"
                >
                  {cancelLoading ? 'Cancelling...' : 'Confirm Unenroll'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </DashboardLayout>
    </ProtectedRoute>
  );
}
