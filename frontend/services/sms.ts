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

export interface SmsGatewayStatus {
  configured: boolean;
  senderId: string;
  apiUrl: string;
  hasUserId: boolean;
  apiKeyMasked: string | null;
}

export interface AudienceCountData {
  totalUsers: number;
  validPhonesCount: number;
  role: string;
}

export interface BroadcastHistoryItem {
  id: string;
  timestamp: string;
  type: 'BULK_SMS_BROADCAST' | 'COURSE_BULK_SMS';
  targetRole?: string;
  courseTitle?: string;
  courseCode?: string;
  messagePreview: string;
  totalTargeted: number;
  sentCount: number;
  failedCount: number;
  sender?: {
    name: string;
    role?: string;
    email?: string;
  };
}

export interface BroadcastResult {
  totalTargeted: number;
  sentCount: number;
  failedCount: number;
  targetRole?: string;
  courseId?: string;
  courseTitle?: string;
}

export const smsApi = {
  getStatus: async (): Promise<ApiResponse<SmsGatewayStatus>> => {
    return fetchWithCredentials<SmsGatewayStatus>('/sms/status');
  },

  sendTestSms: async (payload: { recipientPhone: string; message?: string }): Promise<ApiResponse<any>> => {
    return fetchWithCredentials<any>('/sms/send-test', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getAudienceCount: async (role?: string): Promise<ApiResponse<AudienceCountData>> => {
    const qs = role ? `?role=${role}` : '';
    return fetchWithCredentials<AudienceCountData>(`/sms/audience-count${qs}`);
  },

  getBroadcastHistory: async (): Promise<ApiResponse<BroadcastHistoryItem[]>> => {
    return fetchWithCredentials<BroadcastHistoryItem[]>('/sms/history');
  },

  broadcastToUsers: async (payload: {
    message: string;
    targetRole?: 'ALL' | 'STUDENT' | 'TEACHER' | 'CENTER_MANAGER';
    senderId?: string;
  }): Promise<ApiResponse<BroadcastResult>> => {
    return fetchWithCredentials<BroadcastResult>('/sms/broadcast', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  broadcastToCourseStudents: async (
    courseId: string,
    payload: { message: string; senderId?: string }
  ): Promise<ApiResponse<BroadcastResult>> => {
    return fetchWithCredentials<BroadcastResult>(`/sms/courses/${courseId}/broadcast`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
