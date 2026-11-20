'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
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
import { coursesApi, UpdateCoursePayload } from '@/services/courses';
import { enrollmentsApi } from '@/services/enrollments';
import { Course, CourseAssignment, TeacherUser, CourseStatus, CourseLevel, DeliveryMode, EnrolledStudentItem, StudentEnrollmentLearningMode, User } from '@/types';
import { formatLKR } from '@/lib/utils';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  UserPlus,
  Users,
  CheckCircle,
  X,
  Trash2,
  Edit,
  History,
  AlertTriangle,
  UserX,
  Search,
  GraduationCap,
  Mail,
  Phone,
  Layers,
} from 'lucide-react';
import { ErrorMessage } from '@/components/common/error-message';
import { LoadingIndicator } from '@/components/common/loading-indicator';
import { CourseThumbnailUploader } from '@/components/common/course-thumbnail-uploader';
import { usersApi } from '@/services/users';

export default function AdminCourseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const courseId = params.id as string;

  const [course, setCourse] = useState<Course | null>(null);
  const [activeTeachers, setActiveTeachers] = useState<CourseAssignment[]>([]);
  const [historyTeachers, setHistoryTeachers] = useState<CourseAssignment[]>([]);
  const [allRegisteredTeachers, setAllRegisteredTeachers] = useState<TeacherUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Modals & Panels
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [teacherToRemove, setTeacherToRemove] = useState<CourseAssignment | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  // Assign Form state
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [assignNotes, setAssignNotes] = useState('');
  const [teacherSearch, setTeacherSearch] = useState('');
  const [assignLoading, setAssignLoading] = useState(false);

  // Edit Form state
  const [editForm, setEditForm] = useState<UpdateCoursePayload>({});
  const [editLoading, setEditLoading] = useState(false);

  // Enrolled Students state
  const [enrolledStudents, setEnrolledStudents] = useState<EnrolledStudentItem[]>([]);
  const [enrolledLoading, setEnrolledLoading] = useState(false);
  const [enrolledError, setEnrolledError] = useState<string | null>(null);
  const [enrolledSearch, setEnrolledSearch] = useState('');

  // Enroll Student Modal state
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false);
  const [availableStudents, setAvailableStudents] = useState<User[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [enrollLearningMode, setEnrollLearningMode] = useState<StudentEnrollmentLearningMode>('hybrid');
  const [enrollNotes, setEnrollNotes] = useState('');
  const [studentSearchInput, setStudentSearchInput] = useState('');
  const [enrollLoading, setEnrollLoading] = useState(false);
  const [enrollError, setEnrollError] = useState<string | null>(null);

  // Cancel Enrollment modal
  const [enrollmentToCancel, setEnrollmentToCancel] = useState<EnrolledStudentItem | null>(null);
  const [cancelLoading, setCancelLoading] = useState(false);

  const fetchEnrolledStudents = useCallback(async () => {
    setEnrolledLoading(true);
    setEnrolledError(null);
    try {
      const res = await enrollmentsApi.getCourseEnrolledStudents(courseId);
      setEnrolledStudents(res.data?.enrollments || []);
    } catch (err: any) {
      setEnrolledError(err.message || 'Failed to fetch enrolled students');
    } finally {
      setEnrolledLoading(false);
    }
  }, [courseId]);

  const fetchCourseData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [courseRes, teachersRes, historyRes] = await Promise.all([
        coursesApi.getCourseById(courseId),
        coursesApi.getCourseTeachers(courseId, false),
        coursesApi.getCourseTeachers(courseId, true),
      ]);

      setCourse(courseRes.data);
      setActiveTeachers(teachersRes.data || []);
      setHistoryTeachers(historyRes.data || []);

      const firstActiveTeacherId =
        (courseRes.data.teacherId
          ? typeof courseRes.data.teacherId === 'object'
            ? (courseRes.data.teacherId as any).id || (courseRes.data.teacherId as any)._id
            : courseRes.data.teacherId
          : '') ||
        courseRes.data.assignedTeacher?.id ||
        (teachersRes.data?.[0]?.teacherId
          ? typeof teachersRes.data[0].teacherId === 'object'
            ? (teachersRes.data[0].teacherId as any).id || (teachersRes.data[0].teacherId as any)._id
            : teachersRes.data[0].teacherId
          : '');

      setEditForm({
        title: courseRes.data.title,
        code: courseRes.data.code,
        description: courseRes.data.description,
        thumbnailUrl: courseRes.data.thumbnailUrl,
        deliveryMode: courseRes.data.deliveryMode,
        feeLKR: courseRes.data.feeLKR,
        status: courseRes.data.status,
        teacherId: firstActiveTeacherId || '',
      });
    } catch (err: any) {
      setError(err.message || 'Failed to load course details');
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  const loadAllTeachers = useCallback(async () => {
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
      setAllRegisteredTeachers(teacherList);
    } catch {
      setAllRegisteredTeachers([]);
    }
  }, []);

  useEffect(() => {
    fetchCourseData();
    loadAllTeachers();
    fetchEnrolledStudents();
  }, [fetchCourseData, loadAllTeachers, fetchEnrolledStudents]);

  const handleOpenEnrollModal = async () => {
    setIsEnrollModalOpen(true);
    setSelectedStudentId('');
    setEnrollLearningMode('hybrid');
    setEnrollNotes('');
    setStudentSearchInput('');
    setEnrollError(null);
    try {
      const res = await usersApi.getUsers({ role: 'STUDENT', limit: 100 });
      setAvailableStudents(res.data || []);
    } catch {
      setAvailableStudents([]);
    }
  };

  const handleEnrollStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnrollError(null);
    if (!selectedStudentId) {
      setEnrollError('Please select a registered student to enroll');
      return;
    }
    setEnrollLoading(true);
    try {
      await enrollmentsApi.enrollStudent({
        courseId,
        userId: selectedStudentId,
        learningMode: enrollLearningMode,
        notes: enrollNotes.trim() || undefined,
      });
      setSuccessMessage('Student enrolled successfully into this course');
      setTimeout(() => setSuccessMessage(null), 3500);
      setIsEnrollModalOpen(false);
      await fetchEnrolledStudents();
    } catch (err: any) {
      setEnrollError(err.message || 'Failed to enroll student');
    } finally {
      setEnrollLoading(false);
    }
  };

  const handleCancelEnrollment = async () => {
    if (!enrollmentToCancel) return;
    setCancelLoading(true);
    try {
      await enrollmentsApi.cancelEnrollment(enrollmentToCancel.enrollmentId);
      setSuccessMessage(`Enrollment cancelled for ${enrollmentToCancel.student.firstName} ${enrollmentToCancel.student.lastName}`);
      setTimeout(() => setSuccessMessage(null), 3500);
      setEnrollmentToCancel(null);
      await fetchEnrolledStudents();
    } catch (err: any) {
      setError(err.message || 'Failed to cancel enrollment');
    } finally {
      setCancelLoading(false);
    }
  };

  // Load available teachers when opening assign modal
  const openAssignModal = async () => {
    setIsAssignModalOpen(true);
    setSelectedTeacherId('');
    setAssignNotes('');
    setTeacherSearch('');
    await loadAllTeachers();
  };

  const handleAssignTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeacherId) {
      setError('Please select a teacher to assign');
      return;
    }

    setAssignLoading(true);
    setError(null);
    try {
      await coursesApi.assignTeacher(courseId, selectedTeacherId, assignNotes);
      setSuccessMessage('Teacher assigned to course successfully');
      setTimeout(() => setSuccessMessage(null), 3500);
      setIsAssignModalOpen(false);
      fetchCourseData();
    } catch (err: any) {
      setError(err.message || 'Failed to assign teacher to this course');
    } finally {
      setAssignLoading(false);
    }
  };

  const handleRemoveTeacher = async () => {
    if (!teacherToRemove) return;
    const teacherId =
      typeof teacherToRemove.teacherId === 'object'
        ? (teacherToRemove.teacherId as any).id || (teacherToRemove.teacherId as any)._id
        : teacherToRemove.teacherId;

    try {
      await coursesApi.removeTeacher(courseId, teacherId);
      setSuccessMessage('Teacher assignment removed successfully');
      setTimeout(() => setSuccessMessage(null), 3500);
      setTeacherToRemove(null);
      await fetchCourseData();
    } catch (err: any) {
      setError(err.message || 'Failed to remove teacher from course');
    }
  };

  const handleStatusChange = async (newStatus: CourseStatus) => {
    try {
      await coursesApi.updateCourseStatus(courseId, newStatus);
      setSuccessMessage(`Course status changed to ${newStatus}`);
      setTimeout(() => setSuccessMessage(null), 3500);
      await fetchCourseData();
    } catch (err: any) {
      setError(err.message || 'Failed to update course status');
    }
  };

  const handleUpdateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!editForm.title?.trim() || editForm.title.trim().length < 3) {
      setError('Course title must be at least 3 characters long.');
      return;
    }
    if (!editForm.description?.trim() || editForm.description.trim().length < 5) {
      setError('Course description must be at least 5 characters long.');
      return;
    }
    if (editForm.feeLKR !== undefined && editForm.feeLKR < 0) {
      setError('Tuition fee cannot be negative.');
      return;
    }

    setEditLoading(true);
    try {
      await coursesApi.updateCourse(courseId, editForm);
      setSuccessMessage('Course details updated successfully');
      setTimeout(() => setSuccessMessage(null), 3500);
      setIsEditModalOpen(false);
      await fetchCourseData();
    } catch (err: any) {
      setError(err.message || 'Failed to update course details. Please review your inputs.');
    } finally {
      setEditLoading(false);
    }
  };

  const handleDeleteCourse = async () => {
    try {
      await coursesApi.deleteCourse(courseId);
      router.push('/admin/courses');
    } catch (err: any) {
      setError(err.message || 'Failed to delete course');
      setIsDeleteModalOpen(false);
    }
  };

  const getStatusBadge = (status: CourseStatus) => {
    switch (status) {
      case 'ACTIVE':
        return <Badge variant="success">ACTIVE (Published)</Badge>;
      case 'DRAFT':
        return <Badge variant="warning">DRAFT (Unpublished)</Badge>;
      case 'INACTIVE':
        return <Badge variant="secondary">INACTIVE</Badge>;
      case 'ARCHIVED':
        return <Badge variant="outline">ARCHIVED</Badge>;
      default:
        return <Badge variant="default">{status}</Badge>;
    }
  };

  const filteredTeachersForSelect = allRegisteredTeachers.filter((t) => {
    const tId = (t.id || (t as any)._id || '').toString();
    // Exclude teachers who are already actively assigned
    const alreadyAssigned = activeTeachers.some((a) => {
      const aId = typeof a.teacherId === 'object'
        ? ((a.teacherId as any).id || (a.teacherId as any)._id || '').toString()
        : (a.teacherId || '').toString();
      return aId && tId && aId === tId;
    });
    if (alreadyAssigned) return false;

    // Only allow ACTIVE teachers to be assigned
    if (t.status && t.status !== 'ACTIVE') return false;

    if (!teacherSearch.trim()) return true;
    const term = teacherSearch.toLowerCase();
    return (
      t.firstName?.toLowerCase().includes(term) ||
      t.lastName?.toLowerCase().includes(term) ||
      t.email?.toLowerCase().includes(term) ||
      t.userCode?.toLowerCase().includes(term)
    );
  });

  if (loading) {
    return (
      <ProtectedRoute allowedRoles={['ADMIN']}>
        <DashboardLayout
          currentRole="ADMIN"
          title="Course Details"
          breadcrumbs={[
            { label: 'Admin Dashboard', href: '/admin/dashboard' },
            { label: 'Courses', href: '/admin/courses' },
            { label: 'Details' },
          ]}
        >
          <div className="py-24">
            <LoadingIndicator message="Loading course and faculty assignments..." />
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  if (!course) {
    return (
      <ProtectedRoute allowedRoles={['ADMIN']}>
        <DashboardLayout
          currentRole="ADMIN"
          title="Course Not Found"
          breadcrumbs={[
            { label: 'Admin Dashboard', href: '/admin/dashboard' },
            { label: 'Courses', href: '/admin/courses' },
            { label: 'Not Found' },
          ]}
        >
          <div className="space-y-4">
            <Link href="/admin/courses">
              <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                <ArrowLeft className="h-4 w-4" />
                Back to Courses
              </Button>
            </Link>
            <ErrorMessage message="The requested course could not be located." />
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute allowedRoles={['ADMIN']}>
      <DashboardLayout
        currentRole="ADMIN"
        title={`${course.code} - ${course.title}`}
        subtitle={`Academic Course details, syllabus metadata, and faculty instructor assignments.`}
        breadcrumbs={[
          { label: 'Admin Dashboard', href: '/admin/dashboard' },
          { label: 'Courses', href: '/admin/courses' },
          { label: course.code },
        ]}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/admin/courses/${courseId}/content`}>
              <Button className="h-9 gap-1.5 text-xs bg-indigo-700 hover:bg-indigo-800 text-white font-semibold shadow-xs">
                <Layers className="h-3.5 w-3.5" />
                Course Content & Zoom
              </Button>
            </Link>

            <Select
              value={course.status}
              onChange={(e) => handleStatusChange(e.target.value as CourseStatus)}
              className="h-9 w-36 text-xs font-semibold"
            >
              <option value="DRAFT">Status: DRAFT</option>
              <option value="ACTIVE">Status: ACTIVE</option>
              <option value="INACTIVE">Status: INACTIVE</option>
              <option value="ARCHIVED">Status: ARCHIVED</option>
            </Select>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditModalOpen(true)}
              className="h-9 gap-1.5 text-xs border-slate-200 text-slate-700"
            >
              <Edit className="h-3.5 w-3.5" />
              Edit Course
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsDeleteModalOpen(true)}
              className="h-9 gap-1.5 text-xs border-red-200 text-red-600 hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
          </div>
        }
      >
        <div className="space-y-6">

          {successMessage && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-800 flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-emerald-600" />
              <span>{successMessage}</span>
            </div>
          )}

          {error && <ErrorMessage message={error} />}

          {/* Quick Access to Course Content & Zoom Classes */}
          <Card className="border-indigo-100 bg-gradient-to-br from-indigo-50/70 via-white to-blue-50/50 shadow-xs overflow-hidden">
            <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="h-10 w-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                  <Layers className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    Course Curriculum, Materials & Zoom Classes
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-full">
                      Admin Access
                    </span>
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    View, organize, and edit weekly curriculum modules, upload lecture PDFs, attach external resources, and create live Zoom classes just like a faculty teacher.
                  </p>
                </div>
              </div>
              <div className="shrink-0">
                <Link href={`/admin/courses/${courseId}/content`}>
                  <Button className="h-9 gap-2 text-xs bg-indigo-700 hover:bg-indigo-800 text-white font-bold px-4 shadow-sm">
                    <Layers className="h-4 w-4" />
                    <span>Open Content Manager</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* Main Course Hero Card */}
          <Card className="border-slate-200 shadow-sm overflow-hidden">
            {course.thumbnailUrl && (
              <div className="border-b border-slate-100 max-h-72 w-full overflow-hidden bg-slate-950 flex items-center justify-center">
                <img
                  src={course.thumbnailUrl}
                  alt={course.title}
                  className="w-full h-full object-cover max-h-72"
                />
              </div>
            )}
            <div className="border-b border-slate-100 bg-gradient-to-r from-blue-900 to-indigo-900 px-6 py-6 text-white">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="rounded bg-white/20 px-2.5 py-0.5 font-mono text-xs font-bold tracking-wider text-white">
                      {course.code}
                    </span>
                    <span className="rounded-full bg-blue-700/60 px-2.5 py-0.5 text-xs font-medium text-blue-100">
                      {course.deliveryMode === 'ONLINE' ? 'Online Virtual' : 'Physical Classroom'}
                    </span>
                  </div>
                  <h1 className="text-2xl font-bold tracking-tight text-white">{course.title}</h1>
                  <p className="mt-1 text-xs text-blue-200">
                    Created on {new Date(course.createdAt).toLocaleDateString('en-GB')}
                  </p>
                </div>
                <div className="flex sm:flex-col items-end justify-between sm:justify-center">
                  <div className="text-right">
                    <p className="text-xs text-blue-200 uppercase tracking-wider">Tuition Fee</p>
                    <p className="text-2xl font-bold text-white font-mono">
                      {course.feeLKR ? formatLKR(course.feeLKR) : 'Free / Included'}
                    </p>
                  </div>
                  <div className="mt-2">{getStatusBadge(course.status)}</div>
                </div>
              </div>
            </div>

            <CardContent className="p-6">
              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                <div className="md:col-span-2 space-y-4">
                  <div>
                    <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Course Description & Scope
                    </h3>
                    <p className="mt-2 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                      {course.description}
                    </p>
                  </div>
                </div>

                <div className="space-y-4 rounded-lg bg-slate-50 p-4 border border-slate-100 text-xs">
                  <h3 className="font-semibold text-slate-900 uppercase tracking-wider">
                    Course Metadata
                  </h3>
                  <div className="space-y-2.5">
                    <div className="flex justify-between border-b border-slate-200 pb-2">
                      <span className="text-slate-500">Delivery Mode</span>
                      <span className="font-semibold text-slate-900">
                        {course.deliveryMode === 'ONLINE' ? 'Online Virtual' : 'Physical Classroom'}
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-slate-200 pb-2">
                      <span className="text-slate-500">Tuition Fee</span>
                      <span className="font-bold text-blue-900 font-mono">
                        {course.feeLKR ? formatLKR(course.feeLKR) : 'Free / Included'}
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-slate-200 pb-2">
                      <span className="text-slate-500">Assigned Faculty</span>
                      <span className="font-semibold text-indigo-700">
                        {course.assignedTeacher
                          ? `${course.assignedTeacher.firstName} ${course.assignedTeacher.lastName}`
                          : activeTeachers.length > 0
                          ? typeof activeTeachers[0].teacherId === 'object'
                            ? `${activeTeachers[0].teacherId.firstName} ${activeTeachers[0].teacherId.lastName}`
                            : 'Assigned'
                          : 'None'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Last Updated</span>
                      <span className="font-medium text-slate-900">
                        {new Date(course.updatedAt).toLocaleDateString('en-GB')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Teacher Faculty Assignment Section */}
          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="border-b border-slate-100 bg-slate-50/50 pb-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <Users className="h-5 w-5 text-indigo-700" />
                    <CardTitle className="text-base font-semibold text-slate-900">
                      Assigned Faculty Teachers ({activeTeachers.length})
                    </CardTitle>
                  </div>
                  <CardDescription>
                    Assign certified instructors to teach, supervise, and conduct sessions for this course.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowHistory(!showHistory)}
                    className="h-8 gap-1 text-xs border-slate-200 text-slate-700"
                  >
                    <History className="h-3.5 w-3.5" />
                    {showHistory ? 'Hide History' : 'Assignment History'}
                  </Button>
                  <Button
                    size="sm"
                    onClick={openAssignModal}
                    className="h-8 gap-1.5 text-xs bg-blue-900 hover:bg-blue-800 text-white"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Assign Teacher
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {activeTeachers.length === 0 ? (
                <div className="py-12 text-center">
                  <Users className="mx-auto h-10 w-10 text-slate-300" />
                  <h3 className="mt-2 text-sm font-semibold text-slate-900">No teachers assigned yet</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Assign a registered faculty teacher to activate instruction for this course.
                  </p>
                  <Button
                    size="sm"
                    onClick={openAssignModal}
                    className="mt-4 h-8 gap-1.5 text-xs bg-blue-900 hover:bg-blue-800 text-white"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Assign Teacher
                  </Button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Teacher ID</TableHead>
                        <TableHead>Faculty Name</TableHead>
                        <TableHead>Contact Information</TableHead>
                        <TableHead>Assigned Date</TableHead>
                        <TableHead>Assigned By</TableHead>
                        <TableHead>Notes</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {activeTeachers.map((assignment, idx) => {
                        const teacher =
                          typeof assignment.teacherId === 'object'
                            ? assignment.teacherId
                            : null;
                        const assignedBy =
                          typeof assignment.assignedBy === 'object'
                            ? assignment.assignedBy
                            : null;

                        return (
                          <TableRow key={assignment.id || (assignment as any)._id || `act-t-${idx}`} className="hover:bg-slate-50/75">
                            <TableCell className="font-mono text-xs font-bold text-indigo-900">
                              {teacher?.userCode || 'TCH-0000'}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-blue-900 text-xs font-bold">
                                  {teacher
                                    ? `${teacher.firstName[0]}${teacher.lastName[0]}`
                                    : 'T'}
                                </div>
                                <div>
                                  <p className="font-medium text-xs text-slate-900">
                                    {teacher
                                      ? `${teacher.firstName} ${teacher.lastName}`
                                      : 'Unknown'}
                                  </p>
                                  <Badge variant="success" className="text-[10px] py-0 px-1.5 mt-0.5">
                                    {teacher?.status || 'ACTIVE'}
                                  </Badge>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="text-xs text-slate-600">
                              <p>{teacher?.email}</p>
                              <p className="text-[11px] text-slate-400">{teacher?.phoneNumber}</p>
                            </TableCell>
                            <TableCell className="text-xs text-slate-600">
                              {new Date(assignment.assignedAt).toLocaleDateString('en-GB')}
                            </TableCell>
                            <TableCell className="text-xs text-slate-500 font-medium">
                              {assignedBy
                                ? `${assignedBy.firstName} ${assignedBy.lastName}`
                                : 'Administration'}
                            </TableCell>
                            <TableCell className="text-xs text-slate-500 max-w-xs truncate">
                              {assignment.notes || '—'}
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setTeacherToRemove(assignment)}
                                className="h-7 gap-1 px-2 text-xs border-red-200 text-red-600 hover:bg-red-50"
                              >
                                <UserX className="h-3 w-3" />
                                Remove
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}

              {/* Assignment History Section */}
              {showHistory && (
                <div className="border-t border-slate-200 bg-slate-50/75 p-6 space-y-4">
                  <div className="flex items-center gap-2">
                    <History className="h-4 w-4 text-slate-600" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Assignment Audit History (Including Removed)
                    </h4>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-xs">Faculty Teacher</TableHead>
                          <TableHead className="text-xs">Status</TableHead>
                          <TableHead className="text-xs">Assigned At</TableHead>
                          <TableHead className="text-xs">Assigned By</TableHead>
                          <TableHead className="text-xs">Removed At</TableHead>
                          <TableHead className="text-xs">Removed By</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {historyTeachers.map((h, idx) => {
                          const t = typeof h.teacherId === 'object' ? h.teacherId : null;
                          const aBy = typeof h.assignedBy === 'object' ? h.assignedBy : null;
                          const rBy = typeof h.removedBy === 'object' ? h.removedBy : null;

                          return (
                            <TableRow key={h.id || (h as any)._id || `hist-t-${idx}`}>
                              <TableCell className="text-xs font-medium text-slate-900">
                                {t ? `${t.firstName} ${t.lastName} (${t.userCode})` : 'Teacher'}
                              </TableCell>
                              <TableCell>
                                <Badge
                                  variant={h.status === 'ACTIVE' ? 'success' : 'secondary'}
                                  className="text-[10px]"
                                >
                                  {h.status}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-xs text-slate-600">
                                {new Date(h.assignedAt).toLocaleDateString('en-GB')}
                              </TableCell>
                              <TableCell className="text-xs text-slate-500">
                                {aBy ? `${aBy.firstName} ${aBy.lastName}` : 'Admin'}
                              </TableCell>
                              <TableCell className="text-xs text-slate-600">
                                {h.removedAt ? new Date(h.removedAt).toLocaleDateString('en-GB') : '—'}
                              </TableCell>
                              <TableCell className="text-xs text-slate-500">
                                {rBy ? `${rBy.firstName} ${rBy.lastName}` : '—'}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Enrolled Students Card */}
          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="border-b border-slate-100 bg-slate-50/50 pb-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-100 text-blue-900">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base font-semibold text-slate-900">
                      Enrolled Students Class Roster
                    </CardTitle>
                    <CardDescription>
                      {enrolledStudents.filter((e) => e.status === 'active').length} active student enrollment(s) in this course
                    </CardDescription>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                    <Input
                      type="text"
                      placeholder="Search enrolled students..."
                      value={enrolledSearch}
                      onChange={(e) => setEnrolledSearch(e.target.value)}
                      className="h-8 pl-8 text-xs w-48 sm:w-56"
                    />
                  </div>
                  <Button
                    size="sm"
                    onClick={handleOpenEnrollModal}
                    className="h-8 gap-1.5 text-xs bg-blue-900 hover:bg-blue-800 text-white"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Enroll Student
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {enrolledError && (
                <div className="p-4">
                  <ErrorMessage message={enrolledError} />
                </div>
              )}

              {enrolledLoading ? (
                <div className="py-12">
                  <LoadingIndicator message="Loading enrolled student roster..." />
                </div>
              ) : enrolledStudents.length === 0 ? (
                <div className="py-12 text-center">
                  <GraduationCap className="mx-auto h-10 w-10 text-slate-300" />
                  <h3 className="mt-2 text-sm font-semibold text-slate-900">No students enrolled yet</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Click "Enroll Student" to register a student into this course.
                  </p>
                  <Button
                    size="sm"
                    onClick={handleOpenEnrollModal}
                    className="mt-4 h-8 gap-1.5 text-xs bg-blue-900 hover:bg-blue-800 text-white"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Enroll Student
                  </Button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">Avatar</TableHead>
                        <TableHead>Student Code</TableHead>
                        <TableHead>Student Full Name</TableHead>
                        <TableHead>Contact Information</TableHead>
                        <TableHead>Learning Mode</TableHead>
                        <TableHead>Enrolled Date</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {enrolledStudents
                        .filter((e) => {
                          if (!enrolledSearch.trim()) return true;
                          const q = enrolledSearch.toLowerCase();
                          const fullName = `${e.student.firstName} ${e.student.lastName}`.toLowerCase();
                          const code = (e.student.userCode || '').toLowerCase();
                          const email = (e.student.email || '').toLowerCase();
                          return fullName.includes(q) || code.includes(q) || email.includes(q);
                        })
                        .map((enrollment, idx) => (
                          <TableRow key={enrollment.enrollmentId || `adm-enr-${idx}`} className="hover:bg-slate-50/75">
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
                                  ? 'Physical'
                                  : enrollment.learningMode === 'online'
                                  ? 'Online'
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
            </CardContent>
          </Card>

          {/* Modal: Assign Teacher */}
          {isAssignModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
              <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <UserPlus className="h-5 w-5 text-blue-900" />
                    <h3 className="text-base font-semibold text-slate-900">
                      Assign Faculty Teacher to {course.code}
                    </h3>
                  </div>
                  <button
                    onClick={() => setIsAssignModalOpen(false)}
                    className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <form onSubmit={handleAssignTeacher} className="space-y-4">
                  {/* Search faculty */}
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-700">Filter Teachers</label>
                    <div className="relative">
                      <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <Input
                        type="text"
                        placeholder="Search by name, email or code..."
                        value={teacherSearch}
                        onChange={(e) => setTeacherSearch(e.target.value)}
                        className="pl-9 h-9 text-xs"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">
                      Select Registered Faculty Teacher <span className="text-red-500">*</span>
                    </label>
                    <Select
                      value={selectedTeacherId}
                      onChange={(e) => setSelectedTeacherId(e.target.value)}
                      required
                    >
                      <option value="">-- Choose an active teacher --</option>
                      {filteredTeachersForSelect.map((t, idx) => (
                        <option key={t.id || (t as any)._id || `t-sel-${idx}`} value={t.id || (t as any)._id}>
                          {t.userCode ? `[${t.userCode}] ` : ''}
                          {t.firstName} {t.lastName} ({t.email})
                        </option>
                      ))}
                    </Select>
                    {filteredTeachersForSelect.length === 0 && (
                      <p className="text-[11px] text-amber-600">
                        No available teachers found matching search.
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">
                      Assignment Notes (Optional)
                    </label>
                    <textarea
                      rows={2}
                      placeholder="e.g. Primary instructor for Saturday physical batches"
                      value={assignNotes}
                      onChange={(e) => setAssignNotes(e.target.value)}
                      className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-900 focus:outline-none focus:ring-1 focus:ring-blue-900"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsAssignModalOpen(false)}
                      className="text-xs"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={assignLoading || !selectedTeacherId}
                      className="bg-blue-900 hover:bg-blue-800 text-white text-xs"
                    >
                      {assignLoading ? 'Assigning...' : 'Confirm Assignment'}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Modal: Remove Teacher Confirmation */}
          {teacherToRemove && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
              <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
                <div className="flex items-center gap-3 text-red-600">
                  <div className="rounded-full bg-red-100 p-2">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Remove Teacher Assignment
                  </h3>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  Are you sure you want to remove{' '}
                  <span className="font-semibold text-slate-900">
                    {typeof teacherToRemove.teacherId === 'object'
                      ? `${teacherToRemove.teacherId.firstName} ${teacherToRemove.teacherId.lastName}`
                      : 'this teacher'}
                  </span>{' '}
                  from teaching <span className="font-semibold text-blue-900">{course.title}</span>?
                  This action will archive the assignment record in the audit trail.
                </p>

                <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setTeacherToRemove(null)}
                    className="text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleRemoveTeacher}
                    className="bg-red-600 hover:bg-red-700 text-white text-xs"
                  >
                    Confirm Removal
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Modal: Edit Course Details */}
          {isEditModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 overflow-y-auto">
              <div className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white p-6 shadow-xl space-y-4 my-8">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="text-base font-semibold text-slate-900">Edit Course Information</h3>
                  <button
                    onClick={() => setIsEditModalOpen(false)}
                    className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <form onSubmit={handleUpdateCourse} className="space-y-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Course Title</label>
                      <Input
                        type="text"
                        value={editForm.title || ''}
                        onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                        required
                        className="text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Course Code</label>
                      <Input
                        type="text"
                        value={editForm.code || ''}
                        onChange={(e) => setEditForm({ ...editForm, code: e.target.value.toUpperCase() })}
                        required
                        className="uppercase font-mono text-xs"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Description</label>
                    <textarea
                      rows={3}
                      value={editForm.description || ''}
                      onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                      required
                      className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-900 focus:outline-none focus:ring-1 focus:ring-blue-900"
                    />
                  </div>

                  {/* Delivery Mode & Tuition Fee (LKR) */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Delivery Mode</label>
                      <Select
                        value={editForm.deliveryMode || 'PHYSICAL'}
                        onChange={(e) =>
                          setEditForm({ ...editForm, deliveryMode: e.target.value as DeliveryMode })
                        }
                        className="text-xs"
                      >
                        <option value="PHYSICAL">Physical Classroom</option>
                        <option value="ONLINE">Online Virtual</option>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Tuition Fee (LKR)</label>
                      <Input
                        type="number"
                        min="0"
                        value={editForm.feeLKR ?? ''}
                        onChange={(e) => setEditForm({ ...editForm, feeLKR: Number(e.target.value) })}
                        className="text-xs font-mono"
                      />
                    </div>
                  </div>

                  {/* Status & Assign Teacher */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Status</label>
                      <Select
                        value={editForm.status || 'DRAFT'}
                        onChange={(e) =>
                          setEditForm({ ...editForm, status: e.target.value as CourseStatus })
                        }
                        className="text-xs"
                      >
                        <option value="DRAFT">Draft</option>
                        <option value="ACTIVE">Active</option>
                        <option value="INACTIVE">Inactive</option>
                        <option value="ARCHIVED">Archived</option>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Assign Teacher</label>
                      <Select
                        value={editForm.teacherId || ''}
                        onChange={(e) => setEditForm({ ...editForm, teacherId: e.target.value })}
                        className="text-xs"
                      >
                        <option value="">-- No Teacher Assigned --</option>
                        {allRegisteredTeachers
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

                  {/* Course Thumbnail / Cover Image png (Optional) */}
                  <div className="pt-2">
                    <CourseThumbnailUploader
                      currentImage={editForm.thumbnailUrl}
                      onImageChange={(img) => setEditForm((prev) => ({ ...prev, thumbnailUrl: img }))}
                      disabled={editLoading}
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsEditModalOpen(false)}
                      className="text-xs"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={editLoading}
                      className="bg-blue-900 hover:bg-blue-800 text-white text-xs"
                    >
                      {editLoading ? 'Updating...' : 'Save Changes'}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Modal: Delete Confirmation */}
          {isDeleteModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
              <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
                <div className="flex items-center gap-3 text-red-600">
                  <div className="rounded-full bg-red-100 p-2">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">Delete Course</h3>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  Are you sure you want to delete{' '}
                  <span className="font-semibold text-slate-900">{course.title}</span>? This action
                  cannot be undone. If there are active teacher assignments, you must remove them first
                  or set the course to ARCHIVED.
                </p>

                <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsDeleteModalOpen(false)}
                    className="text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleDeleteCourse}
                    className="bg-red-600 hover:bg-red-700 text-white text-xs"
                  >
                    Delete Course
                  </Button>
                </div>
              </div>
            </div>
          )}
          {/* Modal: Enroll Student */}
          {isEnrollModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
              <div className="relative w-full max-w-lg rounded-xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-8">
                <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
                  <div className="flex items-center gap-2">
                    <UserPlus className="h-5 w-5 text-blue-900" />
                    <h3 className="text-sm font-bold text-slate-900">
                      Enroll Student into {course.code}
                    </h3>
                  </div>
                  <button
                    onClick={() => setIsEnrollModalOpen(false)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <form onSubmit={handleEnrollStudent} className="p-6 space-y-4">
                  {enrollError && <ErrorMessage message={enrollError} />}

                  {/* Student Search & Selection */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Select Student <span className="text-red-500">*</span>
                    </label>
                    <div className="mb-2">
                      <Input
                        type="text"
                        placeholder="Search students by name or code..."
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
                      <option value="">-- Choose Registered Student --</option>
                      {availableStudents
                        .filter((s) => {
                          if (!studentSearchInput.trim()) return true;
                          const q = studentSearchInput.toLowerCase();
                          const name = `${s.firstName} ${s.lastName}`.toLowerCase();
                          const code = (s.userCode || '').toLowerCase();
                          const email = (s.email || '').toLowerCase();
                          return name.includes(q) || code.includes(q) || email.includes(q);
                        })
                        .map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.userCode || 'STU'} &bull; {s.firstName} {s.lastName} ({s.email})
                          </option>
                        ))}
                    </Select>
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
                      <option value="hybrid">Hybrid (Physical & Online)</option>
                      <option value="physical">Physical Classroom Only</option>
                      <option value="online">Online Virtual Only</option>
                    </Select>
                  </div>

                  {/* Notes */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Enrollment Notes (Optional)
                    </label>
                    <Input
                      type="text"
                      placeholder="Remarks, scholarship, branch details..."
                      value={enrollNotes}
                      onChange={(e) => setEnrollNotes(e.target.value)}
                      className="text-xs"
                      maxLength={500}
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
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
                      className="bg-blue-900 hover:bg-blue-800 text-white text-xs"
                    >
                      {enrollLoading ? 'Enrolling...' : 'Confirm Enrollment'}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Modal: Cancel Enrollment Confirmation */}
          {enrollmentToCancel && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
              <div className="relative w-full max-w-md rounded-xl bg-white shadow-2xl border border-slate-200 p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100 text-red-600">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Cancel Student Enrollment</h3>
                    <p className="text-xs text-slate-500">
                      Are you sure you want to unenroll this student from {course.code}?
                    </p>
                  </div>
                </div>

                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs space-y-1">
                  <p>
                    <strong className="text-slate-700">Student:</strong>{' '}
                    {enrollmentToCancel.student.firstName} {enrollmentToCancel.student.lastName} (
                    {enrollmentToCancel.student.userCode})
                  </p>
                </div>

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
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
