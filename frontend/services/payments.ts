import { ApiResponse } from '@/types';
import { fetchWithCredentials } from './http-client';

export type PaymentMethodType = 'bank_transfer' | 'cash_at_center' | 'card_online';
export type PaymentStatusType = 'pending' | 'verified' | 'failed' | 'refunded';

export interface PaymentRecord {
  id: string;
  studentId: {
    id?: string;
    studentIdNumber?: string;
    userId?: {
      id?: string;
      userCode?: string;
      firstName?: string;
      lastName?: string;
      email?: string;
      phoneNumber?: string;
      profileImage?: string;
    };
  } | string;
  userId?: {
    id?: string;
    userCode?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
    phoneNumber?: string;
    profileImage?: string;
  } | string;
  courseId: {
    id?: string;
    _id?: string;
    title: string;
    code: string;
    deliveryMode?: string;
    feeLKR?: number;
  };
  amountLKR: number;
  currency: string;
  paymentMethod: PaymentMethodType;
  status: PaymentStatusType;
  billingMonth?: string;
  receiptNumber: string;
  slipUrl?: string;
  notes?: string;
  recordedBy?: {
    id?: string;
    firstName?: string;
    lastName?: string;
    userCode?: string;
  };
  verifiedBy?: {
    id?: string;
    firstName?: string;
    lastName?: string;
    userCode?: string;
  };
  verifiedAt?: string;
  subscriptionId?: any;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePaymentPayload {
  courseId: string;
  studentId?: string;
  userId?: string;
  amountLKR: number;
  paymentMethod: PaymentMethodType;
  billingMonth?: string;
  receiptNumber?: string;
  slipUrl?: string;
  notes?: string;
  status?: PaymentStatusType;
}

export interface PaymentStats {
  totalRevenueLKR: number;
  totalVerifiedCount: number;
  totalPendingCount: number;
  cashCollectedLKR: number;
  bankTransferLKR: number;
  activeSubscriptionsCount: number;
}

export const paymentsApi = {
  getPayments: async (params?: {
    studentId?: string;
    courseId?: string;
    status?: string;
    paymentMethod?: string;
    search?: string;
  }): Promise<ApiResponse<PaymentRecord[]>> => {
    const searchParams = new URLSearchParams();
    if (params?.studentId) searchParams.append('studentId', params.studentId);
    if (params?.courseId) searchParams.append('courseId', params.courseId);
    if (params?.status) searchParams.append('status', params.status);
    if (params?.paymentMethod) searchParams.append('paymentMethod', params.paymentMethod);
    if (params?.search) searchParams.append('search', params.search);

    const qs = searchParams.toString();
    return fetchWithCredentials<PaymentRecord[]>(`/payments${qs ? `?${qs}` : ''}`);
  },

  getPaymentById: async (id: string): Promise<ApiResponse<PaymentRecord>> => {
    return fetchWithCredentials<PaymentRecord>(`/payments/${id}`);
  },

  getStats: async (): Promise<ApiResponse<PaymentStats>> => {
    return fetchWithCredentials<PaymentStats>('/payments/stats');
  },

  recordTuitionPayment: async (payload: CreatePaymentPayload): Promise<ApiResponse<PaymentRecord>> => {
    return fetchWithCredentials<PaymentRecord>('/payments', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  verifyPayment: async (id: string, notes?: string): Promise<ApiResponse<PaymentRecord>> => {
    return fetchWithCredentials<PaymentRecord>(`/payments/${id}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ notes }),
    });
  },

  refundPayment: async (id: string, reason?: string): Promise<ApiResponse<PaymentRecord>> => {
    return fetchWithCredentials<PaymentRecord>(`/payments/${id}/refund`, {
      method: 'PATCH',
      body: JSON.stringify({ reason }),
    });
  },
};
