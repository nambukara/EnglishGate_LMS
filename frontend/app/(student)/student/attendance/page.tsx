'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  ClipboardCheck,
  CheckCircle2,
  Clock,
  XCircle,
  Calendar,
  BookOpen,
  RefreshCw,
  Sparkles,
  Video,
  Building,
  GraduationCap,
  ChevronDown,
  ChevronUp,
  Filter,
  Check,
  ShieldCheck,
  AlertCircle,
  BarChart3,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { ProtectedRoute } from '@/components/common/protected-route';
import { attendanceService, StudentSelfAttendanceResponse } from '@/services/attendance';

interface AttendanceRecord {
  id: string;
  courseId: string;
  courseTitle: string;
  courseCode: string;
  date: string;
  status: string;
  sessionType: string;
  notes?: string;
  markedAt: string;
}

interface MonthGroup {
  monthKey: string;
  monthName: string;
  records: AttendanceRecord[];
  totalSessions: number;
  presentCount: number;
  lateCount: number;
  absentCount: number;
  excusedCount: number;
  attendanceRate: number;
}

interface CourseGroup {
  courseId: string;
  courseTitle: string;
  courseCode: string;
  totalSessions: number;
  presentCount: number;
  lateCount: number;
  absentCount: number;
  excusedCount: number;
  attendanceRate: number;
  months: MonthGroup[];
}

function formatMonthLabel(dateStr: string): string {
  try {
    const parts = dateStr.split('-');
    if (parts.length >= 2) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10);
      const date = new Date(year, month - 1, 1);
      return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    }
    return dateStr;
  } catch {
    return dateStr;
  }
}

function formatSessionDate(dateStr: string): string {
  try {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10);
      const day = parseInt(parts[2], 10);
      const date = new Date(year, month - 1, day);
      return date.toLocaleDateString('en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    }
    return dateStr;
  } catch {
    return dateStr;
  }
}

