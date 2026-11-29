export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';
export type AttendanceSessionType = 'PHYSICAL' | 'ONLINE';

export interface IAttendance {
  id: string;
  courseId: string;
  studentId: string;
  userId: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  sessionType: AttendanceSessionType;
  markedBy: string;
  markedByRole: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface MarkAttendanceRecordItem {
  studentId: string;
  status: AttendanceStatus;
  notes?: string;
}

export interface MarkCourseAttendanceDto {
  courseId: string;
  date: string; // YYYY-MM-DD
  sessionType?: AttendanceSessionType;
  records: MarkAttendanceRecordItem[];
}

export interface QuickScanAttendanceDto {
  courseId: string;
  studentIdentifier: string;
  date?: string; // YYYY-MM-DD
  status?: AttendanceStatus;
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
  attendanceRate: number; // percentage (0 - 100)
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
  status: AttendanceStatus | 'NOT_MARKED';
  notes?: string;
  sessionType?: AttendanceSessionType;
  markedAt?: Date;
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
  lastMarkedAt?: Date;
}

