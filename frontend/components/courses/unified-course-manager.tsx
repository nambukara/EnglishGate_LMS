'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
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
import { usersApi } from '@/services/users';
import {
  paymentsApi,
  PaymentRecord,
  PaymentMethodType,
  PaymentStatusType,
} from '@/services/payments';
import {
  attendanceService,
  CourseAttendanceSheetResponse,
  AttendanceStatus,
  AttendanceSessionType,
} from '@/services/attendance';
import {
  Course,
  CourseAssignment,
  TeacherUser,
  EnrolledStudentItem,
  StudentEnrollmentLearningMode,
  User,
} from '@/types';
import { CourseContentManager } from '@/components/courses/course-content-manager';
import { CourseThumbnailUploader } from '@/components/common/course-thumbnail-uploader';
import { ErrorMessage } from '@/components/common/error-message';
import { LoadingIndicator } from '@/components/common/loading-indicator';
import { formatLKR } from '@/lib/utils';
import {
  ArrowLeft,
  BookOpen,
  Layers,
  ClipboardCheck,
  CreditCard,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  Save,
  RefreshCw,
  Plus,
  UserPlus,
  Trash2,
  Edit,
  History,
  AlertTriangle,
  Search,
  ExternalLink,
  Receipt,
  Printer,
  Copy,
  Check,
  X,
  Building,
  Video,
  DollarSign,
  UserCheck,
  UserX,
  Banknote,
} from 'lucide-react';

export type UnifiedCourseTab = 'overview' | 'content' | 'attendance' | 'payments' | 'students';

export interface UnifiedCourseManagerProps {
  courseId: string;
  role: 'ADMIN' | 'CENTER_MANAGER';
  initialTab?: UnifiedCourseTab;
}