export default function StudentAttendancePage() {
  const [data, setData] = useState<StudentSelfAttendanceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [selectedCourseId, setSelectedCourseId] = useState<string>('ALL');
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>('ALL');
  const [selectedSessionType, setSelectedSessionType] = useState<string>('ALL');

  // Accordion state for collapsed months
  const [collapsedMonths, setCollapsedMonths] = useState<Record<string, boolean>>({});

  const toggleMonthCollapse = (key: string) => {
    setCollapsedMonths((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const loadAttendance = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await attendanceService.getMyAttendance();
      setData(res.data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to retrieve attendance history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAttendance();
  }, []);

  // 1. Group records Course by Course, and within each course, Month by Month
  const { courseGroups, allMonthOptions } = useMemo(() => {
    const records = (data?.records || []) as AttendanceRecord[];

    // Map of unique months across all records
    const monthsMap: Record<string, string> = {};

    // Map courseId -> CourseGroup
    const coursesMap: Record<string, {
      courseId: string;
      courseTitle: string;
      courseCode: string;
      records: AttendanceRecord[];
    }> = {};

    records.forEach((r) => {
      const cId = r.courseId || r.courseCode || 'general';
      if (!coursesMap[cId]) {
        coursesMap[cId] = {
          courseId: cId,
          courseTitle: r.courseTitle || 'General English Course',
          courseCode: r.courseCode || 'EG',
          records: [],
        };
      }
      coursesMap[cId].records.push(r);

      const mKey = r.date ? r.date.substring(0, 7) : 'other';
      if (mKey !== 'other' && !monthsMap[mKey]) {
        monthsMap[mKey] = formatMonthLabel(mKey + '-01');
      }
    });

    // Build structured CourseGroup objects
    const groupedCourses: CourseGroup[] = Object.values(coursesMap).map((c) => {
      // Sort course records chronologically descending (newest first)
      const sortedCourseRecords = [...c.records].sort((a, b) => b.date.localeCompare(a.date));

      const totalSessions = sortedCourseRecords.length;
      const presentCount = sortedCourseRecords.filter((r) => r.status === 'PRESENT').length;
      const lateCount = sortedCourseRecords.filter((r) => r.status === 'LATE').length;
      const absentCount = sortedCourseRecords.filter((r) => r.status === 'ABSENT').length;
      const excusedCount = sortedCourseRecords.filter((r) => r.status === 'EXCUSED').length;
      const attendanceRate =
        totalSessions > 0 ? Math.round(((presentCount + lateCount) / totalSessions) * 100) : 0;

      // Group this course's records by month
      const courseMonthsMap: Record<string, AttendanceRecord[]> = {};
      sortedCourseRecords.forEach((r) => {
        const mKey = r.date ? r.date.substring(0, 7) : 'other';
        if (!courseMonthsMap[mKey]) {
          courseMonthsMap[mKey] = [];
        }
        courseMonthsMap[mKey].push(r);
      });

      // Sort months descending (e.g. 2026-11, 2026-10)
      const sortedMonthKeys = Object.keys(courseMonthsMap).sort((a, b) => b.localeCompare(a));

      const months: MonthGroup[] = sortedMonthKeys.map((mKey) => {
        const mRecords = courseMonthsMap[mKey];
        const mTotal = mRecords.length;
        const mPresent = mRecords.filter((r) => r.status === 'PRESENT').length;
        const mLate = mRecords.filter((r) => r.status === 'LATE').length;
        const mAbsent = mRecords.filter((r) => r.status === 'ABSENT').length;
        const mExcused = mRecords.filter((r) => r.status === 'EXCUSED').length;
        const mRate = mTotal > 0 ? Math.round(((mPresent + mLate) / mTotal) * 100) : 0;

        return {
          monthKey: mKey,
          monthName: formatMonthLabel(mKey + '-01'),
          records: mRecords,
          totalSessions: mTotal,
          presentCount: mPresent,
          lateCount: mLate,
          absentCount: mAbsent,
          excusedCount: mExcused,
          attendanceRate: mRate,
        };
      });

      return {
        courseId: c.courseId,
        courseTitle: c.courseTitle,
        courseCode: c.courseCode,
        totalSessions,
        presentCount,
        lateCount,
        absentCount,
        excusedCount,
        attendanceRate,
        months,
      };
    });

    // Sort course groups by course title
    groupedCourses.sort((a, b) => a.courseTitle.localeCompare(b.courseTitle));

    // Sort available months descending for filter dropdown
    const allMonths = Object.entries(monthsMap)
      .map(([key, label]) => ({ key, label }))
      .sort((a, b) => b.key.localeCompare(a.key));

    return { courseGroups: groupedCourses, allMonthOptions: allMonths };
  }, [data]);

  // Overall or filtered active summary calculation
  const activeSummary = useMemo(() => {
    if (selectedCourseId !== 'ALL') {
      const activeCourse = courseGroups.find((c) => c.courseId === selectedCourseId);
      if (activeCourse) {
        return {
          totalSessions: activeCourse.totalSessions,
          presentCount: activeCourse.presentCount,
          absentCount: activeCourse.absentCount,
          lateCount: activeCourse.lateCount,
          excusedCount: activeCourse.excusedCount,
          attendanceRate: activeCourse.attendanceRate,
        };
      }
    }
    return (
      data?.summary || {
        totalSessions: 0,
        presentCount: 0,
        lateCount: 0,
        absentCount: 0,
        excusedCount: 0,
        attendanceRate: 0,
      }
    );
  }, [data, courseGroups, selectedCourseId]);

  // Filter courses based on user selection
  const displayedCourses = useMemo(() => {
    return courseGroups
      .filter((c) => selectedCourseId === 'ALL' || c.courseId === selectedCourseId)
      .map((c) => {
        // Filter months within this course
        const filteredMonths = c.months
          .filter((m) => selectedMonthKey === 'ALL' || m.monthKey === selectedMonthKey)
          .map((m) => {
            // Filter session type if applied
            const filteredRecords = m.records.filter(
              (r) => selectedSessionType === 'ALL' || r.sessionType === selectedSessionType
            );
            return {
              ...m,
              records: filteredRecords,
            };
          })
          .filter((m) => m.records.length > 0);

        return {
          ...c,
          months: filteredMonths,
        };
      })
      .filter((c) => c.months.length > 0);
  }, [courseGroups, selectedCourseId, selectedMonthKey, selectedSessionType]);

  const totalFilteredSessions = displayedCourses.reduce(
    (acc, c) => acc + c.months.reduce((mAcc, m) => mAcc + m.records.length, 0),
    0
  );

  return (
    <ProtectedRoute allowedRoles={['STUDENT']}>
      <DashboardLayout
        currentRole="STUDENT"
        title="My Course Attendance Record"
        subtitle="Track your participation divided course by course and organized month by month across live online Zoom sessions and physical lectures."
        breadcrumbs={[
          { label: 'Student Hub', href: '/student/dashboard' },
          { label: 'Attendance Record' },
        ]}
        isLoading={loading}
        loadingMessage="Retrieving attendance history divided by course and month..."
        action={
          <button
            onClick={loadAttendance}
            disabled={loading}
            className="text-xs font-bold text-slate-700 border border-slate-200/90 bg-white hover:bg-blue-50/50 hover:text-[#2563eb] hover:border-blue-200 rounded-full px-4 h-9.5 transition-all flex items-center gap-2 cursor-pointer shadow-xs disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-[#2563eb] ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Record</span>
          </button>
        }
      >
        <div className="space-y-6">
          {/* Summary KPI Metric Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="rounded-[1.75rem] border border-slate-200/80 bg-white p-5 space-y-1 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Total Sessions
              </span>
              <p className="text-2xl font-black text-slate-900 tracking-tight">
                {activeSummary.totalSessions}
              </p>
              <span className="text-[11px] text-slate-500 font-medium">Recorded Classes</span>
            </div>

            <div className="rounded-[1.75rem] border border-emerald-100 bg-emerald-50/40 p-5 space-y-1 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 block">
                Present
              </span>
              <p className="text-2xl font-black text-emerald-950 tracking-tight">
                {activeSummary.presentCount}
              </p>
              <span className="text-[11px] text-emerald-700 font-medium">Attended Sessions</span>
            </div>

            <div className="rounded-[1.75rem] border border-rose-100 bg-rose-50/40 p-5 space-y-1 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 block">
                Absent
              </span>
              <p className="text-2xl font-black text-rose-950 tracking-tight">
                {activeSummary.absentCount}
              </p>
              <span className="text-[11px] text-rose-700 font-medium">Missed Sessions</span>
            </div>

            <div className="rounded-[1.75rem] border border-blue-100 bg-blue-50/40 p-5 space-y-1 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#2563eb] block">
                Attendance Rate
              </span>
              <p className="text-2xl font-black text-slate-900 tracking-tight">
                {activeSummary.attendanceRate}%
              </p>
              <div className="w-full bg-blue-200/60 h-2 rounded-full overflow-hidden mt-1.5">
                <div
                  className="bg-[#2563eb] h-full rounded-full transition-all duration-300"
                  style={{ width: `${activeSummary.attendanceRate}%` }}
                />
              </div>
            </div>
          </div>

          {/* Course Tabs Navigation (Divide by Course by Course) */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedCourseId('ALL')}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${selectedCourseId === 'ALL'
                  ? 'bg-[#2563eb] text-white shadow-sm shadow-blue-500/20'
                  : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200/80 hover:bg-slate-50'
                  }`}
              >
                <GraduationCap className="h-3.5 w-3.5" />
                <span>All Courses</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${selectedCourseId === 'ALL' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                >
                  {courseGroups.length}
                </span>
              </button>

              {courseGroups.map((c) => (
                <button
                  key={c.courseId}
                  type="button"
                  onClick={() => setSelectedCourseId(c.courseId)}
                  className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${selectedCourseId === c.courseId
                    ? 'bg-[#2563eb] text-white shadow-sm shadow-blue-500/20'
                    : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200/80 hover:bg-slate-50'
                    }`}
                >
                  <span className="font-mono">{c.courseCode}</span>
                  <span className="hidden md:inline truncate max-w-[140px]">{c.courseTitle}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full ${selectedCourseId === c.courseId
                      ? 'bg-white/20 text-white'
                      : 'bg-blue-50 text-[#2563eb]'
                      }`}
                  >
                    {c.attendanceRate}%
                  </span>
                </button>
              ))}
            </div>

            {/* Month & Delivery Mode Filter Controls */}
            <div className="flex items-center gap-2 shrink-0">
              {/* Month Dropdown Filter */}
              <div className="relative">
                <select
                  value={selectedMonthKey}
                  onChange={(e) => setSelectedMonthKey(e.target.value)}
                  className="text-xs font-semibold text-slate-700 bg-white border border-slate-200/90 rounded-full px-3.5 py-2 pr-8 appearance-none focus:outline-none focus:border-blue-400 cursor-pointer shadow-xs"
                >
                  <option value="ALL">All Months</option>
                  {allMonthOptions.map((m) => (
                    <option key={m.key} value={m.key}>
                      {m.label}
                    </option>
                  ))}
                </select>
                <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
              </div>

              {/* Session Type Filter */}
              <div className="relative">
                <select
                  value={selectedSessionType}
                  onChange={(e) => setSelectedSessionType(e.target.value)}
                  className="text-xs font-semibold text-slate-700 bg-white border border-slate-200/90 rounded-full px-3.5 py-2 pr-8 appearance-none focus:outline-none focus:border-blue-400 cursor-pointer shadow-xs"
                >
                  <option value="ALL">All Formats</option>
                  <option value="ONLINE">Online</option>
                  <option value="PHYSICAL">Physical </option>
                </select>
                <Filter className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Main Attendance Records Display: Divided Course by Course & Month by Month */}
          {error ? (
            <div className="rounded-3xl border border-rose-200 bg-rose-50/70 p-8 text-center text-xs text-rose-700 font-medium space-y-3">
              <AlertCircle className="h-8 w-8 mx-auto text-rose-500" />
              <p>{error}</p>
              <button
                onClick={loadAttendance}
                className="px-4 py-1.5 bg-rose-600 text-white rounded-full text-xs font-bold hover:bg-rose-700 transition-colors"
              >
                Retry Loading
              </button>
            </div>
          ) : courseGroups.length === 0 ? (
            <div className="rounded-[2rem] border border-slate-200/80 bg-white p-16 text-center text-slate-400 space-y-3 shadow-xs">
              <ClipboardCheck className="h-12 w-12 text-blue-200 mx-auto" />
              <h3 className="text-base font-bold text-slate-800">No Attendance Records Found</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                No verified class attendance sessions have been recorded for your student account yet. Once your instructors mark sessions, they will automatically appear here divided by course and month.
              </p>
            </div>
          ) : displayedCourses.length === 0 ? (
            <div className="rounded-[2rem] border border-slate-200/80 bg-white p-12 text-center text-slate-400 space-y-2 shadow-xs">
              <Calendar className="h-10 w-10 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-700">No sessions match active filters</p>
              <p className="text-xs text-slate-400">
                Try switching to &ldquo;All Months&rdquo; or selecting a different course.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCourseId('ALL');
                  setSelectedMonthKey('ALL');
                  setSelectedSessionType('ALL');
                }}
                className="text-xs font-bold text-[#2563eb] hover:underline mt-2 inline-block cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="space-y-8">
              {displayedCourses.map((course) => (
                <div
                  key={course.courseId}
                  className="rounded-[2rem] border border-slate-200/80 bg-white shadow-xs overflow-hidden transition-all"
                >
                  {/* 1. COURSE HEADER CONTAINER (Course by Course) */}
                  <div className="bg-gradient-to-r from-slate-50 via-white to-blue-50/30 p-5 sm:p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#2563eb] text-white shadow-md shadow-blue-500/20 shrink-0">
                        <GraduationCap className="h-6 w-6" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] font-bold text-[#2563eb] bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200/70">
                            {course.courseCode}
                          </span>
                          <h2 className="text-lg font-black text-slate-900 tracking-tight">
                            {course.courseTitle}
                          </h2>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Attendance participation record across {course.totalSessions} recorded sessions
                        </p>
                      </div>
                    </div>

                    {/* Course Level Mini Badges */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-slate-700 bg-white border border-slate-200 px-3 py-1 rounded-full shadow-2xs">
                        {course.presentCount} / {course.totalSessions} Present
                      </span>
                      <span
                        className={`text-xs font-extrabold px-3 py-1 rounded-full border ${course.attendanceRate >= 80
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : course.attendanceRate >= 60
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                      >
                        {course.attendanceRate}% Rate
                      </span>
                    </div>
                  </div>

                  {/* 2. MONTH BY MONTH SECTIONS (Divided by Months) */}
                  <div className="p-4 sm:p-6 space-y-5">
                    {course.months.map((month) => {
                      const collapseKey = `${course.courseId}-${month.monthKey}`;
                      const isCollapsed = collapsedMonths[collapseKey] || false;

                      return (
                        <div
                          key={month.monthKey}
                          className="rounded-2xl border border-slate-200/70 bg-slate-50/40 overflow-hidden transition-all"
                        >
                          {/* Month Header Banner */}
                          <button
                            type="button"
                            onClick={() => toggleMonthCollapse(collapseKey)}
                            className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-slate-100/60 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white border border-slate-200/80 text-[#2563eb] shadow-2xs">
                                <Calendar className="h-4.5 w-4.5" />
                              </div>
                              <div>
                                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                                  <span>{month.monthName}</span>
                                  <span className="text-[11px] font-semibold text-slate-500 font-sans">
                                    &bull; {month.records.length} {month.records.length === 1 ? 'Session' : 'Sessions'}
                                  </span>
                                </h3>
                                <p className="text-[11px] text-slate-500 font-medium">
                                  {month.presentCount} Present &bull; {month.absentCount} Absent
                                  {month.lateCount > 0 ? ` \u2022 ${month.lateCount} Late` : ''}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2.5">
                              <span
                                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${month.attendanceRate >= 80
                                  ? 'bg-emerald-100/70 text-emerald-800'
                                  : 'bg-amber-100/70 text-amber-800'
                                  }`}
                              >
                                {month.attendanceRate}% Attended
                              </span>

                              <div className="p-1 rounded-lg text-slate-400 hover:text-slate-600">
                                {isCollapsed ? (
                                  <ChevronDown className="h-4 w-4" />
                                ) : (
                                  <ChevronUp className="h-4 w-4" />
                                )}
                              </div>
                            </div>
                          </button>

                          {/* Month Sessions Table / List */}
                          {!isCollapsed && (
                            <div className="border-t border-slate-200/60 bg-white">
                              <div className="divide-y divide-slate-100">
                                {month.records.map((r, i) => (
                                  <div
                                    key={r.id || `${month.monthKey}-${i}`}
                                    className="p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-blue-50/20 transition-colors"
                                  >
                                    {/* Left: Date & Delivery Mode */}
                                    <div className="space-y-1">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-bold text-xs sm:text-[13px] text-slate-900">
                                          {formatSessionDate(r.date)}
                                        </span>

                                        {/* Session Mode Badge */}
                                        <span
                                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 border ${r.sessionType === 'ONLINE'
                                            ? 'bg-blue-50 text-[#2563eb] border-blue-200/80'
                                            : 'bg-emerald-50 text-emerald-800 border-emerald-200/80'
                                            }`}
                                        >
                                          {r.sessionType === 'ONLINE' ? (
                                            <>
                                              <Video className="h-3 w-3" />
                                              <span>Online</span>
                                            </>
                                          ) : (
                                            <>
                                              <Building className="h-3 w-3" />
                                              <span>Physical</span>
                                            </>
                                          )}
                                        </span>
                                      </div>

                                      {/* Notes if provided by teacher */}
                                      {r.notes ? (
                                        <p className="text-[11.5px] text-slate-500 font-normal italic">
                                          Note: {r.notes}
                                        </p>
                                      ) : (
                                        <p className="text-[11px] text-slate-400 font-mono">
                                          Date code: {r.date} &bull; Verified attendance record
                                        </p>
                                      )}
                                    </div>

                                    {/* Right: Status Pill Badge */}
                                    <div className="flex items-center gap-2 self-start sm:self-auto">
                                      <span
                                        className={`text-xs font-extrabold px-3.5 py-1 rounded-full flex items-center gap-1.5 shadow-2xs ${r.status === 'PRESENT'
                                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                          : r.status === 'LATE'
                                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                            : r.status === 'ABSENT'
                                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                              : 'bg-blue-50 text-[#2563eb] border border-blue-200'
                                          }`}
                                      >
                                        {r.status === 'PRESENT' ? (
                                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                        ) : r.status === 'LATE' ? (
                                          <Clock className="h-3.5 w-3.5 text-amber-600" />
                                        ) : r.status === 'ABSENT' ? (
                                          <XCircle className="h-3.5 w-3.5 text-rose-600" />
                                        ) : (
                                          <ShieldCheck className="h-3.5 w-3.5 text-[#2563eb]" />
                                        )}
                                        <span>{r.status}</span>
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
