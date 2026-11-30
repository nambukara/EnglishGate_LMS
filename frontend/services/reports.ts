import { ApiResponse } from '@/types';
import { fetchWithCredentials } from './http-client';

export interface OverviewReportData {
  students: {
    total: number;
    onlineRegistrations: number;
    physicalRegistrations: number;
  };
  courses: {
    total: number;
    active: number;
  };
  enrollments: {
    totalActive: number;
  };
  subscriptions: {
    activeCount: number;
  };
  finances: {
    totalRevenueLKR: number;
    verifiedPaymentCount: number;
  };
  attendance: {
    totalSessionsMarked: number;
    presentRecords: number;
    absentRecords: number;
    overallRatePercent: number;
  };
  generatedAt: string;
}

export interface RegistrationReportData {
  summary: {
    byRegistrationType: Record<string, number>;
    byLearningMode: Record<string, number>;
  };
  recent: Array<{
    studentId: string;
    userCode: string;
    fullName: string;
    email: string;
    phone: string;
    registrationType: 'ONLINE' | 'PHYSICAL';
    learningMode: string;
    registeredAt: string;
  }>;
}

export interface EnrollmentReportData {
  courseBreakdown: Array<{
    courseId: string;
    title: string;
    code: string;
    deliveryMode: string;
    feeLKR: number;
    enrolledCount: number;
  }>;
  learningModeBreakdown: Record<string, number>;
}

export interface PaymentReportData {
  byPaymentMethod: Array<{
    _id: string;
    totalRevenue: number;
    count: number;
  }>;
  byStatus: Array<{
    _id: string;
    count: number;
    amount: number;
  }>;
  monthlyRevenue: Array<{
    _id: string;
    totalLKR: number;
    count: number;
  }>;
  recentTransactions: Array<{
    paymentId: string;
    receiptNumber: string;
    amountLKR: number;
    status: string;
    method: string;
    billingMonth: string;
    courseTitle: string;
    studentName: string;
    studentCode: string;
    createdAt: string;
  }>;
}

export interface AttendanceReportData {
  overall: {
    totalRecords: number;
    presentRecords: number;
    ratePercent: number;
    byStatus: Record<string, number>;
  };
  bySessionType: Array<{
    sessionType: string;
    total: number;
    present: number;
    ratePercent: number;
  }>;
  byCourse: Array<{
    courseId: string;
    title: string;
    code: string;
    deliveryMode: string;
    totalMarked: number;
    presentMarked: number;
    absentMarked: number;
    ratePercent: number;
  }>;
}

export const reportsApi = {
  async getOverview(): Promise<ApiResponse<OverviewReportData>> {
    return fetchWithCredentials<OverviewReportData>('/reports/overview');
  },

  async getRegistrations(): Promise<ApiResponse<RegistrationReportData>> {
    return fetchWithCredentials<RegistrationReportData>('/reports/registrations');
  },

  async getEnrollments(): Promise<ApiResponse<EnrollmentReportData>> {
    return fetchWithCredentials<EnrollmentReportData>('/reports/enrollments');
  },

  async getPayments(): Promise<ApiResponse<PaymentReportData>> {
    return fetchWithCredentials<PaymentReportData>('/reports/payments');
  },

  async getAttendance(courseId?: string): Promise<ApiResponse<AttendanceReportData>> {
    const query = courseId ? `?courseId=${courseId}` : '';
    return fetchWithCredentials<AttendanceReportData>(`/reports/attendance${query}`);
  },

  async getTeachers(): Promise<ApiResponse<any>> {
    return fetchWithCredentials<any>('/reports/teachers');
  },
};
