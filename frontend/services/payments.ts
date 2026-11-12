import { ApiResponse } from '@/types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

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
    throw new Error(data.message || `Request failed with status ${response.status}`);
  }

  return data;
}

export interface PaymentRecord {
  id: string;
  studentId: string | { id?: string; studentIdNumber?: string; firstName?: string; lastName?: string };
  courseId?: string | { id?: string; title?: string; code?: string };
  amountLKR: number;
  currency: string;
  paymentMethod: 'bank_transfer' | 'cash_at_center' | 'card_online' | string;
  status: 'pending' | 'verified' | 'failed' | 'refunded' | string;
  receiptNumber?: string;
  slipUrl?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export const paymentsApi = {
  getPayments: async (): Promise<ApiResponse<PaymentRecord[]>> => {
    return fetchWithCredentials<PaymentRecord[]>('/payments');
  },
  getPaymentById: async (id: string): Promise<ApiResponse<PaymentRecord>> => {
    return fetchWithCredentials<PaymentRecord>(`/payments/${id}`);
  },
};
