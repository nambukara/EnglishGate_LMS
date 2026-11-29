import { ApiResponse } from '../types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED' | 'NOT_MARKED';
export type AttendanceSessionType = 'PHYSICAL' | 'ONLINE';

export interface AttendanceRecordItem {
  studentId: string;
  status: 'PRESENT' | 'ABSENT';
  notes?: string;
}

export interface MarkCourseAttendancePayload {
  courseId: string;
  date: string; // YYYY-MM-DD
  sessionType?: AttendanceSessionType;
  records: AttendanceRecordItem[];
}

export interface QuickScanPayload {
  courseId: string;
  studentIdentifier: string;
  date?: string;
  status?: 'PRESENT' | 'ABSENT';
  sessionType?: AttendanceSessionType;
  notes?: string;
}

export interface AttendanceStats {
  totalEnrolled: number;
  totalMarked: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  excusedCount: number;
  attendanceRate: number;
  paidCount?: number;
  unpaidCount?: number;
}

export type StudentPaymentStatus = 'PAID' | 'NOT_PAID' | 'PENDING' | 'FREE';

export interface StudentPaymentDetails {
  receiptNumber?: string;
  billingMonth?: string;
  amountLKR?: number;
  paymentMethod?: string;
}

export interface StudentAttendanceSheetItem {
  enrollmentId: string;
  studentId: string;
  userId: string;
  userCode: string;
  isidNumber?: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  profileImage?: string;
  attendanceId?: string;
  status: AttendanceStatus;
  notes?: string;
  sessionType?: AttendanceSessionType;
  markedAt?: string;
  markedBy?: {
    id: string;
    firstName: string;
    lastName: string;
    role: string;
  };
  isPaid?: boolean;
  paymentStatus?: StudentPaymentStatus;
  paymentDetails?: StudentPaymentDetails;
}

export interface CourseAttendanceSheetResponse {
  course: {
    id: string;
    title: string;
    code: string;
    deliveryMode: string;
  };
  date: string;
  sessionType: AttendanceSessionType;
  stats: AttendanceStats;
  students: StudentAttendanceSheetItem[];
}

export interface AttendanceHistorySessionSummary {
  date: string;
  sessionType: AttendanceSessionType;
  totalEnrolled: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  excusedCount: number;
  attendanceRate: number;
  lastMarkedBy?: {
    id: string;
    firstName: string;
    lastName: string;
    role: string;
  };
  lastMarkedAt?: string;
}

export interface QuickScanResult {
  message: string;
  student: {
    id: string;
    userId: string;
    userCode: string;
    isidNumber?: string;
    fullName: string;
    email: string;
    profileImage?: string;
    isPaid?: boolean;
    paymentStatus?: StudentPaymentStatus;
    paymentDetails?: StudentPaymentDetails;
  };
  attendance: {
    id: string;
    date: string;
    status: string;
    sessionType: string;
    markedAt: string;
    notes?: string;
  };
}

export interface StudentSelfAttendanceResponse {
  summary: {
    totalSessions: number;
    presentCount: number;
    lateCount: number;
    absentCount: number;
    excusedCount: number;
    attendanceRate: number;
  };
  records: Array<{
    id: string;
    courseId: string;
    courseTitle: string;
    courseCode: string;
    date: string;
    status: string;
    sessionType: string;
    notes?: string;
    markedAt: string;
  }>;
}

async function fetchWithCredentials<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const url = `${API_BASE_URL}${endpoint}`;
  const response = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  const data: ApiResponse<T> = await response.json();

  if (!response.ok) {
    let errorMsg = data.message || `Request failed with status ${response.status}`;
    if (data.errors) {
      if (Array.isArray(data.errors) && data.errors.length > 0) {
        const details = data.errors
          .map((e: any) =>
            typeof e === 'string'
              ? e
              : e.message || (e.field ? `${e.field}: ${e.message}` : '')
          )
          .filter(Boolean);
        if (details.length > 0) {
          errorMsg = details.join('. ');
        }
      } else if (typeof data.errors === 'string') {
        errorMsg = data.errors;
      }
    }
    const error = new Error(errorMsg);
    (error as unknown as { errors?: unknown }).errors = data.errors;
    throw error;
  }

  return data;
}

export const attendanceService = {
  /**
   * Get attendance sheet for a course on a date (defaults to today)
   */
  async getCourseAttendanceSheet(
    courseId: string,
    date?: string
  ): Promise<ApiResponse<CourseAttendanceSheetResponse>> {
    const query = date ? `?date=${encodeURIComponent(date)}` : '';
    return fetchWithCredentials<CourseAttendanceSheetResponse>(
      `/attendance/course/${courseId}${query}`
    );
  },

  /**
   * Save / submit attendance sheet
   */
  async markCourseAttendance(
    payload: MarkCourseAttendancePayload
  ): Promise<ApiResponse<CourseAttendanceSheetResponse>> {
    return fetchWithCredentials<CourseAttendanceSheetResponse>('/attendance/mark', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  /**
   * Instant scan attendance for a single student (QR, barcode, or ID)
   */
  async quickScanAttendance(
    payload: QuickScanPayload
  ): Promise<ApiResponse<QuickScanResult>> {
    return fetchWithCredentials<QuickScanResult>('/attendance/quick-scan', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  /**
   * Get past attendance history sessions for a course
   */
  async getCourseAttendanceHistory(
    courseId: string
  ): Promise<ApiResponse<AttendanceHistorySessionSummary[]>> {
    return fetchWithCredentials<AttendanceHistorySessionSummary[]>(
      `/attendance/course/${courseId}/history`
    );
  },

  /**
   * Student views their own attendance records
   */
  async getMyAttendance(
    courseId?: string
  ): Promise<ApiResponse<StudentSelfAttendanceResponse>> {
    const query = courseId ? `?courseId=${encodeURIComponent(courseId)}` : '';
    return fetchWithCredentials<StudentSelfAttendanceResponse>(
      `/attendance/my${query}`
    );
  },
};

