'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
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
  AttendanceHistorySessionSummary,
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
import { CourseSmsBroadcastModal } from '@/components/courses/course-sms-broadcast-modal';
import { CourseThumbnailUploader } from '@/components/common/course-thumbnail-uploader';
import { ErrorMessage } from '@/components/common/error-message';
import { LoadingIndicator } from '@/components/common/loading-indicator';
import { formatLKR } from '@/lib/utils';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  BookOpen,
  Layers,
  ClipboardCheck,
  CreditCard,
  Users,
  CheckCircle2,
  XCircle,
  AlertCircle,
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
  Upload,
  FileText,
  ImageIcon,
  Sparkles,
  MessageSquare,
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
  const [isSmsModalOpen, setIsSmsModalOpen] = useState(false);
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
  const [attendanceSaveStatus, setAttendanceSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [attendanceLastSavedAt, setAttendanceLastSavedAt] = useState<string | null>(null);
  const [attendanceSavingStudentId, setAttendanceSavingStudentId] = useState<string | null>(null);
  const attendanceNoteDebounceTimerRef = useRef<Record<string, NodeJS.Timeout>>({});
  const [attendanceViewMode, setAttendanceViewMode] = useState<'roster' | 'history'>('roster');
  const [courseAttendanceHistory, setCourseAttendanceHistory] = useState<AttendanceHistorySessionSummary[]>([]);
  const [loadingCourseHistory, setLoadingCourseHistory] = useState(false);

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
  const [recordPaymentSlipUrl, setRecordPaymentSlipUrl] = useState('');
  const [recordPaymentLoading, setRecordPaymentLoading] = useState(false);
  const [recordPaymentError, setRecordPaymentError] = useState<string | null>(null);
  const slipFileInputRef = useRef<HTMLInputElement | null>(null);

  // Receipt & Slip Modals
  const [selectedReceiptPayment, setSelectedReceiptPayment] = useState<PaymentRecord | null>(null);
  const [previewSlipPayment, setPreviewSlipPayment] = useState<PaymentRecord | null>(null);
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
        classDate: c.classDate || '',
        classTime: c.classTime || '',
        deliveryMode: c.deliveryMode,
        feeLKR: c.feeLKR,
        status: c.status,
        teacherId: firstActiveTeacherId || '',
        whatIsIncluded: Array.isArray(c.whatIsIncluded) ? c.whatIsIncluded : [],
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

  // 3b. Fetch Past Attendance History Sessions (Admin & Center Manager)
  const loadCourseAttendanceHistory = useCallback(async () => {
    if (!courseId) return;
    setLoadingCourseHistory(true);
    try {
      const res = await attendanceService.getCourseAttendanceHistory(courseId);
      setCourseAttendanceHistory(res.data || []);
    } catch {
      // Non-fatal
    } finally {
      setLoadingCourseHistory(false);
    }
  }, [courseId]);

  useEffect(() => {
    if (activeTab === 'attendance') {
      loadCourseAttendanceHistory();
    }
  }, [activeTab, loadCourseAttendanceHistory]);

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
  const handleAddIncludedItemEdit = () => {
    setEditForm((prev) => ({
      ...prev,
      whatIsIncluded: [...(prev.whatIsIncluded || []), ''],
    }));
  };

  const handleUpdateIncludedItemEdit = (index: number, val: string) => {
    setEditForm((prev) => {
      const list = [...(prev.whatIsIncluded || [])];
      list[index] = val;
      return { ...prev, whatIsIncluded: list };
    });
  };

  const handleRemoveIncludedItemEdit = (index: number) => {
    setEditForm((prev) => ({
      ...prev,
      whatIsIncluded: (prev.whatIsIncluded || []).filter((_, i) => i !== index),
    }));
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditLoading(true);
    setGlobalError(null);
    try {
      const payload: UpdateCoursePayload = {
        ...editForm,
        whatIsIncluded: (editForm.whatIsIncluded || []).map((s) => s.trim()).filter(Boolean),
      };
      const res = await coursesApi.updateCourse(courseId, payload);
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
  // ATTENDANCE MARKING HANDLERS (Auto-save, Present & Absent only)
  // ==========================================
  const handleSetStudentAttendanceStatus = async (studentId: string, status: 'PRESENT' | 'ABSENT') => {
    if (!courseId) return;
    const currentNotes = attendanceRecords[studentId]?.notes || '';

    // Optimistic UI update
    setAttendanceRecords((prev) => ({
      ...prev,
      [studentId]: {
        status,
        notes: currentNotes,
      },
    }));
    setAttendanceSaveStatus('saving');
    setAttendanceSavingStudentId(studentId);
    setAttendanceError(null);

    try {
      await attendanceService.markCourseAttendance({
        courseId,
        date: attendanceDate,
        sessionType: attendanceSessionType,
        records: [
          {
            studentId,
            status,
            notes: currentNotes,
          },
        ],
      });
      setAttendanceSaveStatus('saved');
      setAttendanceLastSavedAt(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
    } catch (err: any) {
      setAttendanceSaveStatus('error');
      setAttendanceError(err.message || 'Failed to auto-save attendance');
    } finally {
      setAttendanceSavingStudentId(null);
    }
  };

  const handleSetStudentAttendanceNote = (studentId: string, notes: string) => {
    const currentStatus = attendanceRecords[studentId]?.status || 'NOT_MARKED';
    setAttendanceRecords((prev) => ({
      ...prev,
      [studentId]: {
        status: currentStatus,
        notes,
      },
    }));

    if (currentStatus === 'PRESENT' || currentStatus === 'ABSENT') {
      if (attendanceNoteDebounceTimerRef.current[studentId]) {
        clearTimeout(attendanceNoteDebounceTimerRef.current[studentId]);
      }
      attendanceNoteDebounceTimerRef.current[studentId] = setTimeout(async () => {
        if (!courseId) return;
        setAttendanceSaveStatus('saving');
        try {
          await attendanceService.markCourseAttendance({
            courseId,
            date: attendanceDate,
            sessionType: attendanceSessionType,
            records: [
              {
                studentId,
                status: currentStatus as 'PRESENT' | 'ABSENT',
                notes,
              },
            ],
          });
          setAttendanceSaveStatus('saved');
          setAttendanceLastSavedAt(
            new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
          );
        } catch {
          setAttendanceSaveStatus('error');
        }
      }, 600);
    }
  };

  const handleCourseMarkAll = async (status: 'PRESENT' | 'ABSENT') => {
    if (!attendanceSheet || !courseId) return;
    const updated: Record<string, { status: AttendanceStatus; notes: string }> = {};
    const recordsToSubmit: { studentId: string; status: 'PRESENT' | 'ABSENT'; notes: string }[] = [];

    attendanceSheet.students.forEach((s) => {
      const notes = attendanceRecords[s.studentId]?.notes || s.notes || '';
      updated[s.studentId] = {
        status,
        notes,
      };
      recordsToSubmit.push({
        studentId: s.studentId,
        status,
        notes,
      });
    });

    setAttendanceRecords(updated);
    setAttendanceSaveStatus('saving');
    setAttendanceError(null);

    try {
      const res = await attendanceService.markCourseAttendance({
        courseId,
        date: attendanceDate,
        sessionType: attendanceSessionType,
        records: recordsToSubmit,
      });
      setAttendanceSheet(res.data);
      setAttendanceSaveStatus('saved');
      setAttendanceLastSavedAt(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
      setAttendanceSuccess(`All ${recordsToSubmit.length} students marked ${status} and auto-saved.`);
      setTimeout(() => setAttendanceSuccess(null), 3000);
    } catch (err: any) {
      setAttendanceSaveStatus('error');
      setAttendanceError(err.message || 'Failed to auto-save attendance');
    }
  };

  // Auto-mark other students as ABSENT while preserving already marked Present students and auto-save
  const handleCourseAutoMarkOtherAbsent = async () => {
    if (!attendanceSheet || !courseId) return;
    let autoMarkedCount = 0;
    let preservedCount = 0;
    const updated: Record<string, { status: AttendanceStatus; notes: string }> = {};
    const recordsToSubmit: { studentId: string; status: 'PRESENT' | 'ABSENT'; notes: string }[] = [];

    attendanceSheet.students.forEach((s) => {
      const current = attendanceRecords[s.studentId];
      const curStatus = current?.status || s.status;
      const notes = current?.notes || s.notes || '';

      if (curStatus === 'PRESENT') {
        updated[s.studentId] = {
          status: 'PRESENT',
          notes,
        };
        recordsToSubmit.push({
          studentId: s.studentId,
          status: 'PRESENT',
          notes,
        });
        preservedCount++;
      } else {
        updated[s.studentId] = {
          status: 'ABSENT',
          notes,
        };
        recordsToSubmit.push({
          studentId: s.studentId,
          status: 'ABSENT',
          notes,
        });
        autoMarkedCount++;
      }
    });

    setAttendanceRecords(updated);
    setAttendanceSaveStatus('saving');
    setAttendanceError(null);

    try {
      const res = await attendanceService.markCourseAttendance({
        courseId,
        date: attendanceDate,
        sessionType: attendanceSessionType,
        records: recordsToSubmit,
      });
      setAttendanceSheet(res.data);
      setAttendanceSaveStatus('saved');
      setAttendanceLastSavedAt(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
      setAttendanceSuccess(
        `Auto-marked ${autoMarkedCount} student(s) as ABSENT (${preservedCount} kept Present) and auto-saved.`
      );
      setTimeout(() => setAttendanceSuccess(null), 3000);
    } catch (err: any) {
      setAttendanceSaveStatus('error');
      setAttendanceError(err.message || 'Failed to auto-save attendance');
    }
  };

  const handleCourseClearAll = () => {
    if (!attendanceSheet) return;
    const updated: Record<string, { status: AttendanceStatus; notes: string }> = {};
    attendanceSheet.students.forEach((s) => {
      updated[s.studentId] = {
        status: 'NOT_MARKED',
        notes: attendanceRecords[s.studentId]?.notes || '',
      };
    });
    setAttendanceRecords(updated);
  };

  const courseAttendanceStats = useMemo(() => {
    if (!attendanceSheet) {
      return { totalEnrolled: 0, present: 0, absent: 0, rate: 0, paid: 0, unpaid: 0 };
    }
    const totalEnrolled = attendanceSheet.students.length;
    let present = 0;
    let absent = 0;
    let paid = 0;
    let unpaid = 0;

    attendanceSheet.students.forEach((s) => {
      if (s.isPaid) paid++;
      else unpaid++;
    });

    Object.values(attendanceRecords).forEach((r) => {
      if (r.status === 'PRESENT') present++;
      else if (r.status === 'ABSENT') absent++;
    });

    const totalMarked = present + absent;
    const rate = totalMarked > 0 ? Math.round((present / totalMarked) * 100) : 0;
    return { totalEnrolled, present, absent, rate, paid, unpaid };
  }, [attendanceSheet, attendanceRecords]);

  // ==========================================
  // PAYMENT MANAGEMENT HANDLERS
  // ==========================================
  const handleOpenRecordPaymentModal = () => {
    setIsRecordPaymentModalOpen(true);
    setRecordPaymentError(null);
    const initialStudentId =
      enrolledStudents[0]?.student?.studentRecordId || enrolledStudents[0]?.student?.userId || '';
    setRecordPaymentStudentId(initialStudentId);
    setRecordPaymentAmount(course?.feeLKR || 0);
    setRecordPaymentMethod('cash_at_center');
    setRecordPaymentBillingMonth(currentBillingMonth);
    setRecordPaymentReceiptNumber(`REC-${Date.now().toString().slice(-6)}`);
    setRecordPaymentStatus('verified');
    setRecordPaymentSlipUrl('');
    setRecordPaymentNotes('');
  };

  const handleSlipUploadUnified = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setRecordPaymentError('Slip file size exceeds 5MB limit.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      const result = uploadEvent.target?.result as string;
      if (result) {
        setRecordPaymentSlipUrl(result);
        setRecordPaymentError(null);
      }
    };
    reader.readAsDataURL(file);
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
        slipUrl: recordPaymentSlipUrl || undefined,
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
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsSmsModalOpen(true)}
              className="h-9 gap-1.5 text-xs border-blue-200 text-[#2563eb] hover:bg-blue-50 shadow-2xs font-bold cursor-pointer"
            >
              <MessageSquare className="h-4 w-4" />
              <span>Broadcast SMS</span>
            </Button>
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
                className="h-9 gap-1.5 text-xs bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#102d52] hover:to-[#2563eb] text-white shadow-sm shadow-[#0c2340]/20 font-bold"
              >
                <Plus className="h-4 w-4" />
                Record Payment
              </Button>
            )}
            {activeTab === 'students' && (
              <Button
                size="sm"
                onClick={handleOpenEnrollModal}
                className="h-9 gap-1.5 text-xs bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#102d52] hover:to-[#2563eb] text-white shadow-sm shadow-[#0c2340]/20 font-bold"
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
            <Card className="border-slate-200 shadow-md bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#60a5fa] text-white overflow-hidden">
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
                      <Badge
                        variant={course.status === 'ACTIVE' ? 'success' : 'warning'}
                        className="text-[10px]"
                      >
                        {course.status}
                      </Badge>
                      {(course.classDate || course.classTime) && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-white/15 text-blue-100 border border-white/20">
                          <Calendar className="h-3 w-3" />
                          <span>
                            {course.classDate ? course.classDate : ''}
                            {course.classDate && course.classTime ? ' • ' : ''}
                            {course.classTime ? course.classTime : ''}
                          </span>
                        </span>
                      )}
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
                  ? 'border-[#2563eb] text-[#2563eb] bg-blue-50/60'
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
                  ? 'border-[#2563eb] text-[#2563eb] bg-blue-50/60'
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
                        className="h-8 gap-1.5 text-xs text-[#2563eb] border-blue-200 hover:bg-blue-50"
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
                          Class Days (Schedule)
                        </span>
                        <span className="text-xs font-semibold text-[#2563eb] mt-0.5 flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-blue-800 shrink-0" />
                          <span>{course.classDate || 'Not specified'}</span>
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                          Class Time (Session)
                        </span>
                        <span className="text-xs font-semibold text-[#2563eb] mt-0.5 flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-blue-800 shrink-0" />
                          <span>{course.classTime || 'Not specified'}</span>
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

                    {/* What is Included Section */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          <span>What is Included in This Course</span>
                        </h4>
                        {role === 'ADMIN' && (
                          <button
                            type="button"
                            onClick={() => setIsEditModalOpen(true)}
                            className="text-[11px] font-semibold text-[#2563eb] hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <Edit className="h-3 w-3" />
                            Edit Deliverables
                          </button>
                        )}
                      </div>

                      {course.whatIsIncluded && course.whatIsIncluded.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                          {course.whatIsIncluded.map((item, idx) => (
                            <div key={idx} className="flex items-start gap-2 text-xs text-slate-700 bg-white p-2.5 rounded-lg border border-slate-200/70 shadow-2xs">
                              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                              <span className="font-medium">{item}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-3.5 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 text-center text-slate-400 text-xs">
                          No included deliverables specified yet.
                          {role === 'ADMIN' && (
                            <button
                              type="button"
                              onClick={() => setIsEditModalOpen(true)}
                              className="ml-1 text-[#2563eb] font-semibold hover:underline cursor-pointer"
                            >
                              Add items now
                            </button>
                          )}
                        </div>
                      )}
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
                          <CreditCard className="h-5 w-5 text-[#2563eb] shrink-0" />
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
                        className="h-8 gap-1.5 text-xs bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white shadow-md shadow-blue-500/20"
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
          {/* TAB 3 CONTENT: ATTENDANCE MANAGEMENT                      */}
          {/* ========================================================= */}
          {activeTab === 'attendance' && (
            <div className="space-y-6">
              {/* Sub-navigation: Roll-Call vs Past Attendance History */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-3 gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAttendanceViewMode('roster')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                      attendanceViewMode === 'roster'
                        ? 'bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <ClipboardCheck className="h-3.5 w-3.5" />
                    <span>Daily Roll-Call Roster</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAttendanceViewMode('history');
                      loadCourseAttendanceHistory();
                    }}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                      attendanceViewMode === 'history'
                        ? 'bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <History className="h-3.5 w-3.5" />
                    <span>Past Attendance Sessions</span>
                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 font-mono">
                      {courseAttendanceHistory.length}
                    </Badge>
                  </button>
                </div>

                <Badge variant="outline" className="text-[10px] text-indigo-700 bg-indigo-50 border-indigo-200 font-semibold w-fit">
                  Admin & Center Manager Access
                </Badge>
              </div>

              {attendanceViewMode === 'history' ? (
                /* Past Attendance History View */
                <Card className="border-slate-200 shadow-xs bg-white">
                  <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-slate-100">
                    <div>
                      <CardTitle className="text-base font-bold text-slate-900">
                        Past Attendance Sessions History
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Review all past attendance roll-calls recorded for this course. Click any session to open its sheet.
                      </CardDescription>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={loadCourseAttendanceHistory}
                      disabled={loadingCourseHistory}
                      className="text-xs gap-1.5"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${loadingCourseHistory ? 'animate-spin' : ''}`} />
                      Refresh History
                    </Button>
                  </CardHeader>
                  <CardContent className="p-0">
                    {loadingCourseHistory ? (
                      <div className="py-16">
                        <LoadingIndicator message="Loading past attendance sessions..." />
                      </div>
                    ) : courseAttendanceHistory.length === 0 ? (
                      <div className="py-16 text-center text-slate-400 space-y-2">
                        <Calendar className="h-10 w-10 text-slate-300 mx-auto" />
                        <p className="text-xs font-bold text-slate-700">No past attendance sessions recorded</p>
                        <p className="text-[11px] text-slate-400">
                          Sessions recorded in the roll-call will appear here with full stats.
                        </p>
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {courseAttendanceHistory.map((h, idx) => (
                          <div
                            key={idx}
                            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-extrabold text-sm text-slate-900 font-mono">
                                  {h.date}
                                </span>
                                <Badge variant="outline" className="text-[10px]">
                                  {h.sessionType === 'ONLINE' ? 'Zoom (Online)' : 'Classroom (Physical)'}
                                </Badge>
                                <Badge
                                  variant={h.attendanceRate >= 75 ? 'success' : 'warning'}
                                  className="text-[10px]"
                                >
                                  {h.attendanceRate}% Attendance
                                </Badge>
                              </div>
                              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                                <span className="text-emerald-700 font-semibold">
                                  Present: {h.presentCount}
                                </span>
                                <span className="text-rose-700 font-semibold">
                                  Absent: {h.absentCount}
                                </span>
                                <span className="text-slate-400">/ Total Enrolled: {h.totalEnrolled}</span>
                              </div>
                              {h.lastMarkedBy && (
                                <p className="text-[10px] text-slate-400 font-mono">
                                  Recorded by {h.lastMarkedBy.firstName} ({h.lastMarkedBy.role})
                                </p>
                              )}
                            </div>

                            <Button
                              size="sm"
                              onClick={() => {
                                setAttendanceDate(h.date);
                                setAttendanceViewMode('roster');
                              }}
                              className="text-xs gap-1.5 shrink-0 bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white shadow-md shadow-blue-500/20 font-semibold"
                            >
                              <span>View Past Sheet</span>
                              <ArrowRight className="h-3 w-3" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ) : (
                <>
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

                    {/* Action buttons (Auto-saved) */}
                    <div className="flex flex-wrap items-center gap-2 pt-2 lg:pt-0">
                      {attendanceSaveStatus === 'saving' && (
                        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200 shadow-xs">
                          <RefreshCw className="h-3 w-3 animate-spin text-blue-600" />
                          <span>Auto-saving...</span>
                        </div>
                      )}
                      {attendanceSaveStatus === 'saved' && (
                        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-xs">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Auto-saved {attendanceLastSavedAt ? `(${attendanceLastSavedAt})` : ''}</span>
                        </div>
                      )}
                      {attendanceSaveStatus === 'error' && (
                        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-red-50 text-red-800 border border-red-200 shadow-xs">
                          <AlertCircle className="h-3.5 w-3.5 text-red-600" />
                          <span>Auto-save failed</span>
                        </div>
                      )}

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
                        title="Keep already marked students (Present) and automatically mark all other unmarked students as ABSENT"
                      >
                        <XCircle className="h-4 w-4" />
                        MARK ABSENT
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

              {/* Attendance KPI Cards (Present & Absent only) */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <Card className="p-3 border-slate-200 shadow-xs bg-white">
                  <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">
                    Total Enrolled
                  </span>
                  <span className="text-xl font-bold text-slate-900 mt-1 block">
                    {courseAttendanceStats.totalEnrolled}
                  </span>
                  <div className="flex items-center gap-1.5 mt-1 text-[10px] font-bold">
                    <span className="text-emerald-700 bg-emerald-50 px-1 py-0.2 rounded border border-emerald-200">
                      {courseAttendanceStats.paid} Paid
                    </span>
                    <span className="text-rose-700 bg-rose-50 px-1 py-0.2 rounded border border-rose-200">
                      {courseAttendanceStats.unpaid} Unpaid
                    </span>
                  </div>
                </Card>

                <Card className="p-3 border-emerald-200 shadow-xs bg-emerald-50/50">
                  <span className="text-[10px] font-semibold text-emerald-700 uppercase tracking-wider block">
                    Present
                  </span>
                  <span className="text-xl font-bold text-emerald-800 mt-1 block">
                    {courseAttendanceStats.present}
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
                      Mark students Present or Absent individually, apply auto absent for unmarked students, and enter session remarks. Attendance is auto-saved.
                    </CardDescription>
                  </div>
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
                            <TableHead className="w-36">Tuition Fee</TableHead>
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
                                  <div className="h-8 w-8 rounded-full bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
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
                                <TableCell className="font-mono text-xs font-bold text-[#2563eb]">
                                  {s.userCode || s.isidNumber || 'STU'}
                                </TableCell>
                                <TableCell>
                                  <span className="font-semibold text-xs text-slate-900 block">
                                    {s.firstName} {s.lastName}
                                  </span>
                                  <span className="text-[11px] text-slate-500 block">{s.email}</span>
                                </TableCell>
                                <TableCell>
                                  {s.paymentStatus === 'PAID' && (
                                    <span
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-2xs"
                                      title={s.paymentDetails?.receiptNumber ? `Tuition Paid (Receipt #${s.paymentDetails.receiptNumber})` : 'Tuition Paid'}
                                    >
                                      <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                                      PAID {s.paymentDetails?.receiptNumber ? `(${s.paymentDetails.receiptNumber})` : ''}
                                    </span>
                                  )}
                                  {s.paymentStatus === 'NOT_PAID' && (
                                    <span
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300 shadow-2xs"
                                      title="Tuition unpaid for this billing cycle"
                                    >
                                      <AlertCircle className="h-3 w-3 text-rose-600" />
                                      NOT PAID
                                    </span>
                                  )}
                                  {s.paymentStatus === 'PENDING' && (
                                    <span
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300 shadow-2xs"
                                      title="Bank slip / payment pending verification"
                                    >
                                      <Clock className="h-3 w-3 text-amber-600" />
                                      PENDING
                                    </span>
                                  )}
                                  {s.paymentStatus === 'FREE' && (
                                    <span
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-300 shadow-2xs"
                                    >
                                      <Sparkles className="h-3 w-3 text-blue-600" />
                                      FREE
                                    </span>
                                  )}
                                  {!s.paymentStatus && (
                                    <span className="text-[11px] text-slate-400 font-mono">-</span>
                                  )}
                                </TableCell>
                                <TableCell>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleSetStudentAttendanceStatus(s.studentId, 'PRESENT')}
                                      disabled={attendanceSavingStudentId === s.studentId}
                                      className={`px-2.5 py-1 text-[11px] font-bold rounded transition-colors cursor-pointer ${
                                        current.status === 'PRESENT'
                                          ? 'bg-emerald-600 text-white shadow-xs'
                                          : 'bg-slate-100 text-slate-600 hover:bg-emerald-100 hover:text-emerald-800'
                                      }`}
                                    >
                                      Present
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleSetStudentAttendanceStatus(s.studentId, 'ABSENT')}
                                      disabled={attendanceSavingStudentId === s.studentId}
                                      className={`px-2.5 py-1 text-[11px] font-bold rounded transition-colors cursor-pointer ${
                                        current.status === 'ABSENT'
                                          ? 'bg-rose-600 text-white shadow-xs'
                                          : 'bg-slate-100 text-slate-600 hover:bg-rose-100 hover:text-rose-800'
                                      }`}
                                    >
                                      Absent
                                    </button>
                                    {attendanceSavingStudentId === s.studentId && (
                                      <RefreshCw className="h-3 w-3 animate-spin text-blue-600" />
                                    )}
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
            </>
          )}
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
                    <div className="h-10 w-10 rounded-xl bg-blue-50 text-[#2563eb] flex items-center justify-center">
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
                      className="h-8 gap-1.5 text-xs bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white shadow-md shadow-blue-500/20"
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
                        className="mt-3 h-8 gap-1.5 text-xs bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white shadow-md shadow-blue-500/20"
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
                                    <div className="h-7 w-7 rounded-full bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white flex items-center justify-center text-[10px] font-bold overflow-hidden shrink-0">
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
                                  <div className="flex flex-col items-start gap-1">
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
                                    {p.slipUrl && (
                                      <button
                                        type="button"
                                        onClick={() => setPreviewSlipPayment(p)}
                                        className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 hover:text-[#2563eb] hover:underline"
                                        title="View Bank Deposit Slip"
                                      >
                                        <FileText className="h-3 w-3" />
                                        <span>View Slip</span>
                                      </button>
                                    )}
                                  </div>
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
                                      className="h-7 text-xs text-[#2563eb] hover:bg-blue-50"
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
                    className="h-8 gap-1.5 text-xs bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white shadow-md shadow-blue-500/20"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Enroll Student
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setIsSmsModalOpen(true)}
                    className="h-8 gap-1.5 text-xs border-blue-200 text-[#2563eb] hover:bg-blue-50 shadow-2xs cursor-pointer"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>Broadcast SMS</span>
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
                                <div className="h-8 w-8 rounded-full bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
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
                              <TableCell className="font-mono text-xs font-bold text-[#2563eb]">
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
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto">
              <div className="w-full max-w-xl max-h-[90vh] rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 my-8 flex flex-col">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 shrink-0">
                  <h3 className="text-base font-bold text-slate-900">Edit Course Specifications</h3>
                  <button
                    onClick={() => setIsEditModalOpen(false)}
                    className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <form onSubmit={handleEditSubmit} className="space-y-4 overflow-y-auto pr-1 flex-1">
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
                        <option value="HYBRID">Hybrid (Online &amp; Physical)</option>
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

                  {/* Class Days & Session Time */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg bg-blue-50/50 border border-blue-100">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-[#2563eb]" />
                        <span>Class Days (Schedule)</span>
                      </label>
                      <Input
                        type="text"
                        placeholder="e.g. Monday, Friday or Saturday & Sunday"
                        value={editForm.classDate || ''}
                        onChange={(e) =>
                          setEditForm((prev) => ({ ...prev, classDate: e.target.value }))
                        }
                        className="h-9 text-xs bg-white"
                      />
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => {
                              const fullName: Record<string, string> = {
                                Mon: 'Monday',
                                Tue: 'Tuesday',
                                Wed: 'Wednesday',
                                Thu: 'Thursday',
                                Fri: 'Friday',
                                Sat: 'Saturday',
                                Sun: 'Sunday',
                              };
                              const name = fullName[d] || d;
                              const cur = (editForm.classDate || '')
                                .split(',')
                                .map((s) => s.trim())
                                .filter(Boolean);
                              const next = cur.includes(name)
                                ? cur.filter((x) => x !== name)
                                : [...cur, name];
                              setEditForm((prev) => ({ ...prev, classDate: next.join(', ') }));
                            }}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-medium border ${
                              (editForm.classDate || '').includes(d)
                                ? 'bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white border-[#2563eb]'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            {d}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-[#2563eb]" />
                        <span>Class Time</span>
                      </label>
                      <Input
                        type="text"
                        placeholder="e.g. 8.30 am, 1.30 pm"
                        value={editForm.classTime || ''}
                        onChange={(e) =>
                          setEditForm((prev) => ({ ...prev, classTime: e.target.value }))
                        }
                        className="h-9 text-xs bg-white"
                      />
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {['8.30 am', '1.30 pm', '8:30 AM - 11:30 AM', '1:30 PM - 4:30 PM'].map(
                          (t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() =>
                                setEditForm((prev) => ({ ...prev, classTime: t }))
                              }
                              className={`px-1.5 py-0.5 rounded text-[10px] font-medium border ${
                                editForm.classTime === t
                                  ? 'bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white border-[#2563eb]'
                                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              {t}
                            </button>
                          )
                        )}
                      </div>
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

                  {/* What is Included (Multi Inputs) */}
                  <div className="space-y-3 pt-3 border-t border-slate-100">
                    <div className="flex items-center justify-between">
                      <div>
                        <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          <span>What is Included (Deliverables & Materials)</span>
                        </label>
                        <p className="text-[11px] text-slate-500">
                          Configure live sessions, certifications, lesson PDFs, and perks included in this course.
                        </p>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleAddIncludedItemEdit}
                        className="text-xs h-7.5 text-[#2563eb] border-blue-200 hover:bg-blue-50 font-semibold gap-1 shrink-0"
                      >
                        <Plus className="h-3 w-3" />
                        Add Item
                      </Button>
                    </div>

                    <div className="space-y-2">
                      {(!editForm.whatIsIncluded || editForm.whatIsIncluded.length === 0) ? (
                        <div className="p-3 text-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70 text-slate-400 text-xs">
                          No included items added yet. Click &quot;Add Item&quot; to specify deliverables.
                        </div>
                      ) : (
                        editForm.whatIsIncluded.map((item, idx) => (
                          <div key={idx} className="flex items-center gap-2">
                            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-600 shrink-0">
                              {idx + 1}
                            </span>
                            <Input
                              type="text"
                              value={item}
                              onChange={(e) => handleUpdateIncludedItemEdit(idx, e.target.value)}
                              placeholder={`e.g. ${
                                idx === 0
                                  ? 'Interactive Live Zoom Virtual Lectures'
                                  : idx === 1
                                  ? 'Official Institute Certificate of Completion'
                                  : 'Comprehensive PDF Grammar Handouts'
                              }`}
                              className="text-xs h-8.5"
                            />
                            <button
                              type="button"
                              onClick={() => handleRemoveIncludedItemEdit(idx)}
                              className="flex h-8.5 w-8.5 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition-colors shrink-0"
                              title="Remove item"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 shrink-0">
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
                      className="h-9 text-xs bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white shadow-md shadow-blue-500/20"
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
                      className="h-9 text-xs bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white shadow-md shadow-blue-500/20"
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
                    <div className="h-8 w-8 rounded-lg bg-blue-50 text-[#2563eb] flex items-center justify-center">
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
                      className="h-9 text-xs bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white shadow-md shadow-blue-500/20"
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
                        const val = s?.studentRecordId || s?.userId || item.enrollmentId;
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

                  {recordPaymentMethod === 'bank_transfer' && (
                    <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-[#2563eb] flex items-center gap-1.5">
                          <FileText className="h-4 w-4 text-blue-700" />
                          <span>Bank Deposit Slip (Photo or PDF)</span>
                        </label>
                        {recordPaymentSlipUrl && (
                          <button
                            type="button"
                            onClick={() => setRecordPaymentSlipUrl('')}
                            className="text-[10px] text-red-600 hover:underline"
                          >
                            Remove file
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          ref={slipFileInputRef}
                          type="file"
                          accept="image/*,application/pdf"
                          onChange={handleSlipUploadUnified}
                          className="hidden"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => slipFileInputRef.current?.click()}
                          className="text-xs h-8 gap-1.5 bg-white border-blue-200 text-[#2563eb] font-semibold"
                        >
                          <Upload className="h-3.5 w-3.5" />
                          <span>{recordPaymentSlipUrl ? 'Change Slip' : 'Upload Slip'}</span>
                        </Button>
                        <Input
                          type="text"
                          placeholder="Or enter deposit reference / slip URL..."
                          value={recordPaymentSlipUrl.startsWith('data:') ? 'Attached Slip File' : recordPaymentSlipUrl}
                          onChange={(e) => setRecordPaymentSlipUrl(e.target.value)}
                          disabled={recordPaymentSlipUrl.startsWith('data:')}
                          className="text-xs h-8 bg-white"
                        />
                      </div>

                      {recordPaymentSlipUrl && recordPaymentSlipUrl.startsWith('data:image') && (
                        <div className="mt-2 h-20 w-32 rounded-lg border border-slate-200 overflow-hidden bg-white shadow-2xs">
                          <img src={recordPaymentSlipUrl} alt="Slip preview" className="h-full w-full object-cover" />
                        </div>
                      )}
                    </div>
                  )}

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
                      className="h-9 text-xs bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white shadow-md shadow-blue-500/20"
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
                    <div className="h-8 w-8 rounded-lg bg-blue-50 text-[#2563eb] flex items-center justify-center">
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

                  {selectedReceiptPayment.slipUrl && (
                    <div className="rounded-lg bg-blue-50/70 p-2.5 text-xs border border-blue-200/70 flex items-center justify-between">
                      <span className="font-semibold text-[#2563eb] flex items-center gap-1.5">
                        <FileText className="h-4 w-4" />
                        Bank Deposit Slip Attached
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setPreviewSlipPayment(selectedReceiptPayment)}
                        className="h-7 px-2.5 text-[11px] bg-white text-[#2563eb] border-blue-200 font-semibold"
                      >
                        View Slip
                      </Button>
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
                    className="h-9 text-xs bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white shadow-md shadow-blue-500/20"
                  >
                    <Printer className="h-3.5 w-3.5 mr-1.5" />
                    Print Receipt
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* MODAL: VIEW BANK DEPOSIT SLIP                             */}
          {/* ========================================================= */}
          {previewSlipPayment && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
              <div className="relative w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-8">
                <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-[#2563eb]">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">Bank Deposit Slip Document</h3>
                      <p className="text-xs text-slate-500">
                        Receipt #{previewSlipPayment.receiptNumber} &bull; {formatLKR(previewSlipPayment.amountLKR)}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setPreviewSlipPayment(null)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="p-6 bg-slate-50/50 flex flex-col items-center justify-center min-h-[300px]">
                  {previewSlipPayment.slipUrl ? (
                    previewSlipPayment.slipUrl.startsWith('data:application/pdf') ? (
                      <iframe
                        src={previewSlipPayment.slipUrl}
                        className="w-full h-96 rounded-xl border border-slate-200 shadow-xs"
                        title="Bank Deposit Slip PDF"
                      />
                    ) : (
                      <div className="max-h-[500px] overflow-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xs">
                        <img
                          src={previewSlipPayment.slipUrl}
                          alt="Bank Deposit Slip"
                          className="max-w-full h-auto object-contain rounded-lg"
                        />
                      </div>
                    )
                  ) : (
                    <div className="text-center py-12 text-slate-400 text-xs">
                      No slip document attached for this payment record.
                    </div>
                  )}
                </div>

                <div className="border-t border-slate-200 bg-white px-6 py-3 flex items-center justify-end">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPreviewSlipPayment(null)}
                    className="text-xs"
                  >
                    Close Preview
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Bulk SMS Broadcast to Enrolled Students Modal */}
          <CourseSmsBroadcastModal
            isOpen={isSmsModalOpen}
            onClose={() => setIsSmsModalOpen(false)}
            courseId={courseId}
            courseTitle={course?.title || 'Course'}
            courseCode={course?.code}
            enrolledCount={enrolledStudents.length}
            onSuccess={(sent) => {
              setGlobalSuccess(`Bulk SMS successfully delivered to ${sent} enrolled students.`);
              setTimeout(() => setGlobalSuccess(null), 5000);
            }}
          />
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