export function UnifiedCourseManager({
  courseId,
  role,
  initialTab,
}: UnifiedCourseManagerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlTab = searchParams?.get('tab') as UnifiedCourseTab | null;

  // Active Tab state
  const [activeTab, setActiveTab] = useState<UnifiedCourseTab>(
    urlTab || initialTab || 'overview'
  );

  useEffect(() => {
    if (urlTab && urlTab !== activeTab) {
      setActiveTab(urlTab);
    }
  }, [urlTab]);

  const handleTabChange = (tab: UnifiedCourseTab) => {
    setActiveTab(tab);
    const basePath = role === 'ADMIN' ? `/admin/courses/${courseId}` : `/center-manager/courses/${courseId}`;
    router.replace(`${basePath}?tab=${tab}`, { scroll: false });
  };

  // ==========================================
  // CORE COURSE STATE
  // ==========================================
  const [course, setCourse] = useState<Course | null>(null);
  const [activeTeachers, setActiveTeachers] = useState<CourseAssignment[]>([]);
  const [historyTeachers, setHistoryTeachers] = useState<CourseAssignment[]>([]);
  const [allRegisteredTeachers, setAllRegisteredTeachers] = useState<TeacherUser[]>([]);
  const [courseLoading, setCourseLoading] = useState(true);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [globalSuccess, setGlobalSuccess] = useState<string | null>(null);

  // Edit Course Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState<UpdateCoursePayload>({});
  const [editLoading, setEditLoading] = useState(false);

  // Assign Teacher Modal State (Admin)
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [assignNotes, setAssignNotes] = useState('');
  const [teacherSearch, setTeacherSearch] = useState('');
  const [assignLoading, setAssignLoading] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [teacherToRemove, setTeacherToRemove] = useState<CourseAssignment | null>(null);
  const [removeLoading, setRemoveLoading] = useState(false);

  // ==========================================
  // ENROLLED STUDENTS STATE
  // ==========================================
  const [enrolledStudents, setEnrolledStudents] = useState<EnrolledStudentItem[]>([]);
  const [enrolledLoading, setEnrolledLoading] = useState(false);
  const [enrolledError, setEnrolledError] = useState<string | null>(null);
  const [enrolledSearch, setEnrolledSearch] = useState('');

  // Enroll Student Modal State
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false);
  const [availableStudents, setAvailableStudents] = useState<User[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [enrollLearningMode, setEnrollLearningMode] = useState<StudentEnrollmentLearningMode>('hybrid');
  const [enrollNotes, setEnrollNotes] = useState('');
  const [studentSearchInput, setStudentSearchInput] = useState('');
  const [enrollLoading, setEnrollLoading] = useState(false);
  const [enrollError, setEnrollError] = useState<string | null>(null);

  // Unenroll Modal State
  const [enrollmentToCancel, setEnrollmentToCancel] = useState<EnrolledStudentItem | null>(null);
  const [cancelLoading, setCancelLoading] = useState(false);

  // ==========================================
  // ATTENDANCE MARKING STATE
  // ==========================================
  const [attendanceDate, setAttendanceDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [attendanceSessionType, setAttendanceSessionType] = useState<AttendanceSessionType>('PHYSICAL');
  const [attendanceSheet, setAttendanceSheet] = useState<CourseAttendanceSheetResponse | null>(null);
  const [attendanceRecords, setAttendanceRecords] = useState<
    Record<string, { status: AttendanceStatus; notes: string }>
  >({});
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [attendanceSaving, setAttendanceSaving] = useState(false);
  const [attendanceError, setAttendanceError] = useState<string | null>(null);
  const [attendanceSuccess, setAttendanceSuccess] = useState<string | null>(null);
  const [attendanceUnsaved, setAttendanceUnsaved] = useState(false);
  const [attendanceSearch, setAttendanceSearch] = useState('');

  // ==========================================
  // PAYMENTS & TUITION STATE
  // ==========================================
  const [coursePayments, setCoursePayments] = useState<PaymentRecord[]>([]);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [paymentsError, setPaymentsError] = useState<string | null>(null);
  const [paymentSearch, setPaymentSearch] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('');

  // Record Manual Payment Modal
  const [isRecordPaymentModalOpen, setIsRecordPaymentModalOpen] = useState(false);
  const [recordPaymentStudentId, setRecordPaymentStudentId] = useState('');
  const [recordPaymentAmount, setRecordPaymentAmount] = useState<number>(0);
  const [recordPaymentMethod, setRecordPaymentMethod] = useState<PaymentMethodType>('cash_at_center');
  const [recordPaymentBillingMonth, setRecordPaymentBillingMonth] = useState('');
  const [recordPaymentReceiptNumber, setRecordPaymentReceiptNumber] = useState('');
  const [recordPaymentStatus, setRecordPaymentStatus] = useState<PaymentStatusType>('verified');
  const [recordPaymentNotes, setRecordPaymentNotes] = useState('');
  const [recordPaymentLoading, setRecordPaymentLoading] = useState(false);
  const [recordPaymentError, setRecordPaymentError] = useState<string | null>(null);

  // Receipt Modal
  const [selectedReceiptPayment, setSelectedReceiptPayment] = useState<PaymentRecord | null>(null);
  const [copiedReceiptId, setCopiedReceiptId] = useState<string | null>(null);

  // Month list for billing
  const currentYear = new Date().getFullYear();
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const billingMonthsList: string[] = [];
  for (let m = 0; m < 12; m++) {
    billingMonthsList.push(`${monthNames[m]} ${currentYear}`);
  }
  const currentBillingMonth = `${monthNames[new Date().getMonth()]} ${currentYear}`;

  // ==========================================
  // FETCHERS
  // ==========================================

  // 1. Fetch Course & Teachers
  const fetchCourseData = useCallback(async () => {
    setCourseLoading(true);
    setGlobalError(null);
    try {
      const [courseRes, teachersRes, historyRes] = await Promise.all([
        coursesApi.getCourseById(courseId),
        coursesApi.getCourseTeachers(courseId, false),
        coursesApi.getCourseTeachers(courseId, true),
      ]);

      const c = courseRes.data;
      setCourse(c);
      setActiveTeachers(teachersRes.data || []);
      setHistoryTeachers(historyRes.data || []);

      const firstActiveTeacherId =
        (c.teacherId
          ? typeof c.teacherId === 'object'
            ? (c.teacherId as any).id || (c.teacherId as any)._id
            : c.teacherId
          : '') ||
        c.assignedTeacher?.id ||
        (teachersRes.data?.[0]?.teacherId
          ? typeof teachersRes.data[0].teacherId === 'object'
            ? (teachersRes.data[0].teacherId as any).id || (teachersRes.data[0].teacherId as any)._id
            : teachersRes.data[0].teacherId
          : '');

      setEditForm({
        title: c.title,
        code: c.code,
        description: c.description,
        thumbnailUrl: c.thumbnailUrl,
        deliveryMode: c.deliveryMode,
        feeLKR: c.feeLKR,
        status: c.status,
        teacherId: firstActiveTeacherId || '',
      });

      setRecordPaymentAmount(c.feeLKR || 0);
    } catch (err: any) {
      setGlobalError(err.message || 'Failed to load course details');
    } finally {
      setCourseLoading(false);
    }
  }, [courseId]);

  // 2. Fetch Enrolled Students
  const fetchEnrolledStudents = useCallback(async () => {
    setEnrolledLoading(true);
    setEnrolledError(null);
    try {
      const res = await enrollmentsApi.getCourseEnrolledStudents(courseId);
      const list = res.data?.enrollments || [];
      setEnrolledStudents(list);
      if (list.length > 0 && !recordPaymentStudentId) {
        setRecordPaymentStudentId(list[0]?.student?.userId || list[0]?.student?.studentRecordId || '');
      }
    } catch (err: any) {
      setEnrolledError(err.message || 'Failed to fetch enrolled students');
    } finally {
      setEnrolledLoading(false);
    }
  }, [courseId, recordPaymentStudentId]);

  // 3. Fetch Attendance Sheet
  const loadAttendanceSheet = useCallback(async () => {
    if (!courseId) return;
    setAttendanceLoading(true);
    setAttendanceError(null);
    try {
      const res = await attendanceService.getCourseAttendanceSheet(courseId, attendanceDate);
      const data = res.data;
      setAttendanceSheet(data);
      if (data.sessionType) {
        setAttendanceSessionType(data.sessionType);
      }
      const initialMap: Record<string, { status: AttendanceStatus; notes: string }> = {};
      data.students.forEach((s) => {
        initialMap[s.studentId] = {
          status: s.status,
          notes: s.notes || '',
        };
      });
      setAttendanceRecords(initialMap);
      setAttendanceUnsaved(false);
    } catch (err: any) {
      setAttendanceError(err.message || 'Failed to load course attendance sheet');
    } finally {
      setAttendanceLoading(false);
    }
  }, [courseId, attendanceDate]);

  // 4. Fetch Course Payments
  const fetchCoursePayments = useCallback(async () => {
    setPaymentsLoading(true);
    setPaymentsError(null);
    try {
      const res = await paymentsApi.getPayments({
        courseId,
        status: paymentStatusFilter || undefined,
        search: paymentSearch.trim() || undefined,
      });
      setCoursePayments(res.data || []);
    } catch (err: any) {
      setPaymentsError(err.message || 'Failed to fetch course payments ledger');
    } finally {
      setPaymentsLoading(false);
    }
  }, [courseId, paymentStatusFilter, paymentSearch]);

  // Initial Data Load
  useEffect(() => {
    fetchCourseData();
    fetchEnrolledStudents();
  }, [fetchCourseData, fetchEnrolledStudents]);

  // Tab-specific lazy fetching
  useEffect(() => {
    if (activeTab === 'attendance') {
      loadAttendanceSheet();
    } else if (activeTab === 'payments') {
      fetchCoursePayments();
    }
  }, [activeTab, loadAttendanceSheet, fetchCoursePayments]);

  // ==========================================
  // EDIT COURSE HANDLERS
  // ==========================================
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditLoading(true);
    setGlobalError(null);
    try {
      const res = await coursesApi.updateCourse(courseId, editForm);
      setCourse(res.data);
      setIsEditModalOpen(false);
      setGlobalSuccess('Course details updated successfully.');
      setTimeout(() => setGlobalSuccess(null), 3000);
      fetchCourseData();
    } catch (err: any) {
      setGlobalError(err.message || 'Failed to update course details');
    } finally {
      setEditLoading(false);
    }
  };

  // ==========================================
  // TEACHER ASSIGNMENT HANDLERS (Admin)
  // ==========================================
  const handleOpenAssignModal = async () => {
    setIsAssignModalOpen(true);
    try {
      const res = await usersApi.getUsers({ role: 'TEACHER', limit: 100 });
      setAllRegisteredTeachers((res.data as unknown as TeacherUser[]) || []);
    } catch {
      // Fallback
    }
  };

  const handleAssignTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeacherId) return;
    setAssignLoading(true);
    try {
      await coursesApi.assignTeacher(courseId, selectedTeacherId, assignNotes.trim() || undefined);
      setIsAssignModalOpen(false);
      setSelectedTeacherId('');
      setAssignNotes('');
      setGlobalSuccess('Teacher assigned to course successfully.');
      setTimeout(() => setGlobalSuccess(null), 3000);
      fetchCourseData();
    } catch (err: any) {
      setGlobalError(err.message || 'Failed to assign teacher');
    } finally {
      setAssignLoading(false);
    }
  };

  const handleRemoveTeacher = async () => {
    if (!teacherToRemove) return;
    setRemoveLoading(true);
    try {
      const teacherId =
        typeof teacherToRemove.teacherId === 'object'
          ? (teacherToRemove.teacherId as any).id || (teacherToRemove.teacherId as any)._id
          : teacherToRemove.teacherId;
      await coursesApi.removeTeacher(courseId, teacherId);
      setTeacherToRemove(null);
      setGlobalSuccess('Teacher unassigned from course successfully.');
      setTimeout(() => setGlobalSuccess(null), 3000);
      fetchCourseData();
    } catch (err: any) {
      setGlobalError(err.message || 'Failed to unassign teacher');
    } finally {
      setRemoveLoading(false);
    }
  };

  // ==========================================
  // ENROLL STUDENT HANDLERS
  // ==========================================
  const handleOpenEnrollModal = async () => {
    setIsEnrollModalOpen(true);
    setEnrollError(null);
    setSelectedStudentId('');
    setStudentSearchInput('');
    try {
      const res = await usersApi.getUsers({ role: 'STUDENT', limit: 100 });
      setAvailableStudents(res.data || []);
    } catch {
      // Fallback
    }
  };

  const handleEnrollStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId) {
      setEnrollError('Please select a student to enroll.');
      return;
    }
    setEnrollLoading(true);
    setEnrollError(null);
    try {
      await enrollmentsApi.enrollStudent({
        courseId,
        studentId: selectedStudentId,
        learningMode: enrollLearningMode,
        notes: enrollNotes.trim() || undefined,
      });
      setIsEnrollModalOpen(false);
      setSelectedStudentId('');
      setEnrollNotes('');
      setGlobalSuccess('Student enrolled successfully.');
      setTimeout(() => setGlobalSuccess(null), 3500);
      fetchEnrolledStudents();
      if (activeTab === 'attendance') loadAttendanceSheet();
      if (activeTab === 'payments') fetchCoursePayments();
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
      setEnrollmentToCancel(null);
      setGlobalSuccess('Enrollment cancelled successfully.');
      setTimeout(() => setGlobalSuccess(null), 3500);
      fetchEnrolledStudents();
      if (activeTab === 'attendance') loadAttendanceSheet();
    } catch (err: any) {
      setGlobalError(err.message || 'Failed to cancel enrollment');
    } finally {
      setCancelLoading(false);
    }
  };

  // ==========================================
  // ATTENDANCE MARKING HANDLERS
  // ==========================================
  const handleSetStudentAttendanceStatus = (studentId: string, status: AttendanceStatus) => {
    setAttendanceRecords((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        status,
      },
    }));
    setAttendanceUnsaved(true);
  };

  const handleSetStudentAttendanceNote = (studentId: string, notes: string) => {
    setAttendanceRecords((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        notes,
      },
    }));
    setAttendanceUnsaved(true);
  };

  const handleCourseMarkAll = (status: 'PRESENT' | 'ABSENT' | 'NOT_MARKED') => {
    if (!attendanceSheet) return;
    const updated: Record<string, { status: AttendanceStatus; notes: string }> = {};
    attendanceSheet.students.forEach((s) => {
      updated[s.studentId] = {
        status,
        notes: attendanceRecords[s.studentId]?.notes || '',
      };
    });
    setAttendanceRecords(updated);
    setAttendanceUnsaved(true);
  };

  // Auto-mark other students as ABSENT while preserving already marked Present/Late/Excused students
  const handleCourseAutoMarkOtherAbsent = () => {
    if (!attendanceSheet) return;
    let autoMarkedCount = 0;
    let preservedCount = 0;
    const updated: Record<string, { status: AttendanceStatus; notes: string }> = {};

    attendanceSheet.students.forEach((s) => {
      const current = attendanceRecords[s.studentId];
      const curStatus = current?.status || s.status;

      if (curStatus === 'PRESENT' || curStatus === 'LATE' || curStatus === 'EXCUSED') {
        updated[s.studentId] = {
          status: curStatus,
          notes: current?.notes || s.notes || '',
        };
        preservedCount++;
      } else {
        updated[s.studentId] = {
          status: 'ABSENT',
          notes: current?.notes || s.notes || '',
        };
        autoMarkedCount++;
      }
    });

    setAttendanceRecords(updated);
    setAttendanceUnsaved(true);
    setAttendanceSuccess(
      `Auto-marked ${autoMarkedCount} other student(s) as ABSENT (${preservedCount} kept Present/Late). Click "Save Attendance" to finalize.`
    );
  };

  const handleSaveCourseAttendance = async () => {
    if (!courseId || !attendanceSheet) return;
    setAttendanceSaving(true);
    setAttendanceError(null);
    setAttendanceSuccess(null);
    try {
      const recordsToSubmit = Object.entries(attendanceRecords)
        .filter(([_, val]) => val.status !== 'NOT_MARKED')
        .map(([studentId, val]) => ({
          studentId,
          status: val.status as 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED',
          notes: val.notes,
        }));

      if (recordsToSubmit.length === 0) {
        setAttendanceError('Please mark at least one student before saving.');
        setAttendanceSaving(false);
        return;
      }

      const res = await attendanceService.markCourseAttendance({
        courseId,
        date: attendanceDate,
        sessionType: attendanceSessionType,
        records: recordsToSubmit,
      });

      setAttendanceSheet(res.data);
      setAttendanceUnsaved(false);
      setAttendanceSuccess(
        `Attendance for ${attendanceDate} saved successfully (${recordsToSubmit.length} students recorded).`
      );
      setTimeout(() => setAttendanceSuccess(null), 3500);
    } catch (err: any) {
      setAttendanceError(err.message || 'Failed to save attendance');
    } finally {
      setAttendanceSaving(false);
    }
  };

  const courseAttendanceStats = useMemo(() => {
    if (!attendanceSheet) {
      return { totalEnrolled: 0, present: 0, late: 0, absent: 0, excused: 0, rate: 0 };
    }
    const totalEnrolled = attendanceSheet.students.length;
    let present = 0;
    let late = 0;
    let absent = 0;
    let excused = 0;

    Object.values(attendanceRecords).forEach((r) => {
      if (r.status === 'PRESENT') present++;
      else if (r.status === 'LATE') late++;
      else if (r.status === 'ABSENT') absent++;
      else if (r.status === 'EXCUSED') excused++;
    });

    const totalMarked = present + late + absent + excused;
    const rate = totalMarked > 0 ? Math.round(((present + late) / totalMarked) * 100) : 0;
    return { totalEnrolled, present, late, absent, excused, rate };
  }, [attendanceSheet, attendanceRecords]);

  // ==========================================
  // PAYMENT MANAGEMENT HANDLERS
  // ==========================================
  const handleOpenRecordPaymentModal = () => {
    setIsRecordPaymentModalOpen(true);
    setRecordPaymentError(null);
    const initialStudentId =
      enrolledStudents[0]?.student?.userId || enrolledStudents[0]?.student?.studentRecordId || '';
    setRecordPaymentStudentId(initialStudentId);
    setRecordPaymentAmount(course?.feeLKR || 0);
    setRecordPaymentMethod('cash_at_center');
    setRecordPaymentBillingMonth(currentBillingMonth);
    setRecordPaymentReceiptNumber(`REC-${Date.now().toString().slice(-6)}`);
    setRecordPaymentStatus('verified');
    setRecordPaymentNotes('');
  };

  const handleRecordPaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recordPaymentStudentId) {
      setRecordPaymentError('Please select a student.');
      return;
    }
    if (!recordPaymentAmount || recordPaymentAmount <= 0) {
      setRecordPaymentError('Please enter a valid tuition fee amount.');
      return;
    }

    setRecordPaymentLoading(true);
    setRecordPaymentError(null);
    try {
      const res = await paymentsApi.recordTuitionPayment({
        courseId,
        studentId: recordPaymentStudentId,
        amountLKR: recordPaymentAmount,
        paymentMethod: recordPaymentMethod,
        billingMonth: recordPaymentBillingMonth,
        receiptNumber: recordPaymentReceiptNumber,
        status: recordPaymentStatus,
        notes: recordPaymentNotes.trim() || undefined,
      });

      setIsRecordPaymentModalOpen(false);
      setGlobalSuccess(
        `Tuition payment recorded successfully. Receipt #${res.data?.receiptNumber || recordPaymentReceiptNumber}`
      );
      setTimeout(() => setGlobalSuccess(null), 3500);
      fetchCoursePayments();
    } catch (err: any) {
      setRecordPaymentError(err.message || 'Failed to record tuition payment');
    } finally {
      setRecordPaymentLoading(false);
    }
  };

  const handleVerifyPayment = async (paymentId: string) => {
    try {
      await paymentsApi.verifyPayment(paymentId, 'Verified in course management');
      setGlobalSuccess('Payment status updated to Verified.');
      setTimeout(() => setGlobalSuccess(null), 3000);
      fetchCoursePayments();
    } catch (err: any) {
      setGlobalError(err.message || 'Failed to verify payment');
    }
  };

  const coursePaymentStats = useMemo(() => {
    let totalRevenue = 0;
    let verifiedCount = 0;
    let pendingCount = 0;

    coursePayments.forEach((p) => {
      if (p.status === 'verified') {
        totalRevenue += p.amountLKR || 0;
        verifiedCount++;
      } else if (p.status === 'pending') {
        pendingCount++;
      }
    });

    return { totalRevenue, verifiedCount, pendingCount };
  }, [coursePayments]);

  // ==========================================
  // FILTERED LISTS
  // ==========================================
  const filteredEnrolledStudents = useMemo(() => {
    const q = enrolledSearch.trim().toLowerCase();
    if (!q) return enrolledStudents;
    return enrolledStudents.filter((e) => {
      const s = e.student;
      const name = `${s?.firstName || ''} ${s?.lastName || ''}`.toLowerCase();
      const code = (s?.userCode || '').toLowerCase();
      const email = (s?.email || '').toLowerCase();
      return name.includes(q) || code.includes(q) || email.includes(q);
    });
  }, [enrolledStudents, enrolledSearch]);

  const filteredAttendanceStudents = useMemo(() => {
    if (!attendanceSheet) return [];
    const q = attendanceSearch.trim().toLowerCase();
    if (!q) return attendanceSheet.students;
    return attendanceSheet.students.filter((s) => {
      const name = `${s.firstName || ''} ${s.lastName || ''}`.toLowerCase();
      const code = (s.userCode || s.isidNumber || '').toLowerCase();
      const email = (s.email || '').toLowerCase();
      return name.includes(q) || code.includes(q) || email.includes(q);
    });
  }, [attendanceSheet, attendanceSearch]);

  // Breadcrumbs & Back Link
  const breadcrumbs =
    role === 'ADMIN'
      ? [
          { label: 'Admin Dashboard', href: '/admin/dashboard' },
          { label: 'Courses Management', href: '/admin/courses' },
          { label: course ? `${course.code} • ${course.title}` : 'Course Details' },
        ]
      : [
          { label: 'Center Manager', href: '/center-manager/dashboard' },
          { label: 'Courses Management', href: '/center-manager/courses' },
          { label: course ? `${course.code} • ${course.title}` : 'Course Details' },
        ];

  const backLink = role === 'ADMIN' ? '/admin/courses' : '/center-manager/courses';
  const allowedRoles = role === 'ADMIN' ? ['ADMIN'] : ['CENTER_MANAGER', 'ADMIN'];

  if (courseLoading && !course) {
    return (
      <ProtectedRoute allowedRoles={allowedRoles as any}>
        <DashboardLayout
          currentRole={role}
          title="Loading Course Details..."
          breadcrumbs={breadcrumbs}
        >
          <div className="py-24">
            <LoadingIndicator message="Loading course hub, attendance, content, and tuition ledger..." />
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute allowedRoles={allowedRoles as any}>
      <DashboardLayout
        currentRole={role}
        title={course ? `${course.code} • ${course.title}` : 'Course Management'}
        subtitle="Manage curriculum, live Zoom classes, attendance roll-call, enrolled students, and tuition payments."
        breadcrumbs={breadcrumbs}
        action={
          <div className="flex items-center gap-2">
            <Link href={backLink}>
              <Button variant="outline" size="sm" className="h-9 gap-1.5 text-xs text-slate-700">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Courses
              </Button>
            </Link>
            {activeTab === 'attendance' && (
              <Button
                size="sm"
                onClick={handleCourseAutoMarkOtherAbsent}
                className="h-9 gap-1.5 text-xs bg-gradient-to-r from-[#c9182b] to-[#dc2626] hover:from-[#b91c1c] hover:to-[#be123c] text-white font-bold shadow-sm shadow-red-900/20"
                title="Preserve marked students and auto-mark everyone else as ABSENT"
              >
                <XCircle className="h-4 w-4" />
                MARK ABSENT
              </Button>
            )}
            {activeTab === 'payments' && (
              <Button
                size="sm"
                onClick={handleOpenRecordPaymentModal}
                className="h-9 gap-1.5 text-xs bg-gradient-to-r from-[#0c2340] to-[#1e3a8a] hover:from-[#102d52] hover:to-[#2563eb] text-white shadow-sm shadow-[#0c2340]/20 font-bold"
              >
                <Plus className="h-4 w-4" />
                Record Payment
              </Button>
            )}
            {activeTab === 'students' && (
              <Button
                size="sm"
                onClick={handleOpenEnrollModal}
                className="h-9 gap-1.5 text-xs bg-gradient-to-r from-[#0c2340] to-[#1e3a8a] hover:from-[#102d52] hover:to-[#2563eb] text-white shadow-sm shadow-[#0c2340]/20 font-bold"
              >
                <UserPlus className="h-4 w-4" />
                Enroll Student
              </Button>
            )}
          </div>
        }
      >
        <div className="space-y-6">
          {/* Notification Messages */}
          {globalSuccess && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs font-semibold text-emerald-800 flex items-center gap-2 shadow-xs">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>{globalSuccess}</span>
            </div>
          )}

          {globalError && <ErrorMessage message={globalError} />}

          {/* ========================================================= */}
          {/* COURSE HERO BANNER & STATUS SUMMARY                       */}
          {/* ========================================================= */}
          {course && (
            <Card className="border-slate-200 shadow-md bg-gradient-to-r from-[#0c2340] via-[#102d52] to-[#1e3a8a] text-white overflow-hidden">
              <CardContent className="p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
                <div className="flex items-start sm:items-center gap-4">
                  <div className="h-16 w-24 rounded-lg bg-white/10 overflow-hidden shrink-0 border border-white/20 flex items-center justify-center">
                    {course.thumbnailUrl ? (
                      <img
                        src={course.thumbnailUrl}
                        alt={course.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <BookOpen className="h-8 w-8 text-blue-200/60" />
                    )}
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold bg-white/20 px-2 py-0.5 rounded text-white">
                        {course.code}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                          course.deliveryMode === 'ONLINE'
                            ? 'bg-purple-500/30 text-purple-200 border border-purple-400/30'
                            : 'bg-emerald-500/30 text-emerald-200 border border-emerald-400/30'
                        }`}
                      >
                        {course.deliveryMode === 'ONLINE' ? (
                          <Video className="h-3 w-3" />
                        ) : (
                          <Building className="h-3 w-3" />
                        )}
                        {course.deliveryMode === 'ONLINE' ? 'Online Virtual' : 'Physical Classroom'}
                      </span>
                      <span className="text-[10px] font-semibold bg-white/10 px-2 py-0.5 rounded text-slate-200">
                        Level: {course.level || 'Standard'}
                      </span>
                      <Badge
                        variant={course.status === 'ACTIVE' ? 'success' : 'warning'}
                        className="text-[10px]"
                      >
                        {course.status}
                      </Badge>
                    </div>
                    <h2 className="text-xl font-bold tracking-tight text-white">{course.title}</h2>
                    <p className="text-xs text-blue-100/80 line-clamp-1 max-w-2xl">
                      {course.description || 'Comprehensive English language training curriculum.'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 bg-white/10 p-3 rounded-xl border border-white/10 shrink-0">
                  <div className="text-center px-2">
                    <span className="text-[10px] font-medium uppercase tracking-wider text-blue-200 block">
                      Enrolled
                    </span>
                    <span className="text-xl font-bold text-white">
                      {enrolledStudents.filter((e) => e.status === 'active').length}
                    </span>
                  </div>
                  <div className="h-8 w-px bg-white/20" />
                  <div className="text-center px-2">
                    <span className="text-[10px] font-medium uppercase tracking-wider text-blue-200 block">
                      Tuition Fee
                    </span>
                    <span className="text-sm font-bold text-emerald-300 font-mono">
                      {course.feeLKR ? formatLKR(course.feeLKR) : 'Included'}
                    </span>
                  </div>
                  <div className="h-8 w-px bg-white/20" />
                  <div className="text-center px-2">
                    <span className="text-[10px] font-medium uppercase tracking-wider text-blue-200 block">
                      Faculty
                    </span>
                    <span className="text-sm font-semibold text-slate-100">
                      {course.assignedTeacher
                        ? `${course.assignedTeacher.firstName} ${course.assignedTeacher.lastName}`
                        : `${activeTeachers.length} Teacher(s)`}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* ========================================================= */}
          {/* UNIFIED NAVIGATION TABS BAR                                */}
          {/* ========================================================= */}
          <div className="flex flex-wrap items-center border-b border-slate-200 bg-white rounded-t-xl px-2 gap-1 shadow-xs">
            {/* TAB 1: OVERVIEW & FACULTY */}
            <button
              onClick={() => handleTabChange('overview')}
              className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition-all cursor-pointer ${
                activeTab === 'overview'
                  ? 'border-[#0c2340] text-[#0c2340] bg-blue-50/60'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookOpen className="h-4 w-4" />
              <span>Overview & Settings</span>
            </button>

            {/* TAB 2: COURSE CONTENT & ZOOM CLASSES */}
            <button
              onClick={() => handleTabChange('content')}
              className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition-all cursor-pointer ${
                activeTab === 'content'
                  ? 'border-indigo-700 text-indigo-700 bg-indigo-50/60'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="h-4 w-4" />
              <span>Curriculum & Zoom Classes</span>
            </button>

            {/* TAB 3: ATTENDANCE MARKING */}
            <button
              onClick={() => handleTabChange('attendance')}
              className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition-all cursor-pointer ${
                activeTab === 'attendance'
                  ? 'border-emerald-600 text-emerald-800 bg-emerald-50/60'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <ClipboardCheck className="h-4 w-4" />
              <span>Attendance Marking</span>
              {attendanceUnsaved && (
                <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" title="Unsaved changes" />
              )}
            </button>

            {/* TAB 4: TUITION & PAYMENTS */}
            <button
              onClick={() => handleTabChange('payments')}
              className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition-all cursor-pointer ${
                activeTab === 'payments'
                  ? 'border-[#0c2340] text-[#0c2340] bg-blue-50/60'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <CreditCard className="h-4 w-4" />
              <span>Tuition & Payments</span>
              {coursePayments.length > 0 && (
                <span className="ml-1 text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded-full font-mono">
                  {coursePayments.length}
                </span>
              )}
            </button>

            {/* TAB 5: ENROLLED STUDENTS ROSTER */}
            <button
              onClick={() => handleTabChange('students')}
              className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition-all cursor-pointer ${
                activeTab === 'students'
                  ? 'border-[#c9182b] text-[#c9182b] bg-red-50/60'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="h-4 w-4" />
              <span>Enrolled Students</span>
              <span className="ml-1 text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded-full font-mono">
                {enrolledStudents.length}
              </span>
            </button>
          </div>

          {/* ========================================================= */}
          {/* TAB 1 CONTENT: OVERVIEW & FACULTY                         */}
          {/* ========================================================= */}
          {activeTab === 'overview' && course && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Course Details Card */}
                <Card className="lg:col-span-2 border-slate-200 shadow-xs">
                  <CardHeader className="flex flex-row items-center justify-between pb-3">
                    <div>
                      <CardTitle className="text-base font-bold text-slate-900">
                        Course Information & Specifications
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Official code, delivery mode, tuition fee, and syllabus description
                      </CardDescription>
                    </div>
                    {role === 'ADMIN' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setIsEditModalOpen(true)}
                        className="h-8 gap-1.5 text-xs text-blue-900 border-blue-200 hover:bg-blue-50"
                      >
                        <Edit className="h-3.5 w-3.5" />
                        Edit Course Details
                      </Button>
                    )}
                  </CardHeader>
                  <CardContent className="space-y-4 pt-1">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-100">
                      <div>
                        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                          Course Code
                        </span>
                        <span className="text-xs font-mono font-bold text-blue-950 mt-0.5 block">
                          {course.code}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                          Tuition Fee
                        </span>
                        <span className="text-xs font-mono font-bold text-emerald-700 mt-0.5 block">
                          {course.feeLKR ? formatLKR(course.feeLKR) : 'Free / Included'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                          Delivery Mode
                        </span>
                        <span className="text-xs font-semibold text-slate-800 mt-0.5 block">
                          {course.deliveryMode === 'ONLINE' ? 'Virtual Online' : 'Physical Classroom'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                          Proficiency Level
                        </span>
                        <span className="text-xs font-semibold text-slate-800 mt-0.5 block">
                          {course.level || 'General / Standard'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                          Publication Status
                        </span>
                        <span className="text-xs font-semibold text-slate-800 mt-0.5 block">
                          {course.status}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                          Created Date
                        </span>
                        <span className="text-xs text-slate-600 mt-0.5 block">
                          {course.createdAt ? new Date(course.createdAt).toLocaleDateString() : 'N/A'}
                        </span>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-xs font-bold text-slate-700 mb-1">Description & Objectives</h4>
                      <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-600 leading-relaxed">
                        {course.description || 'No detailed course description provided yet.'}
                      </div>
                    </div>

                    {/* Quick navigation to other unified course tabs */}
                    <div className="pt-2">
                      <h4 className="text-xs font-bold text-slate-700 mb-2">Jump to Course Tools</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <button
                          onClick={() => handleTabChange('content')}
                          className="flex items-center gap-3 p-3 rounded-lg border border-indigo-100 bg-indigo-50/50 hover:bg-indigo-50 text-left transition-colors"
                        >
                          <Layers className="h-5 w-5 text-indigo-700 shrink-0" />
                          <div>
                            <p className="text-xs font-bold text-indigo-950">Curriculum & Zoom</p>
                            <p className="text-[10px] text-indigo-600">Modules, PDFs, Live Classes</p>
                          </div>
                        </button>
                        <button
                          onClick={() => handleTabChange('attendance')}
                          className="flex items-center gap-3 p-3 rounded-lg border border-emerald-100 bg-emerald-50/50 hover:bg-emerald-50 text-left transition-colors"
                        >
                          <ClipboardCheck className="h-5 w-5 text-emerald-700 shrink-0" />
                          <div>
                            <p className="text-xs font-bold text-emerald-950">Mark Attendance</p>
                            <p className="text-[10px] text-emerald-600">Daily roll-call & Mark Absent</p>
                          </div>
                        </button>
                        <button
                          onClick={() => handleTabChange('payments')}
                          className="flex items-center gap-3 p-3 rounded-lg border border-blue-100 bg-blue-50/50 hover:bg-blue-50 text-left transition-colors"
                        >
                          <CreditCard className="h-5 w-5 text-blue-900 shrink-0" />
                          <div>
                            <p className="text-xs font-bold text-blue-950">Tuition Payments</p>
                            <p className="text-[10px] text-blue-600">Fee collection & Receipts</p>
                          </div>
                        </button>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Course Cover & Thumbnail Card */}
                <Card className="border-slate-200 shadow-xs">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base font-bold text-slate-900">
                      Course Media & Cover
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Visual thumbnail for student dashboard & catalog
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="aspect-video w-full rounded-xl bg-slate-100 overflow-hidden border border-slate-200 flex items-center justify-center">
                      {course.thumbnailUrl ? (
                        <img
                          src={course.thumbnailUrl}
                          alt={course.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="text-center p-4">
                          <BookOpen className="mx-auto h-8 w-8 text-slate-300" />
                          <p className="text-xs text-slate-400 mt-1">No cover image uploaded</p>
                        </div>
                      )}
                    </div>

                    {role === 'ADMIN' && (
                      <CourseThumbnailUploader
                        currentImage={course.thumbnailUrl}
                        onImageChange={async (url: string) => {
                          try {
                            await coursesApi.updateCourse(courseId, { thumbnailUrl: url });
                            setCourse((prev) => (prev ? { ...prev, thumbnailUrl: url } : null));
                            setGlobalSuccess('Course thumbnail updated.');
                            setTimeout(() => setGlobalSuccess(null), 3000);
                          } catch (err: any) {
                            setGlobalError(err.message || 'Failed to update thumbnail');
                          }
                        }}
                      />
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Faculty Assignments Card */}
              <Card className="border-slate-200 shadow-xs">
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <div>
                    <CardTitle className="text-base font-bold text-slate-900">
                      Assigned Faculty & Teachers
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Qualified instructors responsible for delivering lectures and marking attendance
                    </CardDescription>
                  </div>
                  {role === 'ADMIN' && (
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setShowHistory(!showHistory)}
                        className="h-8 gap-1.5 text-xs text-slate-600"
                      >
                        <History className="h-3.5 w-3.5" />
                        {showHistory ? 'Hide History' : 'View History'}
                      </Button>
                      <Button
                        size="sm"
                        onClick={handleOpenAssignModal}
                        className="h-8 gap-1.5 text-xs bg-blue-900 hover:bg-blue-800 text-white"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        Assign Teacher
                      </Button>
                    </div>
                  )}
                </CardHeader>
                <CardContent>
                  {activeTeachers.length === 0 ? (
                    <div className="py-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                      <Users className="mx-auto h-8 w-8 text-slate-300" />
                      <p className="text-xs font-semibold text-slate-700 mt-2">No active teachers assigned</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Assign an instructor to enable teaching and Zoom live class permissions.
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto border border-slate-200 rounded-lg">
                      <Table>
                        <TableHeader className="bg-slate-50">
                          <TableRow>
                            <TableHead>Teacher Name</TableHead>
                            <TableHead>Email Address</TableHead>
                            <TableHead>Assigned Date</TableHead>
                            <TableHead>Status</TableHead>
                            {role === 'ADMIN' && <TableHead className="text-right">Actions</TableHead>}
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {activeTeachers.map((assign, idx) => {
                            const t = assign.teacherId as any;
                            const name =
                              typeof t === 'object'
                                ? `${t?.firstName || ''} ${t?.lastName || ''}`.trim()
                                : 'Assigned Instructor';
                            const email = typeof t === 'object' ? t?.email : 'N/A';

                            return (
                              <TableRow key={assign.id || `assign-${idx}`}>
                                <TableCell className="font-semibold text-xs text-slate-900">
                                  {name}
                                </TableCell>
                                <TableCell className="text-xs text-slate-600">{email}</TableCell>
                                <TableCell className="text-xs text-slate-500">
                                  {assign.assignedAt ? new Date(assign.assignedAt).toLocaleDateString() : 'N/A'}
                                </TableCell>
                                <TableCell>
                                  <Badge variant="success" className="text-[10px]">
                                    ACTIVE
                                  </Badge>
                                </TableCell>
                                {role === 'ADMIN' && (
                                  <TableCell className="text-right">
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => setTeacherToRemove(assign)}
                                      className="h-7 text-xs text-rose-600 hover:bg-rose-50"
                                    >
                                      <Trash2 className="h-3.5 w-3.5 mr-1" />
                                      Remove
                                    </Button>
                                  </TableCell>
                                )}
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  )}

                  {/* Historical assignments */}
                  {showHistory && role === 'ADMIN' && historyTeachers.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-slate-100">
                      <h4 className="text-xs font-bold text-slate-600 mb-2">Previous Assignments History</h4>
                      <div className="overflow-x-auto border border-slate-200 rounded-lg">
                        <Table>
                          <TableHeader className="bg-slate-50">
                            <TableRow>
                              <TableHead>Teacher</TableHead>
                              <TableHead>Assigned Period</TableHead>
                              <TableHead>Status</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {historyTeachers.map((h, idx) => {
                              const t = h.teacherId as any;
                              const name =
                                typeof t === 'object'
                                  ? `${t?.firstName || ''} ${t?.lastName || ''}`.trim()
                                  : 'Instructor';
                              return (
                                <TableRow key={`hist-${idx}`} className="opacity-75">
                                  <TableCell className="text-xs font-medium">{name}</TableCell>
                                  <TableCell className="text-xs text-slate-500">
                                    {h.assignedAt ? new Date(h.assignedAt).toLocaleDateString() : ''} —{' '}
                                    {h.removedAt ? new Date(h.removedAt).toLocaleDateString() : 'Ended'}
                                  </TableCell>
                                  <TableCell className="text-xs text-slate-500">{h.status || '—'}</TableCell>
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
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 2 CONTENT: CURRICULUM & ZOOM CLASSES                  */}
          {/* ========================================================= */}
          {activeTab === 'content' && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <CourseContentManager
                courseId={courseId}
                role={role}
                embedded={true}
              />
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 3 CONTENT: ATTENDANCE MARKING                         */}
          {/* ========================================================= */}
          {activeTab === 'attendance' && (
            <div className="space-y-6">
              {/* Attendance Toolbar & Filters Card */}
              <Card className="border-slate-200 shadow-xs">
                <CardContent className="p-4 sm:p-5">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                          Session Date
                        </label>
                        <Input
                          type="date"
                          value={attendanceDate}
                          onChange={(e) => setAttendanceDate(e.target.value)}
                          className="h-9 w-44 text-xs font-medium"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                          Session Mode
                        </label>
                        <Select
                          value={attendanceSessionType}
                          onChange={(e) =>
                            setAttendanceSessionType(e.target.value as AttendanceSessionType)
                          }
                          className="h-9 w-40 text-xs font-medium"
                        >
                          <option value="PHYSICAL">Physical Class</option>
                          <option value="ONLINE">Online Virtual</option>
                        </Select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                          Filter Student
                        </label>
                        <div className="relative">
                          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                          <Input
                            type="text"
                            placeholder="Name, STU code..."
                            value={attendanceSearch}
                            onChange={(e) => setAttendanceSearch(e.target.value)}
                            className="h-9 w-48 pl-8 text-xs"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex flex-wrap items-center gap-2 pt-2 lg:pt-0">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleCourseMarkAll('PRESENT')}
                        className="h-9 text-xs text-emerald-800 border-emerald-300 hover:bg-emerald-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 mr-1 text-emerald-600" />
                        Mark All Present
                      </Button>

                      {/* Prominent Red MARK ABSENT button */}
                      <Button
                        size="sm"
                        onClick={handleCourseAutoMarkOtherAbsent}
                        className="h-9 gap-1.5 text-xs bg-rose-600 hover:bg-rose-700 text-white font-bold shadow-xs transition-colors"
                        title="Keep already marked students (Present/Late) and automatically mark all other unmarked students as ABSENT"
                      >
                        <XCircle className="h-4 w-4" />
                        MARK ABSENT
                      </Button>

                      <Button
                        size="sm"
                        onClick={handleSaveCourseAttendance}
                        disabled={attendanceSaving}
                        className="h-9 gap-1.5 text-xs bg-blue-900 hover:bg-blue-800 text-white shadow-xs font-semibold"
                      >
                        {attendanceSaving ? (
                          <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Save className="h-3.5 w-3.5" />
                        )}
                        Save Attendance
                      </Button>
                    </div>
                  </div>

                  {attendanceSuccess && (
                    <div className="mt-3 rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs font-semibold text-emerald-800 flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>{attendanceSuccess}</span>
                    </div>
                  )}

                  {attendanceError && (
                    <div className="mt-3">
                      <ErrorMessage message={attendanceError} />
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Attendance KPI Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <Card className="p-3 border-slate-200 shadow-xs bg-white">
                  <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">
                    Total Enrolled
                  </span>
                  <span className="text-xl font-bold text-slate-900 mt-1 block">
                    {courseAttendanceStats.totalEnrolled}
                  </span>
                </Card>

                <Card className="p-3 border-emerald-200 shadow-xs bg-emerald-50/50">
                  <span className="text-[10px] font-semibold text-emerald-700 uppercase tracking-wider block">
                    Present
                  </span>
                  <span className="text-xl font-bold text-emerald-800 mt-1 block">
                    {courseAttendanceStats.present}
                  </span>
                </Card>

                <Card className="p-3 border-amber-200 shadow-xs bg-amber-50/50">
                  <span className="text-[10px] font-semibold text-amber-700 uppercase tracking-wider block">
                    Late
                  </span>
                  <span className="text-xl font-bold text-amber-800 mt-1 block">
                    {courseAttendanceStats.late}
                  </span>
                </Card>

                <Card className="p-3 border-rose-200 shadow-xs bg-rose-50/50">
                  <span className="text-[10px] font-semibold text-rose-700 uppercase tracking-wider block">
                    Absent
                  </span>
                  <span className="text-xl font-bold text-rose-800 mt-1 block">
                    {courseAttendanceStats.absent}
                  </span>
                </Card>

                <Card className="p-3 border-blue-200 shadow-xs bg-blue-50/50">
                  <span className="text-[10px] font-semibold text-blue-700 uppercase tracking-wider block">
                    Excused
                  </span>
                  <span className="text-xl font-bold text-blue-800 mt-1 block">
                    {courseAttendanceStats.excused}
                  </span>
                </Card>

                <Card className="p-3 border-indigo-200 shadow-xs bg-indigo-50/50">
                  <span className="text-[10px] font-semibold text-indigo-700 uppercase tracking-wider block">
                    Attendance Rate
                  </span>
                  <span className="text-xl font-bold text-indigo-900 mt-1 block font-mono">
                    {courseAttendanceStats.rate}%
                  </span>
                </Card>
              </div>

              {/* Attendance Roll-Call Table Card */}
              <Card className="border-slate-200 shadow-xs">
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <div>
                    <CardTitle className="text-base font-bold text-slate-900">
                      Class Roster & Daily Roll-Call
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Mark student statuses, apply auto absent for unmarked students, and enter session remarks
                    </CardDescription>
                  </div>
                  {attendanceUnsaved && (
                    <span className="text-xs font-semibold text-amber-600 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 animate-spin" />
                      Unsaved Changes
                    </span>
                  )}
                </CardHeader>
                <CardContent>
                  {attendanceLoading ? (
                    <div className="py-16">
                      <LoadingIndicator message="Loading course attendance roll-call..." />
                    </div>
                  ) : filteredAttendanceStudents.length === 0 ? (
                    <div className="py-12 text-center">
                      <Users className="mx-auto h-10 w-10 text-slate-300" />
                      <p className="text-xs font-semibold text-slate-700 mt-2">
                        {attendanceSearch ? 'No enrolled students match your search' : 'No enrolled students found'}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Enroll students in the Enrolled Students tab to begin taking attendance.
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto border border-slate-200 rounded-lg">
                      <Table>
                        <TableHeader className="bg-slate-50">
                          <TableRow>
                            <TableHead className="w-12">Avatar</TableHead>
                            <TableHead className="w-32">STU Code</TableHead>
                            <TableHead>Student Name</TableHead>
                            <TableHead className="w-72">Attendance Status</TableHead>
                            <TableHead>Session Remarks</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {filteredAttendanceStudents.map((s) => {
                            const current = attendanceRecords[s.studentId] || {
                              status: s.status,
                              notes: s.notes || '',
                            };

                            return (
                              <TableRow key={s.studentId} className="hover:bg-slate-50/75">
                                <TableCell>
                                  <div className="h-8 w-8 rounded-full bg-blue-900 text-white flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
                                    {s.profileImage ? (
                                      <img
                                        src={s.profileImage}
                                        alt={s.firstName}
                                        className="h-full w-full object-cover"
                                      />
                                    ) : (
                                      `${s.firstName?.[0] || ''}${s.lastName?.[0] || ''}`.toUpperCase()
                                    )}
                                  </div>
                                </TableCell>
                                <TableCell className="font-mono text-xs font-bold text-blue-900">
                                  {s.userCode || s.isidNumber || 'STU'}
                                </TableCell>
                                <TableCell>
                                  <span className="font-semibold text-xs text-slate-900 block">
                                    {s.firstName} {s.lastName}
                                  </span>
                                  <span className="text-[11px] text-slate-500 block">{s.email}</span>
                                </TableCell>
                                <TableCell>
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleSetStudentAttendanceStatus(s.studentId, 'PRESENT')}
                                      className={`px-2 py-1 text-[11px] font-bold rounded transition-colors ${
                                        current.status === 'PRESENT'
                                          ? 'bg-emerald-600 text-white shadow-xs'
                                          : 'bg-slate-100 text-slate-600 hover:bg-emerald-100 hover:text-emerald-800'
                                      }`}
                                    >
                                      Present
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleSetStudentAttendanceStatus(s.studentId, 'LATE')}
                                      className={`px-2 py-1 text-[11px] font-bold rounded transition-colors ${
                                        current.status === 'LATE'
                                          ? 'bg-amber-500 text-white shadow-xs'
                                          : 'bg-slate-100 text-slate-600 hover:bg-amber-100 hover:text-amber-800'
                                      }`}
                                    >
                                      Late
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleSetStudentAttendanceStatus(s.studentId, 'ABSENT')}
                                      className={`px-2 py-1 text-[11px] font-bold rounded transition-colors ${
                                        current.status === 'ABSENT'
                                          ? 'bg-rose-600 text-white shadow-xs'
                                          : 'bg-slate-100 text-slate-600 hover:bg-rose-100 hover:text-rose-800'
                                      }`}
                                    >
                                      Absent
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleSetStudentAttendanceStatus(s.studentId, 'EXCUSED')}
                                      className={`px-2 py-1 text-[11px] font-bold rounded transition-colors ${
                                        current.status === 'EXCUSED'
                                          ? 'bg-blue-600 text-white shadow-xs'
                                          : 'bg-slate-100 text-slate-600 hover:bg-blue-100 hover:text-blue-800'
                                      }`}
                                    >
                                      Excused
                                    </button>
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <Input
                                    type="text"
                                    placeholder="Optional note..."
                                    value={current.notes || ''}
                                    onChange={(e) =>
                                      handleSetStudentAttendanceNote(s.studentId, e.target.value)
                                    }
                                    className="h-7 text-xs"
                                  />
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 4 CONTENT: TUITION & PAYMENTS                         */}
          {/* ========================================================= */}
          {activeTab === 'payments' && (
            <div className="space-y-6">
              {/* Payment KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="p-4 border-slate-200 shadow-xs bg-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                        Course Tuition Fee
                      </span>
                      <span className="text-xl font-bold font-mono text-slate-900 mt-1 block">
                        {course?.feeLKR ? formatLKR(course.feeLKR) : 'Free / Included'}
                      </span>
                    </div>
                    <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-900 flex items-center justify-center">
                      <DollarSign className="h-5 w-5" />
                    </div>
                  </div>
                </Card>

                <Card className="p-4 border-emerald-200 shadow-xs bg-emerald-50/50">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider block">
                        Collected Revenue
                      </span>
                      <span className="text-xl font-bold font-mono text-emerald-900 mt-1 block">
                        {formatLKR(coursePaymentStats.totalRevenue)}
                      </span>
                    </div>
                    <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                      <Banknote className="h-5 w-5" />
                    </div>
                  </div>
                </Card>

                <Card className="p-4 border-blue-200 shadow-xs bg-blue-50/50">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-semibold text-blue-700 uppercase tracking-wider block">
                        Verified Payments
                      </span>
                      <span className="text-xl font-bold text-blue-950 mt-1 block">
                        {coursePaymentStats.verifiedCount} receipts
                      </span>
                    </div>
                    <div className="h-10 w-10 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center">
                      <CheckCircle2 className="h-5 w-5" />
                    </div>
                  </div>
                </Card>

                <Card className="p-4 border-amber-200 shadow-xs bg-amber-50/50">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-semibold text-amber-700 uppercase tracking-wider block">
                        Pending Verification
                      </span>
                      <span className="text-xl font-bold text-amber-900 mt-1 block">
                        {coursePaymentStats.pendingCount} slips
                      </span>
                    </div>
                    <div className="h-10 w-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
                      <Clock className="h-5 w-5" />
                    </div>
                  </div>
                </Card>
              </div>

              {/* Payments Ledger Table Card */}
              <Card className="border-slate-200 shadow-xs">
                <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-3">
                  <div>
                    <CardTitle className="text-base font-bold text-slate-900">
                      Course Tuition Fee Ledger
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Enrolled student payments, manual cash/bank records, receipts, and verification
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                      <Input
                        type="text"
                        placeholder="Search student or receipt..."
                        value={paymentSearch}
                        onChange={(e) => setPaymentSearch(e.target.value)}
                        className="h-8 w-44 pl-8 text-xs"
                      />
                    </div>
                    <Select
                      value={paymentStatusFilter}
                      onChange={(e) => setPaymentStatusFilter(e.target.value)}
                      className="h-8 w-32 text-xs"
                    >
                      <option value="">All Statuses</option>
                      <option value="verified">Verified</option>
                      <option value="pending">Pending</option>
                      <option value="failed">Failed</option>
                    </Select>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={fetchCoursePayments}
                      className="h-8 gap-1 text-xs text-slate-600"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Refresh
                    </Button>
                    <Button
                      size="sm"
                      onClick={handleOpenRecordPaymentModal}
                      className="h-8 gap-1.5 text-xs bg-blue-900 hover:bg-blue-800 text-white"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Record Payment
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {paymentsError && <ErrorMessage message={paymentsError} />}

                  {paymentsLoading ? (
                    <div className="py-16">
                      <LoadingIndicator message="Loading course tuition records..." />
                    </div>
                  ) : coursePayments.length === 0 ? (
                    <div className="py-12 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                      <CreditCard className="mx-auto h-10 w-10 text-slate-300" />
                      <p className="text-xs font-semibold text-slate-700 mt-2">No payment records found for this course</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Use the Record Payment button above to log manual cash or bank transfer payments.
                      </p>
                      <Button
                        size="sm"
                        onClick={handleOpenRecordPaymentModal}
                        className="mt-3 h-8 gap-1.5 text-xs bg-blue-900 hover:bg-blue-800 text-white"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Record Tuition Payment
                      </Button>
                    </div>
                  ) : (
                    <div className="overflow-x-auto border border-slate-200 rounded-lg">
                      <Table>
                        <TableHeader className="bg-slate-50">
                          <TableRow>
                            <TableHead className="w-28">Receipt #</TableHead>
                            <TableHead>Student</TableHead>
                            <TableHead>Billing Month</TableHead>
                            <TableHead>Amount</TableHead>
                            <TableHead>Method</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Date Recorded</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {coursePayments.map((p) => {
                            const student = p.studentId as any;
                            const sUser = student?.userId || p.userId || {};
                            const sName = `${sUser?.firstName || ''} ${sUser?.lastName || ''}`.trim() || 'Student';
                            const sCode = sUser?.userCode || student?.studentIdNumber || 'STU';

                            return (
                              <TableRow key={p.id} className="hover:bg-slate-50/75">
                                <TableCell className="font-mono text-xs font-bold text-blue-950">
                                  {p.receiptNumber}
                                </TableCell>
                                <TableCell>
                                  <div className="flex items-center gap-2">
                                    <div className="h-7 w-7 rounded-full bg-blue-900 text-white flex items-center justify-center text-[10px] font-bold overflow-hidden shrink-0">
                                      {sUser?.profileImage ? (
                                        <img
                                          src={sUser.profileImage}
                                          alt={sName}
                                          className="h-full w-full object-cover"
                                        />
                                      ) : (
                                        sName.slice(0, 2).toUpperCase()
                                      )}
                                    </div>
                                    <div>
                                      <span className="font-semibold text-xs text-slate-900 block">
                                        {sName}
                                      </span>
                                      <span className="font-mono text-[10px] text-slate-500 block">
                                        {sCode}
                                      </span>
                                    </div>
                                  </div>
                                </TableCell>
                                <TableCell className="text-xs text-slate-700 font-medium">
                                  {p.billingMonth || '—'}
                                </TableCell>
                                <TableCell className="text-xs font-mono font-bold text-slate-900">
                                  {formatLKR(p.amountLKR)}
                                </TableCell>
                                <TableCell>
                                  <span
                                    className={`inline-flex rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                                      p.paymentMethod === 'cash_at_center'
                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                        : p.paymentMethod === 'bank_transfer'
                                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                        : 'bg-purple-50 text-purple-700 border border-purple-200'
                                    }`}
                                  >
                                    {p.paymentMethod.replace(/_/g, ' ')}
                                  </span>
                                </TableCell>
                                <TableCell>
                                  <Badge
                                    variant={
                                      p.status === 'verified'
                                        ? 'success'
                                        : p.status === 'pending'
                                        ? 'warning'
                                        : 'secondary'
                                    }
                                    className="text-[10px] uppercase"
                                  >
                                    {p.status}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-xs text-slate-500">
                                  {p.createdAt ? new Date(p.createdAt).toLocaleDateString() : 'N/A'}
                                </TableCell>
                                <TableCell className="text-right">
                                  <div className="flex items-center justify-end gap-1.5">
                                    {p.status === 'pending' && (
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => handleVerifyPayment(p.id)}
                                        className="h-7 text-xs border-emerald-300 text-emerald-800 hover:bg-emerald-50"
                                      >
                                        <CheckCircle2 className="h-3 w-3 mr-1 text-emerald-600" />
                                        Verify
                                      </Button>
                                    )}
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => setSelectedReceiptPayment(p)}
                                      className="h-7 text-xs text-blue-900 hover:bg-blue-50"
                                    >
                                      <Receipt className="h-3.5 w-3.5 mr-1" />
                                      Receipt
                                    </Button>
                                  </div>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 5 CONTENT: ENROLLED STUDENTS ROSTER                   */}
          {/* ========================================================= */}
          {activeTab === 'students' && (
            <Card className="border-slate-200 shadow-xs">
              <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-3">
                <div>
                  <CardTitle className="text-base font-bold text-slate-900">
                    Enrolled Students Roster ({enrolledStudents.length})
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Students registered for this course with their learning mode and contact information
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                    <Input
                      type="text"
                      placeholder="Search enrolled students..."
                      value={enrolledSearch}
                      onChange={(e) => setEnrolledSearch(e.target.value)}
                      className="h-8 w-52 pl-8 text-xs"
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
              </CardHeader>
              <CardContent>
                {enrolledError && <ErrorMessage message={enrolledError} />}

                {enrolledLoading ? (
                  <div className="py-16">
                    <LoadingIndicator message="Loading enrolled students roster..." />
                  </div>
                ) : filteredEnrolledStudents.length === 0 ? (
                  <div className="py-12 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    <Users className="mx-auto h-10 w-10 text-slate-300" />
                    <p className="text-xs font-semibold text-slate-700 mt-2">
                      {enrolledSearch ? 'No students match your search filter' : 'No students enrolled yet'}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Click the Enroll Student button to register candidates into this course.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-slate-200 rounded-lg">
                    <Table>
                      <TableHeader className="bg-slate-50">
                        <TableRow>
                          <TableHead className="w-12">Avatar</TableHead>
                          <TableHead className="w-28">STU Code</TableHead>
                          <TableHead>Student Name</TableHead>
                          <TableHead>Contact Email</TableHead>
                          <TableHead>Phone</TableHead>
                          <TableHead>Learning Mode</TableHead>
                          <TableHead>Enrolled At</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredEnrolledStudents.map((item) => {
                          const s = item.student;
                          const name = `${s?.firstName || ''} ${s?.lastName || ''}`.trim() || 'Enrolled Student';
                          const code = s?.userCode || 'STU';
                          const email = s?.email || 'N/A';
                          const phone = s?.phoneNumber || 'N/A';

                          return (
                            <TableRow key={item.enrollmentId} className="hover:bg-slate-50/75">
                              <TableCell>
                                <div className="h-8 w-8 rounded-full bg-blue-900 text-white flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
                                  {s?.profileImage ? (
                                    <img
                                      src={s.profileImage}
                                      alt={name}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    name.slice(0, 2).toUpperCase()
                                  )}
                                </div>
                              </TableCell>
                              <TableCell className="font-mono text-xs font-bold text-blue-900">
                                {code}
                              </TableCell>
                              <TableCell className="font-semibold text-xs text-slate-900">
                                {name}
                              </TableCell>
                              <TableCell className="text-xs text-slate-600">{email}</TableCell>
                              <TableCell className="text-xs text-slate-600">{phone}</TableCell>
                              <TableCell>
                                <span
                                  className={`inline-flex rounded px-2 py-0.5 text-[10px] font-bold uppercase border ${
                                    item.learningMode === 'online'
                                      ? 'bg-purple-50 text-purple-700 border-purple-200'
                                      : item.learningMode === 'physical'
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                      : 'bg-blue-50 text-blue-700 border-blue-200'
                                  }`}
                                >
                                  {item.learningMode || 'HYBRID'}
                                </span>
                              </TableCell>
                              <TableCell className="text-xs text-slate-500">
                                {item.enrolledAt ? new Date(item.enrolledAt).toLocaleDateString() : 'N/A'}
                              </TableCell>
                              <TableCell className="text-right">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setEnrollmentToCancel(item)}
                                  className="h-7 text-xs text-rose-600 hover:bg-rose-50"
                                >
                                  <UserX className="h-3.5 w-3.5 mr-1" />
                                  Unenroll
                                </Button>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* ========================================================= */}
          {/* MODAL: EDIT COURSE DETAILS (Admin)                        */}
          {/* ========================================================= */}
          {isEditModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
              <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="text-base font-bold text-slate-900">Edit Course Specifications</h3>
                  <button
                    onClick={() => setIsEditModalOpen(false)}
                    className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <form onSubmit={handleEditSubmit} className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Course Title</label>
                    <Input
                      type="text"
                      value={editForm.title || ''}
                      onChange={(e) => setEditForm((prev) => ({ ...prev, title: e.target.value }))}
                      required
                      className="h-9 text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Course Code</label>
                      <Input
                        type="text"
                        value={editForm.code || ''}
                        onChange={(e) => setEditForm((prev) => ({ ...prev, code: e.target.value }))}
                        required
                        className="h-9 text-xs font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Delivery Mode</label>
                      <Select
                        value={editForm.deliveryMode || 'PHYSICAL'}
                        onChange={(e) =>
                          setEditForm((prev) => ({ ...prev, deliveryMode: e.target.value as any }))
                        }
                        className="h-9 text-xs"
                      >
                        <option value="PHYSICAL">Physical Classroom</option>
                        <option value="ONLINE">Virtual Online</option>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Tuition Fee (LKR)</label>
                      <Input
                        type="number"
                        min="0"
                        value={editForm.feeLKR ?? 0}
                        onChange={(e) =>
                          setEditForm((prev) => ({ ...prev, feeLKR: Number(e.target.value) }))
                        }
                        className="h-9 text-xs font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Status</label>
                      <Select
                        value={editForm.status || 'DRAFT'}
                        onChange={(e) =>
                          setEditForm((prev) => ({ ...prev, status: e.target.value as any }))
                        }
                        className="h-9 text-xs"
                      >
                        <option value="DRAFT">DRAFT</option>
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="ARCHIVED">ARCHIVED</option>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Course Description</label>
                    <textarea
                      rows={3}
                      value={editForm.description || ''}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, description: e.target.value }))
                      }
                      className="w-full rounded-md border border-slate-300 p-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-900"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsEditModalOpen(false)}
                      className="h-9 text-xs"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={editLoading}
                      className="h-9 text-xs bg-blue-900 hover:bg-blue-800 text-white"
                    >
                      {editLoading ? 'Saving...' : 'Save Changes'}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* MODAL: ASSIGN TEACHER (Admin)                             */}
          {/* ========================================================= */}
          {isAssignModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
              <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="text-base font-bold text-slate-900">Assign Teacher to Course</h3>
                  <button
                    onClick={() => setIsAssignModalOpen(false)}
                    className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <form onSubmit={handleAssignTeacher} className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Select Instructor</label>
                    <div className="relative mb-2">
                      <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                      <Input
                        type="text"
                        placeholder="Search teacher by name or email..."
                        value={teacherSearch}
                        onChange={(e) => setTeacherSearch(e.target.value)}
                        className="h-8 pl-8 text-xs"
                      />
                    </div>
                    <Select
                      value={selectedTeacherId}
                      onChange={(e) => setSelectedTeacherId(e.target.value)}
                      required
                      className="h-9 text-xs"
                    >
                      <option value="">-- Choose Instructor --</option>
                      {allRegisteredTeachers
                        .filter((t) => {
                          const q = teacherSearch.toLowerCase();
                          const n = `${t.firstName} ${t.lastName}`.toLowerCase();
                          return n.includes(q) || t.email.toLowerCase().includes(q);
                        })
                        .map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.firstName} {t.lastName} ({t.email})
                          </option>
                        ))}
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Assignment Notes (Optional)</label>
                    <Input
                      type="text"
                      placeholder="e.g. Lead Instructor for Term 1"
                      value={assignNotes}
                      onChange={(e) => setAssignNotes(e.target.value)}
                      className="h-9 text-xs"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsAssignModalOpen(false)}
                      className="h-9 text-xs"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={assignLoading || !selectedTeacherId}
                      className="h-9 text-xs bg-blue-900 hover:bg-blue-800 text-white"
                    >
                      {assignLoading ? 'Assigning...' : 'Assign Teacher'}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* MODAL: REMOVE TEACHER CONFIRMATION                        */}
          {/* ========================================================= */}
          {teacherToRemove && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
              <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
                <div className="flex items-center gap-3 text-rose-600">
                  <div className="h-10 w-10 rounded-full bg-rose-100 flex items-center justify-center shrink-0">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Remove Teacher Assignment</h3>
                    <p className="text-[11px] text-slate-500">Unassign instructor from this course</p>
                  </div>
                </div>
                <p className="text-xs text-slate-600">
                  Are you sure you want to unassign this teacher? They will lose write access to this course syllabus and live Zoom sessions.
                </p>
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setTeacherToRemove(null)}
                    className="h-8 text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={handleRemoveTeacher}
                    disabled={removeLoading}
                    className="h-8 text-xs"
                  >
                    {removeLoading ? 'Removing...' : 'Confirm Remove'}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* MODAL: ENROLL STUDENT                                     */}
          {/* ========================================================= */}
          {isEnrollModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
              <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-lg bg-blue-50 text-blue-900 flex items-center justify-center">
                      <UserPlus className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">Enroll Student</h3>
                      <p className="text-[11px] text-slate-500">Course: {course?.code} • {course?.title}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsEnrollModalOpen(false)}
                    className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {enrollError && <ErrorMessage message={enrollError} />}

                <form onSubmit={handleEnrollStudent} className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Filter Student Candidates</label>
                    <div className="relative mb-2">
                      <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                      <Input
                        type="text"
                        placeholder="Search by name, student code, email..."
                        value={studentSearchInput}
                        onChange={(e) => setStudentSearchInput(e.target.value)}
                        className="h-8 pl-8 text-xs"
                      />
                    </div>
                    <Select
                      value={selectedStudentId}
                      onChange={(e) => setSelectedStudentId(e.target.value)}
                      required
                      className="h-9 text-xs"
                    >
                      <option value="">-- Choose Registered Student --</option>
                      {availableStudents
                        .filter((u) => {
                          const q = studentSearchInput.toLowerCase();
                          const n = `${u.firstName || ''} ${u.lastName || ''}`.toLowerCase();
                          const c = (u.userCode || '').toLowerCase();
                          const em = (u.email || '').toLowerCase();
                          return n.includes(q) || c.includes(q) || em.includes(q);
                        })
                        .map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.firstName} {u.lastName} ({u.userCode || 'STU'} • {u.email})
                          </option>
                        ))}
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Learning Mode</label>
                      <Select
                        value={enrollLearningMode}
                        onChange={(e) =>
                          setEnrollLearningMode(e.target.value as StudentEnrollmentLearningMode)
                        }
                        className="h-9 text-xs"
                      >
                        <option value="hybrid">Hybrid (Class & Zoom)</option>
                        <option value="physical">Physical Classroom</option>
                        <option value="online">Online Virtual</option>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Tuition Fee</label>
                      <Input
                        type="text"
                        disabled
                        value={course?.feeLKR ? formatLKR(course.feeLKR) : 'Free / Included'}
                        className="h-9 text-xs font-mono bg-slate-50"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Enrollment Remarks (Optional)</label>
                    <Input
                      type="text"
                      placeholder="e.g. Center walk-in registration"
                      value={enrollNotes}
                      onChange={(e) => setEnrollNotes(e.target.value)}
                      className="h-9 text-xs"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsEnrollModalOpen(false)}
                      className="h-9 text-xs"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={enrollLoading || !selectedStudentId}
                      className="h-9 text-xs bg-blue-900 hover:bg-blue-800 text-white"
                    >
                      {enrollLoading ? 'Enrolling...' : 'Confirm Enrollment'}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* MODAL: UNENROLL STUDENT CONFIRMATION                      */}
          {/* ========================================================= */}
          {enrollmentToCancel && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
              <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
                <div className="flex items-center gap-3 text-rose-600">
                  <div className="h-10 w-10 rounded-full bg-rose-100 flex items-center justify-center shrink-0">
                    <UserX className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Unenroll Student</h3>
                    <p className="text-[11px] text-slate-500">Cancel course registration</p>
                  </div>
                </div>
                <p className="text-xs text-slate-600">
                  Are you sure you want to unenroll{' '}
                  <span className="font-bold text-slate-900">
                    {enrollmentToCancel.student?.firstName} {enrollmentToCancel.student?.lastName}
                  </span>{' '}
                  from this course?
                </p>
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setEnrollmentToCancel(null)}
                    className="h-8 text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={handleCancelEnrollment}
                    disabled={cancelLoading}
                    className="h-8 text-xs"
                  >
                    {cancelLoading ? 'Cancelling...' : 'Confirm Unenroll'}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* MODAL: RECORD TUITION PAYMENT                             */}
          {/* ========================================================= */}
          {isRecordPaymentModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
              <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center">
                      <CreditCard className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">Record Tuition Payment</h3>
                      <p className="text-[11px] text-slate-500">{course?.code} • {course?.title}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsRecordPaymentModalOpen(false)}
                    className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {recordPaymentError && <ErrorMessage message={recordPaymentError} />}

                <form onSubmit={handleRecordPaymentSubmit} className="space-y-3.5">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Enrolled Student</label>
                    <Select
                      value={recordPaymentStudentId}
                      onChange={(e) => setRecordPaymentStudentId(e.target.value)}
                      required
                      className="h-9 text-xs"
                    >
                      <option value="">-- Select Student --</option>
                      {enrolledStudents.map((item) => {
                        const s = item.student;
                        const name = `${s?.firstName || ''} ${s?.lastName || ''}`.trim() || 'Student';
                        const code = s?.userCode || 'STU';
                        const val = s?.userId || s?.studentRecordId || item.enrollmentId;
                        return (
                          <option key={item.enrollmentId} value={val}>
                            {name} ({code})
                          </option>
                        );
                      })}
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Amount (LKR)</label>
                      <Input
                        type="number"
                        min="1"
                        value={recordPaymentAmount}
                        onChange={(e) => setRecordPaymentAmount(Number(e.target.value))}
                        required
                        className="h-9 text-xs font-mono font-bold"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Payment Method</label>
                      <Select
                        value={recordPaymentMethod}
                        onChange={(e) =>
                          setRecordPaymentMethod(e.target.value as PaymentMethodType)
                        }
                        className="h-9 text-xs"
                      >
                        <option value="cash_at_center">Cash at Center</option>
                        <option value="bank_transfer">Bank Transfer / Deposit</option>
                        <option value="card_online">Online Card</option>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Billing Month</label>
                      <Select
                        value={recordPaymentBillingMonth}
                        onChange={(e) => setRecordPaymentBillingMonth(e.target.value)}
                        className="h-9 text-xs"
                      >
                        {billingMonthsList.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Receipt / Ref #</label>
                      <Input
                        type="text"
                        value={recordPaymentReceiptNumber}
                        onChange={(e) => setRecordPaymentReceiptNumber(e.target.value)}
                        required
                        className="h-9 text-xs font-mono"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Internal Remarks</label>
                    <Input
                      type="text"
                      placeholder="e.g. Paid in full at front counter"
                      value={recordPaymentNotes}
                      onChange={(e) => setRecordPaymentNotes(e.target.value)}
                      className="h-9 text-xs"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsRecordPaymentModalOpen(false)}
                      className="h-9 text-xs"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={recordPaymentLoading || !recordPaymentStudentId}
                      className="h-9 text-xs bg-blue-900 hover:bg-blue-800 text-white"
                    >
                      {recordPaymentLoading ? 'Recording...' : 'Record Payment & Issue Receipt'}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* MODAL: VIEW & PRINT PAYMENT RECEIPT                       */}
          {/* ========================================================= */}
          {selectedReceiptPayment && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
              <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-lg bg-blue-50 text-blue-900 flex items-center justify-center">
                      <Receipt className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">Official Payment Receipt</h3>
                      <p className="text-[11px] text-slate-500">English Gate Language Institute</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedReceiptPayment(null)}
                    className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Printable Receipt Card */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Receipt Number
                      </span>
                      <span className="text-base font-mono font-bold text-blue-950">
                        {selectedReceiptPayment.receiptNumber}
                      </span>
                    </div>
                    <Badge
                      variant={selectedReceiptPayment.status === 'verified' ? 'success' : 'warning'}
                      className="text-xs uppercase"
                    >
                      {selectedReceiptPayment.status}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-[10px] font-semibold text-slate-400 uppercase block">Course</span>
                      <span className="font-semibold text-slate-900 block mt-0.5">
                        {selectedReceiptPayment.courseId?.title || course?.title}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">
                        {selectedReceiptPayment.courseId?.code || course?.code}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] font-semibold text-slate-400 uppercase block">Billing Month</span>
                      <span className="font-semibold text-slate-900 block mt-0.5">
                        {selectedReceiptPayment.billingMonth || 'Standard Session'}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] font-semibold text-slate-400 uppercase block">Payment Method</span>
                      <span className="font-semibold text-slate-900 block mt-0.5 capitalize">
                        {selectedReceiptPayment.paymentMethod.replace(/_/g, ' ')}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] font-semibold text-slate-400 uppercase block">Date Issued</span>
                      <span className="text-slate-700 block mt-0.5">
                        {selectedReceiptPayment.createdAt
                          ? new Date(selectedReceiptPayment.createdAt).toLocaleString()
                          : 'N/A'}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">
                        Amount Paid
                      </span>
                      <span className="text-lg font-mono font-bold text-emerald-950">
                        {formatLKR(selectedReceiptPayment.amountLKR)}
                      </span>
                    </div>
                    <div className="h-8 w-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700">
                      <Check className="h-4 w-4" />
                    </div>
                  </div>

                  {selectedReceiptPayment.notes && (
                    <div className="text-[11px] text-slate-500 italic">
                      Note: {selectedReceiptPayment.notes}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      navigator.clipboard.writeText(selectedReceiptPayment.receiptNumber);
                      setCopiedReceiptId(selectedReceiptPayment.receiptNumber);
                      setTimeout(() => setCopiedReceiptId(null), 2000);
                    }}
                    className="h-9 text-xs"
                  >
                    {copiedReceiptId ? (
                      <Check className="h-3.5 w-3.5 mr-1 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 mr-1" />
                    )}
                    {copiedReceiptId ? 'Copied' : 'Copy Ref'}
                  </Button>
                  <Button
                    type="button"
                    onClick={() => window.print()}
                    className="h-9 text-xs bg-blue-900 hover:bg-blue-800 text-white"
                  >
                    <Printer className="h-3.5 w-3.5 mr-1.5" />
                    Print Receipt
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
