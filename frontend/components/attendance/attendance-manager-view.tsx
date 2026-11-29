'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  ClipboardCheck,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  Calendar,
  Search,
  Users,
  RefreshCw,
  Save,
  BookOpen,
  QrCode,
  ScanLine,
  History,
  Check,
  ShieldCheck,
  Sparkles,
  UserCheck,
  ArrowRight,
  Filter,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { ProtectedRoute } from '@/components/common/protected-route';
import { LoadingIndicator } from '@/components/common/loading-indicator';
import { coursesApi } from '@/services/courses';
import {
  attendanceService,
  CourseAttendanceSheetResponse,
  StudentAttendanceSheetItem,
  AttendanceHistorySessionSummary,
  AttendanceStatus,
  AttendanceSessionType,
} from '@/services/attendance';
import { Course, UserRole } from '@/types';

interface AttendanceManagerViewProps {
  role: 'TEACHER' | 'CENTER_MANAGER' | 'ADMIN';
}

export function AttendanceManagerView({ role }: AttendanceManagerViewProps) {
  const isManagerOrAdmin = role === 'ADMIN' || role === 'CENTER_MANAGER';
  const todayStr = new Date().toISOString().split('T')[0];

  const searchParams = useSearchParams();
  const paramCourseId = searchParams?.get('courseId');

  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>(paramCourseId || '');
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [sessionType, setSessionType] = useState<AttendanceSessionType>('PHYSICAL');

  const [activeTab, setActiveTab] = useState<'sheet' | 'scanner' | 'history'>('sheet');
  const [sheetData, setSheetData] = useState<CourseAttendanceSheetResponse | null>(null);
  const [historyData, setHistoryData] = useState<AttendanceHistorySessionSummary[]>([]);

  // Working state for attendance records
  const [studentRecords, setStudentRecords] = useState<
    Record<string, { status: AttendanceStatus; notes: string }>
  >({});
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [savingStudentId, setSavingStudentId] = useState<string | null>(null);
  const noteDebounceTimerRef = useRef<Record<string, NodeJS.Timeout>>({});

  // Scanner state
  const [scanInput, setScanInput] = useState('');
  const [scanStatus] = useState<'PRESENT'>('PRESENT');
  const [scanMessage, setScanMessage] = useState<{
    type: 'success' | 'error';
    text: string;
    studentName?: string;
    isPaid?: boolean;
    paymentStatus?: 'PAID' | 'NOT_PAID' | 'PENDING' | 'FREE';
    receiptNumber?: string;
  } | null>(null);
  const [scannedRecentList, setScannedRecentList] = useState<
    Array<{
      id: string;
      fullName: string;
      userCode: string;
      time: string;
      status: string;
      isPaid?: boolean;
      paymentStatus?: 'PAID' | 'NOT_PAID' | 'PENDING' | 'FREE';
      receiptNumber?: string;
    }>
  >([]);
  const scanInputRef = useRef<HTMLInputElement>(null);

  // Loading & notification states
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingSheet, setLoadingSheet] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [saving, setSaving] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [paymentFilter, setPaymentFilter] = useState<'ALL' | 'PAID' | 'NOT_PAID'>('ALL');
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Web Audio chime for scanner feedback
  const playBeep = useCallback((success: boolean) => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (success) {
        osc.frequency.setValueAtTime(880, audioCtx.currentTime); // A5 tone
        gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.18);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.18);
      } else {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, audioCtx.currentTime); // Low error tone
        gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.3);
      }
    } catch {
      // Audio not supported or blocked by browser autoplay policy
    }
  }, []);

  // 1. Load initial courses
  useEffect(() => {
    async function loadCourses() {
      setLoadingCourses(true);
      try {
        let res: any;
        if (role === 'TEACHER') {
          res = await coursesApi.getMyAssignedCourses();
        } else {
          // Center Manager & Admin view all institute courses
          res = await coursesApi.getCourses({ page: 1, limit: 100 });
        }

        const courseList: Course[] = res.data || [];
        setCourses(courseList);

        if (courseList.length > 0) {
          if (paramCourseId && courseList.some((c) => c.id === paramCourseId)) {
            setSelectedCourseId(paramCourseId);
          } else {
            setSelectedCourseId(courseList[0].id);
          }
        }
      } catch (err: unknown) {
        setActionError(err instanceof Error ? err.message : 'Failed to load courses');
      } finally {
        setLoadingCourses(false);
      }
    }

    loadCourses();
  }, [role, paramCourseId]);

  // 2. Load attendance sheet when course or date changes
  const loadSheet = useCallback(async () => {
    if (!selectedCourseId) return;

    setLoadingSheet(true);
    setActionError(null);
    try {
      const res = await attendanceService.getCourseAttendanceSheet(
        selectedCourseId,
        selectedDate
      );
      const data = res.data;
      setSheetData(data);

      if (data.sessionType) {
        setSessionType(data.sessionType);
      }

      // Initialize working records
      const initialMap: Record<string, { status: AttendanceStatus; notes: string }> = {};
      data.students.forEach((s) => {
        initialMap[s.studentId] = {
          status: s.status,
          notes: s.notes || '',
        };
      });
      setStudentRecords(initialMap);
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to load attendance sheet'
      );
    } finally {
      setLoadingSheet(false);
    }
  }, [selectedCourseId, selectedDate]);

  useEffect(() => {
    loadSheet();
  }, [loadSheet]);

  // 3. Load past attendance history
  const loadHistory = useCallback(async () => {
    if (!selectedCourseId) return;

    setLoadingHistory(true);
    try {
      const res = await attendanceService.getCourseAttendanceHistory(selectedCourseId);
      setHistoryData(res.data || []);
    } catch (err: unknown) {
      // Non-fatal
    } finally {
      setLoadingHistory(false);
    }
  }, [selectedCourseId]);

  useEffect(() => {
    if (activeTab === 'history') {
      loadHistory();
    }
  }, [activeTab, loadHistory]);

  // Auto-save single student status (Present or Absent only)
  const handleSetStudentStatus = async (studentId: string, status: 'PRESENT' | 'ABSENT') => {
    if (!selectedCourseId) return;
    const currentNotes = studentRecords[studentId]?.notes || '';

    // Optimistic UI update
    setStudentRecords((prev) => ({
      ...prev,
      [studentId]: {
        status,
        notes: currentNotes,
      },
    }));
    setSaveStatus('saving');
    setSavingStudentId(studentId);
    setActionError(null);

    try {
      await attendanceService.markCourseAttendance({
        courseId: selectedCourseId,
        date: selectedDate,
        sessionType,
        records: [
          {
            studentId,
            status,
            notes: currentNotes,
          },
        ],
      });
      setSaveStatus('saved');
      setLastSavedAt(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
      loadHistory();
    } catch (err: unknown) {
      setSaveStatus('error');
      setActionError(err instanceof Error ? err.message : 'Failed to auto-save attendance');
    } finally {
      setSavingStudentId(null);
    }
  };

  // Debounced auto-save for student note
  const handleSetStudentNote = (studentId: string, notes: string) => {
    const currentStatus = studentRecords[studentId]?.status || 'NOT_MARKED';
    setStudentRecords((prev) => ({
      ...prev,
      [studentId]: {
        status: currentStatus,
        notes,
      },
    }));

    if (currentStatus === 'PRESENT' || currentStatus === 'ABSENT') {
      if (noteDebounceTimerRef.current[studentId]) {
        clearTimeout(noteDebounceTimerRef.current[studentId]);
      }
      noteDebounceTimerRef.current[studentId] = setTimeout(async () => {
        if (!selectedCourseId) return;
        setSaveStatus('saving');
        try {
          await attendanceService.markCourseAttendance({
            courseId: selectedCourseId,
            date: selectedDate,
            sessionType,
            records: [
              {
                studentId,
                status: currentStatus as 'PRESENT' | 'ABSENT',
                notes,
              },
            ],
          });
          setSaveStatus('saved');
          setLastSavedAt(
            new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
          );
        } catch {
          setSaveStatus('error');
        }
      }, 600);
    }
  };

  // Bulk quick actions with auto-save
  const handleMarkAll = async (status: 'PRESENT' | 'ABSENT') => {
    if (!sheetData || !selectedCourseId) return;
    const updated: Record<string, { status: AttendanceStatus; notes: string }> = {};
    const recordsToSubmit: { studentId: string; status: 'PRESENT' | 'ABSENT'; notes: string }[] = [];

    sheetData.students.forEach((s) => {
      const notes = studentRecords[s.studentId]?.notes || s.notes || '';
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

    setStudentRecords(updated);
    setSaveStatus('saving');
    setActionError(null);

    try {
      const res = await attendanceService.markCourseAttendance({
        courseId: selectedCourseId,
        date: selectedDate,
        sessionType,
        records: recordsToSubmit,
      });
      setSheetData(res.data);
      setSaveStatus('saved');
      setLastSavedAt(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
      setActionSuccess(`All ${recordsToSubmit.length} students marked ${status} and auto-saved.`);
      setTimeout(() => setActionSuccess(null), 3500);
      loadHistory();
    } catch (err: unknown) {
      setSaveStatus('error');
      setActionError(err instanceof Error ? err.message : 'Failed to auto-save attendance');
    }
  };

  // Auto-mark all other students as ABSENT (preserving already marked Present students) and auto-save
  const handleAutoMarkOtherAbsent = async () => {
    if (!sheetData || !selectedCourseId) return;
    let autoMarkedCount = 0;
    let preservedCount = 0;
    const updated: Record<string, { status: AttendanceStatus; notes: string }> = {};
    const recordsToSubmit: { studentId: string; status: 'PRESENT' | 'ABSENT'; notes: string }[] = [];

    sheetData.students.forEach((s) => {
      const current = studentRecords[s.studentId];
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

    setStudentRecords(updated);
    setSaveStatus('saving');
    setActionError(null);

    try {
      const res = await attendanceService.markCourseAttendance({
        courseId: selectedCourseId,
        date: selectedDate,
        sessionType,
        records: recordsToSubmit,
      });
      setSheetData(res.data);
      setSaveStatus('saved');
      setLastSavedAt(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
      setActionSuccess(
        `Auto-marked ${autoMarkedCount} other student(s) as ABSENT (${preservedCount} kept Present) and auto-saved.`
      );
      setTimeout(() => setActionSuccess(null), 3500);
      loadHistory();
    } catch (err: unknown) {
      setSaveStatus('error');
      setActionError(err instanceof Error ? err.message : 'Failed to auto-save attendance');
    }
  };

  // Clear all local records
  const handleClearAll = () => {
    if (!sheetData) return;
    const updated: Record<string, { status: AttendanceStatus; notes: string }> = {};
    sheetData.students.forEach((s) => {
      updated[s.studentId] = {
        status: 'NOT_MARKED',
        notes: studentRecords[s.studentId]?.notes || '',
      };
    });
    setStudentRecords(updated);
  };

  // Handle Quick Scan submission
  const handleScanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = scanInput.trim();
    if (!id || !selectedCourseId) return;

    setScanning(true);
    setScanMessage(null);

    try {
      const res = await attendanceService.quickScanAttendance({
        courseId: selectedCourseId,
        studentIdentifier: id,
        date: selectedDate,
        status: scanStatus,
        sessionType,
        notes: 'Barcode/QR verification',
      });

      playBeep(true);
      const student = res.data.student;
      const studentName = student.fullName;
      const isPaid = student.isPaid;
      const paymentStatus = student.paymentStatus;
      const receiptNumber = student.paymentDetails?.receiptNumber;

      setScanMessage({
        type: 'success',
        text: `Verified & Marked ${scanStatus}!`,
        studentName,
        isPaid,
        paymentStatus,
        receiptNumber,
      });

      // Prepend to recent scans list
      setScannedRecentList((prev) => [
        {
          id: student.id,
          fullName: studentName,
          userCode: student.userCode,
          time: new Date().toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
          status: scanStatus,
          isPaid,
          paymentStatus,
          receiptNumber,
        },
        ...prev.slice(0, 19),
      ]);

      // Update local sheet state immediately
      setStudentRecords((prev) => ({
        ...prev,
        [res.data.student.id]: {
          status: scanStatus,
          notes: 'Barcode/QR verification',
        },
      }));

      setScanInput('');
      loadSheet();
    } catch (err: unknown) {
      playBeep(false);
      const msg = err instanceof Error ? err.message : 'Scanning failed';
      setScanMessage({
        type: 'error',
        text: msg,
      });
    } finally {
      setScanning(false);
      scanInputRef.current?.focus();
    }
  };

  // Filter students in sheet
  const filteredStudents = (sheetData?.students || []).filter((s) => {
    const matchesSearch =
      s.firstName.toLowerCase().includes(searchFilter.toLowerCase()) ||
      s.lastName.toLowerCase().includes(searchFilter.toLowerCase()) ||
      s.userCode.toLowerCase().includes(searchFilter.toLowerCase()) ||
      (s.isidNumber && s.isidNumber.toLowerCase().includes(searchFilter.toLowerCase()));

    const currentStatus = studentRecords[s.studentId]?.status || s.status;
    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'MARKED' && currentStatus !== 'NOT_MARKED') ||
      currentStatus === statusFilter;

    const matchesPayment =
      paymentFilter === 'ALL' ||
      (paymentFilter === 'PAID' && s.isPaid) ||
      (paymentFilter === 'NOT_PAID' && !s.isPaid);

    return matchesSearch && matchesStatus && matchesPayment;
  });

  // Calculate live stats from studentRecords (Present & Absent only + Payment counts)
  const liveStats = React.useMemo(() => {
    if (!sheetData) {
      return { totalEnrolled: 0, present: 0, absent: 0, rate: 0, paid: 0, unpaid: 0 };
    }
    const totalEnrolled = sheetData.students.length;
    let present = 0;
    let absent = 0;
    let paid = 0;
    let unpaid = 0;

    sheetData.students.forEach((s) => {
      if (s.isPaid) paid++;
      else unpaid++;
    });

    Object.values(studentRecords).forEach((r) => {
      if (r.status === 'PRESENT') present++;
      else if (r.status === 'ABSENT') absent++;
    });

    const totalMarked = present + absent;
    const rate = totalMarked > 0 ? Math.round((present / totalMarked) * 100) : 0;

    return { totalEnrolled, present, absent, rate, paid, unpaid };
  }, [sheetData, studentRecords]);

  const selectedCourse = courses.find((c) => c.id === selectedCourseId);

  return (
    <ProtectedRoute allowedRoles={['TEACHER', 'CENTER_MANAGER', 'ADMIN']}>
      <DashboardLayout
        currentRole={role}
        title={
          role === 'TEACHER'
            ? 'Student Attendance Management'
            : role === 'ADMIN'
            ? 'Institute Attendance Management'
            : 'Branch Attendance Operations'
        }
        isLoading={loadingCourses}
        loadingMessage="Loading attendance courses & cohorts..."
        subtitle={
          role === 'TEACHER'
            ? 'Record and track student attendance for your assigned academic courses and zoom classes.'
            : role === 'ADMIN'
            ? 'Institute-wide attendance management: mark, verify, and track attendance for all enrolled students across all courses.'
            : 'Oversee, verify, and mark physical and online class attendance for enrolled students.'
        }
        breadcrumbs={[
          {
            label:
              role === 'TEACHER'
                ? 'Teacher Dashboard'
                : role === 'ADMIN'
                ? 'Admin Dashboard'
                : 'Center Operations',
            href:
              role === 'TEACHER'
                ? '/teacher/dashboard'
                : role === 'ADMIN'
                ? '/admin/dashboard'
                : '/center-manager/dashboard',
          },
          { label: 'Attendance Management' },
        ]}
        action={
          <div className="flex items-center gap-2">
            {saveStatus === 'saving' && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200 shadow-xs">
                <RefreshCw className="h-3 w-3 animate-spin text-blue-600" />
                <span>Auto-saving...</span>
              </div>
            )}
            {saveStatus === 'saved' && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-xs">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                <span>Auto-saved {lastSavedAt ? `(${lastSavedAt})` : ''}</span>
              </div>
            )}
            {saveStatus === 'error' && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-red-50 text-red-800 border border-red-200 shadow-xs">
                <AlertCircle className="h-3.5 w-3.5 text-red-600" />
                <span>Auto-save failed</span>
              </div>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={loadSheet}
              disabled={loadingSheet}
              className="text-xs gap-1.5"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingSheet ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </Button>
          </div>
        }
      >
        <div className="space-y-6">
          {actionSuccess && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800 flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>{actionSuccess}</span>
            </div>
          )}

          {actionError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-semibold text-red-800 flex items-center gap-2.5">
              <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
              <span>{actionError}</span>
            </div>
          )}

          {/* Top Control Bar: Course Selector, Date, & Delivery Mode */}
          <Card className="border-slate-200 bg-white shadow-xs">
            <CardContent className="p-5">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                {/* Course Selection */}
                <div className="md:col-span-5 space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <BookOpen className="h-3.5 w-3.5 text-[#2563eb]" />
                    Select Course *
                  </label>
                  {loadingCourses ? (
                    <div className="h-10 rounded-md bg-slate-100 animate-pulse" />
                  ) : courses.length === 0 ? (
                    <div className="text-xs text-slate-500 italic p-2 border rounded-md">
                      No active courses available
                    </div>
                  ) : (
                    <select
                      value={selectedCourseId}
                      onChange={(e) => setSelectedCourseId(e.target.value)}
                      className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#2563eb] shadow-xs"
                    >
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.code} — {c.title} ({c.deliveryMode})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Date Picker */}
                <div className="md:col-span-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-[#2563eb]" />
                      Session Date
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedDate(todayStr)
                      }
                      className="text-[10px] font-bold text-[#2563eb] hover:underline"
                    >
                      Today
                    </button>
                  </div>
                  <Input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => {
                      if (!isManagerOrAdmin && e.target.value < todayStr) {
                        return;
                      }
                      setSelectedDate(e.target.value);
                    }}
                    max={!isManagerOrAdmin ? todayStr : undefined}
                    min={!isManagerOrAdmin ? todayStr : undefined}
                    className="text-xs h-10 font-mono font-medium"
                  />
                  {!isManagerOrAdmin && (
                    <p className="text-[10px] text-slate-400">
                      Teachers take today&apos;s session only. Admin & Center Manager view past attendance.
                    </p>
                  )}
                  {isManagerOrAdmin && selectedDate < todayStr && (
                    <p className="text-[10px] font-semibold text-indigo-700">
                      Viewing Past Attendance for {selectedDate}
                    </p>
                  )}
                </div>

                {/* Session Mode Toggle */}
                <div className="md:col-span-4 space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Class Session Mode</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setSessionType('PHYSICAL')}
                      className={`h-10 px-3 rounded-md text-xs font-bold border transition-all flex items-center justify-center gap-1.5 ${
                        sessionType === 'PHYSICAL' ? 'bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white shadow-md shadow-blue-500/20' : 'bg-white text-slate-700 border-blue-200/80 hover:bg-blue-50/50'
                      }`}
                    >
                      <span>Classroom (Physical)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSessionType('ONLINE')}
                      className={`h-10 px-3 rounded-md text-xs font-bold border transition-all flex items-center justify-center gap-1.5 ${
                        sessionType === 'ONLINE' ? 'bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white shadow-md shadow-blue-500/20' : 'bg-white text-slate-700 border-blue-200/80 hover:bg-blue-50/50'
                      }`}
                    >
                      <span>Zoom (Online)</span>
                    </button>
                  </div>
                </div>
              </div>

              {selectedCourse && (
                <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs text-slate-500 gap-2">
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-slate-800">
                      {selectedCourse.title}
                    </span>
                    <Badge variant="outline" className="font-mono text-[10px]">
                      {selectedCourse.code}
                    </Badge>
                    <Badge variant="info" className="text-[10px]">
                      {selectedCourse.deliveryMode}
                    </Badge>
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium">
                    Managing as{' '}
                    <strong className="text-slate-800 uppercase">{role}</strong>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Metrics / Attendance KPI Cards (Present & Absent only) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Total Enrolled
              </span>
              <p className="text-xl font-black text-slate-900">{liveStats.totalEnrolled}</p>
              <div className="flex items-center gap-1.5 text-[10px] font-bold">
                <span className="text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                  {liveStats.paid} Paid
                </span>
                <span className="text-rose-700 bg-rose-50 px-1.5 py-0.2 rounded border border-rose-200">
                  {liveStats.unpaid} Unpaid
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 space-y-1 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                Present
              </span>
              <p className="text-xl font-black text-emerald-900">{liveStats.present}</p>
              <span className="text-[10px] text-emerald-700 font-medium">Attended Class</span>
            </div>

            <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-3.5 space-y-1 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700">
                Absent
              </span>
              <p className="text-xl font-black text-rose-900">{liveStats.absent}</p>
              <span className="text-[10px] text-rose-700 font-medium">Not Attended</span>
            </div>

            <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 space-y-1 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">
                Attendance Rate
              </span>
              <p className="text-xl font-black text-indigo-950">{liveStats.rate}%</p>
              <div className="w-full bg-indigo-200 h-1.5 rounded-full overflow-hidden mt-1">
                <div
                  className="bg-indigo-600 h-full rounded-full transition-all duration-300"
                  style={{ width: `${liveStats.rate}%` }}
                />
              </div>
            </div>
          </div>

          {/* Interactive Modes Tabs: 1) Roll-Call Sheet, 2) Fast Scanner, 3) History */}
          <div className="flex overflow-x-auto border-b border-slate-200/90 gap-2 pb-px max-w-full">
            <button
              onClick={() => setActiveTab('sheet')}
              className={`shrink-0 px-5 py-2.5 text-xs font-bold rounded-full transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'sheet' ? 'bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white shadow-md shadow-blue-500/20' : 'bg-white border border-blue-100 text-slate-600 hover:bg-blue-50/50'
              }`}
            >
              <ClipboardCheck className="h-4 w-4" />
              <span>Roll-Call Roster</span>
            </button>

            <button
              onClick={() => {
                setActiveTab('scanner');
                setTimeout(() => scanInputRef.current?.focus(), 150);
              }}
              className={`shrink-0 px-5 py-2.5 text-xs font-bold rounded-full transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'scanner' ? 'bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white shadow-md shadow-blue-500/20' : 'bg-white border border-blue-100 text-slate-600 hover:bg-blue-50/50'
              }`}
            >
              <ScanLine className="h-4 w-4" />
              <span>Instant QR / Barcode Scanner</span>
              <Badge variant="secondary" className="text-[9px] px-1.5 py-0 h-4">
                Fast
              </Badge>
            </button>

            {isManagerOrAdmin && (
              <button
                onClick={() => setActiveTab('history')}
                className={`shrink-0 px-5 py-2.5 text-xs font-bold rounded-full transition-all flex items-center gap-2 cursor-pointer ${
                  activeTab === 'history' ? 'bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white shadow-md shadow-blue-500/20' : 'bg-white border border-blue-100 text-slate-600 hover:bg-blue-50/50'
                }`}
              >
                <History className="h-4 w-4 text-indigo-700" />
                <span>Past Sessions & History</span>
                <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 bg-indigo-50 text-indigo-700 border-indigo-200">
                  Admin & Manager
                </Badge>
              </button>
            )}
          </div>

          {/* TAB 1: ROLL-CALL ROSTER SHEET */}
          {activeTab === 'sheet' && (
            <Card className="border-slate-200 bg-white shadow-xs">
              <CardHeader className="pb-3 border-b border-slate-100">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <CardTitle className="text-base font-bold text-slate-900">
                      Attendance Sheet — {selectedDate}
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Mark students Present or Absent individually or use bulk actions. All marks auto-save immediately.
                    </CardDescription>
                  </div>

                  {/* Bulk Actions (Auto-saved) */}
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleMarkAll('PRESENT')}
                      className="text-xs font-semibold text-emerald-700 hover:bg-emerald-50 border-emerald-200"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 mr-1 text-emerald-600" />
                      Mark All Present
                    </Button>

                    <Button
                      type="button"
                      variant="default"
                      size="sm"
                      onClick={handleAutoMarkOtherAbsent}
                      className="text-xs font-bold bg-gradient-to-r from-[#c9182b] to-[#dc2626] hover:from-[#b91c1c] hover:to-[#be123c] text-white shadow-sm shadow-red-900/20 gap-1.5 cursor-pointer"
                      title="Auto-marks all other students who are not Present as ABSENT and auto-saves"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>MARK ABSENT</span>
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleMarkAll('ABSENT')}
                      className="text-xs font-semibold text-slate-600 hover:bg-slate-100 border-slate-200"
                      title="Mark every student on sheet as Absent and auto-save"
                    >
                      <span>Mark All Absent</span>
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleClearAll}
                      className="text-xs text-slate-500 hover:text-slate-700"
                    >
                      Clear All
                    </Button>
                  </div>
                </div>

                {/* Filter and Search Bar */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-3 items-center justify-between">
                  <div className="relative w-full sm:w-80">
                    <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                    <Input
                      placeholder="Search student name, ID code, ISID..."
                      value={searchFilter}
                      onChange={(e) => setSearchFilter(e.target.value)}
                      className="text-xs pl-9 h-9"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto text-xs">
                    <span className="text-slate-400 font-medium text-[11px] mr-1 flex items-center gap-1">
                      <Filter className="h-3 w-3" /> Status:
                    </span>
                    {(['ALL', 'MARKED', 'PRESENT', 'ABSENT', 'NOT_MARKED'] as const).map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setStatusFilter(st)}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                            statusFilter === st
                              ? 'bg-slate-900 text-white shadow-xs'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {st === 'ALL'
                            ? 'All'
                            : st === 'MARKED'
                            ? 'Marked'
                            : st === 'NOT_MARKED'
                            ? 'Unmarked'
                            : st}
                        </button>
                      )
                    )}

                    <span className="text-slate-400 font-medium text-[11px] ml-2 mr-1">Fee:</span>
                    {(['ALL', 'PAID', 'NOT_PAID'] as const).map((pf) => (
                      <button
                        key={pf}
                        type="button"
                        onClick={() => setPaymentFilter(pf)}
                        className={`px-2 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                          paymentFilter === pf
                            ? pf === 'PAID'
                              ? 'bg-emerald-700 text-white shadow-xs'
                              : pf === 'NOT_PAID'
                              ? 'bg-rose-700 text-white shadow-xs'
                              : 'bg-slate-900 text-white shadow-xs'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {pf === 'ALL' ? 'All Fees' : pf === 'PAID' ? 'Paid Only' : 'Unpaid Only'}
                      </button>
                    ))}
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-0">
                {loadingSheet ? (
                  <div className="py-20">
                    <LoadingIndicator message="Loading enrolled students roster..." />
                  </div>
                ) : filteredStudents.length === 0 ? (
                  <div className="py-16 text-center space-y-2">
                    <Users className="h-10 w-10 text-slate-300 mx-auto" />
                    <p className="text-xs font-bold text-slate-700">No students found</p>
                    <p className="text-[11px] text-slate-400">
                      {searchFilter
                        ? 'Try clearing the search query or status filter.'
                        : 'No active students enrolled in this course.'}
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {filteredStudents.map((student, idx) => {
                      const currentStatus =
                        studentRecords[student.studentId]?.status || student.status;
                      const currentNotes =
                        studentRecords[student.studentId]?.notes ?? (student.notes || '');

                      return (
                        <div
                          key={student.studentId || idx}
                          className={`p-4 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                            currentStatus === 'PRESENT'
                              ? 'bg-emerald-50/20 hover:bg-emerald-50/30'
                              : currentStatus === 'ABSENT'
                              ? 'bg-rose-50/20 hover:bg-rose-50/30'
                              : 'hover:bg-slate-50/50'
                          }`}
                        >
                          {/* Student Identity */}
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="text-xs font-mono text-slate-400 w-6 shrink-0 text-center">
                              {idx + 1}
                            </span>

                            <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-blue-900 via-indigo-950 to-slate-900 text-white font-black text-sm flex items-center justify-center shrink-0 shadow-xs overflow-hidden border border-slate-200">
                              {student.profileImage ? (
                                <img
                                  src={student.profileImage}
                                  alt={student.firstName}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                `${student.firstName[0] || 'S'}${student.lastName[0] || ''}`
                              )}
                            </div>

                            <div className="min-w-0 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-extrabold text-xs sm:text-sm text-slate-900 truncate">
                                  {student.firstName} {student.lastName}
                                </span>
                                <Badge variant="outline" className="font-mono text-[10px] px-1.5 py-0">
                                  {student.userCode}
                                </Badge>
                                {student.isidNumber && (
                                  <span className="hidden sm:inline-block text-[10px] font-mono font-bold text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded">
                                    {student.isidNumber}
                                  </span>
                                )}
                                {/* Tuition Payment Status Badge */}
                                {student.paymentStatus === 'PAID' && (
                                  <span
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-2xs"
                                    title={student.paymentDetails?.receiptNumber ? `Tuition Paid (Receipt #${student.paymentDetails.receiptNumber})` : 'Tuition Paid'}
                                  >
                                    <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                                    PAID {student.paymentDetails?.receiptNumber ? `(${student.paymentDetails.receiptNumber})` : ''}
                                  </span>
                                )}
                                {student.paymentStatus === 'NOT_PAID' && (
                                  <span
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300 shadow-2xs"
                                    title="Tuition fee unpaid for this billing cycle"
                                  >
                                    <AlertCircle className="h-3 w-3 text-rose-600" />
                                    NOT PAID
                                  </span>
                                )}
                                {student.paymentStatus === 'PENDING' && (
                                  <span
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300 shadow-2xs"
                                    title="Bank slip / payment pending verification"
                                  >
                                    <Clock className="h-3 w-3 text-amber-600" />
                                    PENDING
                                  </span>
                                )}
                                {student.paymentStatus === 'FREE' && (
                                  <span
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-300 shadow-2xs"
                                  >
                                    <Sparkles className="h-3 w-3 text-blue-600" />
                                    FREE
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500 truncate">
                                {student.email} • {student.phoneNumber || 'No phone'}
                              </p>
                              {student.markedBy && (
                                <p className="text-[9px] text-slate-400 font-mono">
                                  Last saved by {student.markedBy.firstName} ({student.markedBy.role})
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Status Selector & Notes input */}
                          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 shrink-0">
                            {/* Status Buttons: Present & Absent only with auto-save */}
                            <div className="flex items-center gap-1.5">
                              <div className="flex items-center rounded-lg border border-slate-200 p-0.5 bg-slate-50">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSetStudentStatus(student.studentId, 'PRESENT')
                                  }
                                  disabled={savingStudentId === student.studentId}
                                  className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                                    currentStatus === 'PRESENT'
                                      ? 'bg-emerald-600 text-white shadow-xs'
                                      : 'text-slate-600 hover:text-emerald-700 hover:bg-emerald-50'
                                  }`}
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>Present</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSetStudentStatus(student.studentId, 'ABSENT')
                                  }
                                  disabled={savingStudentId === student.studentId}
                                  className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                                    currentStatus === 'ABSENT'
                                      ? 'bg-rose-600 text-white shadow-xs'
                                      : 'text-slate-600 hover:text-rose-700 hover:bg-rose-50'
                                  }`}
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  <span>Absent</span>
                                </button>
                              </div>

                              {savingStudentId === student.studentId && (
                                <RefreshCw className="h-3.5 w-3.5 animate-spin text-blue-600 shrink-0" />
                              )}
                            </div>

                            {/* Remarks input */}
                            <Input
                              placeholder="Remarks (optional)..."
                              value={currentNotes}
                              onChange={(e) =>
                                handleSetStudentNote(student.studentId, e.target.value)
                              }
                              className="text-xs h-9 w-full sm:w-44"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* TAB 2: INSTANT QR / BARCODE SCANNER */}
          {activeTab === 'scanner' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Scanning Input */}
              <div className="lg:col-span-7 space-y-6">
                <Card className="border-slate-200 bg-white shadow-xs">
                  <CardHeader className="pb-3 border-b border-slate-100">
                    <CardTitle className="text-base font-bold flex items-center gap-2 text-slate-900">
                      <ScanLine className="h-5 w-5 text-[#2563eb]" />
                      Rapid QR Code & Barcode Scanner
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Scan QR codes, barcodes, or manually type student IDs
                      for instant attendance registration.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-6 space-y-5">
                    {/* Scanner Input Form */}
                    <form onSubmit={handleScanSubmit} className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                          <span>Scan Target or Enter Student Identifier *</span>
                          <span className="text-[10px] text-[#2563eb] font-semibold">
                            Supports User Code (e.g. STU-260001), ISID Number, or Student Code
                          </span>
                        </label>
                        <div className="relative">
                          <QrCode className="absolute left-3.5 top-3 h-5 w-5 text-slate-400" />
                          <input
                            ref={scanInputRef}
                            type="text"
                            placeholder="Scan barcode/QR or type student ID code..."
                            value={scanInput}
                            onChange={(e) => setScanInput(e.target.value)}
                            disabled={scanning}
                            autoFocus
                            className="flex h-12 w-full rounded-xl border-2 border-blue-900 bg-blue-50/20 pl-11 pr-24 text-sm font-mono font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-blue-900/10"
                          />
                          <Button
                            type="submit"
                            disabled={scanning || !scanInput.trim()}
                            className="absolute right-1.5 top-1.5 h-9 bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold px-4"
                          >
                            {scanning ? 'Marking...' : 'Mark Now'}
                          </Button>
                        </div>
                      </div>

                      {/* Default Status Selection for Scanned Student */}
                      <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                        <span className="font-semibold text-slate-700">
                          Mark Scanned Student As:
                        </span>
                        <div className="flex gap-2">
                          <span className="px-3 py-1 rounded-md text-xs font-bold bg-emerald-600 text-white shadow-xs">
                            Present
                          </span>
                        </div>
                      </div>
                    </form>

                    {/* Scan Result Feedback Banner */}
                    {scanMessage && (
                      <div
                        className={`rounded-xl border p-4 text-xs flex items-start gap-3 transition-all ${
                          scanMessage.type === 'success'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                            : 'bg-rose-50 border-rose-200 text-rose-900'
                        }`}
                      >
                        {scanMessage.type === 'success' ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
                        )}
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-extrabold text-sm">{scanMessage.text}</p>
                            {scanMessage.paymentStatus && (
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                                  scanMessage.paymentStatus === 'PAID'
                                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                    : scanMessage.paymentStatus === 'NOT_PAID'
                                    ? 'bg-rose-100 text-rose-800 border-rose-300'
                                    : scanMessage.paymentStatus === 'PENDING'
                                    ? 'bg-amber-100 text-amber-800 border-amber-300'
                                    : 'bg-blue-100 text-blue-800 border-blue-300'
                                }`}
                              >
                                {scanMessage.paymentStatus === 'PAID'
                                  ? `TUITION PAID ${scanMessage.receiptNumber ? `(#${scanMessage.receiptNumber})` : ''}`
                                  : scanMessage.paymentStatus === 'NOT_PAID'
                                  ? 'TUITION UNPAID'
                                  : scanMessage.paymentStatus === 'PENDING'
                                  ? 'PAYMENT PENDING'
                                  : 'FREE COURSE'}
                              </span>
                            )}
                          </div>
                          {scanMessage.studentName && (
                            <p className="font-medium text-slate-700">
                              Student: <strong>{scanMessage.studentName}</strong> • Date:{' '}
                              <span className="font-mono">{selectedDate}</span>
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Right Column: Live Scanned Stream */}
              <div className="lg:col-span-5 space-y-4">
                <Card className="border-slate-200 bg-white shadow-xs">
                  <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
                    <div>
                      <CardTitle className="text-sm font-bold text-slate-900">
                        Live Scanned Stream
                      </CardTitle>
                      <CardDescription className="text-[11px]">
                        Students marked during this scanner session
                      </CardDescription>
                    </div>
                    <Badge variant="outline" className="font-mono text-[10px]">
                      {scannedRecentList.length} Scanned
                    </Badge>
                  </CardHeader>
                  <CardContent className="p-0">
                    {scannedRecentList.length === 0 ? (
                      <div className="py-16 text-center text-slate-400 space-y-2">
                        <QrCode className="h-8 w-8 mx-auto text-slate-300" />
                        <p className="text-xs font-semibold">No students scanned yet</p>
                        <p className="text-[10px]">
                          Scan any student QR or barcode to see live updates.
                        </p>
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100 max-h-[360px] overflow-y-auto">
                        {scannedRecentList.map((item, i) => (
                          <div
                            key={i}
                            className="p-3 flex items-center justify-between hover:bg-slate-50 text-xs"
                          >
                            <div className="space-y-0.5 min-w-0">
                              <p className="font-extrabold text-slate-900 truncate">
                                {item.fullName}
                              </p>
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] font-mono text-slate-500">
                                  {item.userCode}
                                </span>
                                {item.paymentStatus && (
                                  <span
                                    className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${
                                      item.paymentStatus === 'PAID'
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : item.paymentStatus === 'NOT_PAID'
                                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                                        : item.paymentStatus === 'PENDING'
                                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                                        : 'bg-blue-50 text-blue-700 border-blue-200'
                                    }`}
                                  >
                                    {item.paymentStatus === 'PAID'
                                      ? 'PAID'
                                      : item.paymentStatus === 'NOT_PAID'
                                      ? 'NOT PAID'
                                      : item.paymentStatus === 'PENDING'
                                      ? 'PENDING'
                                      : 'FREE'}
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-mono text-slate-400">
                                {item.time}
                              </span>
                              <Badge
                                variant={item.status === 'PRESENT' ? 'success' : 'warning'}
                                className="text-[10px] px-1.5 py-0"
                              >
                                {item.status}
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {/* TAB 3: PAST ATTENDANCE HISTORY (Admin & Center Manager Access) */}
          {activeTab === 'history' && isManagerOrAdmin && (
            <Card className="border-slate-200 bg-white shadow-xs">
              <CardHeader className="pb-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-base font-bold text-slate-900">
                      Past Session Attendance Logs
                    </CardTitle>
                    <Badge variant="outline" className="text-[10px] bg-indigo-50 text-indigo-700 border-indigo-200">
                      {role === 'ADMIN' ? 'Admin Access' : 'Center Manager Access'}
                    </Badge>
                  </div>
                  <CardDescription className="text-xs">
                    Historical record of all attendance sessions recorded for {selectedCourse?.title}.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-xs font-mono">
                    {historyData.length} Session{historyData.length !== 1 ? 's' : ''}
                  </Badge>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={loadHistory}
                    disabled={loadingHistory}
                    className="text-xs"
                  >
                    <RefreshCw className={`h-3 w-3 mr-1 ${loadingHistory ? 'animate-spin' : ''}`} />
                    Refresh
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {loadingHistory ? (
                  <div className="py-16">
                    <LoadingIndicator message="Loading past sessions..." />
                  </div>
                ) : historyData.length === 0 ? (
                  <div className="py-16 text-center text-slate-400 space-y-2">
                    <Calendar className="h-10 w-10 text-slate-300 mx-auto" />
                    <p className="text-xs font-bold text-slate-700">No past sessions recorded</p>
                    <p className="text-[11px] text-slate-400">
                      Attendance records saved on the roll-call sheet will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {historyData.map((h, idx) => (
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
                              {h.sessionType}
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
                            setSelectedDate(h.date);
                            setActiveTab('sheet');
                          }}
                          className="text-xs gap-1.5 shrink-0 bg-blue-900 hover:bg-blue-800 text-white font-semibold"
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
          )}
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}

