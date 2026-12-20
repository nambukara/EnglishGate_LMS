import {
  ApiResponse,
  Course,
  TeacherPublicProfile,
  TeacherProfileDetailResponse,
} from '../types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

async function fetchPublic<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
  const url = `${API_BASE_URL}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> | undefined),
    },
  });

  let data: ApiResponse<T>;
  const contentType = response.headers.get('content-type') || '';
  if (response.status === 204) {
    data = { success: true, message: 'No content', data: null as unknown as T };
  } else if (contentType.includes('application/json')) {
    data = await response.json();
  } else {
    const text = await response.text();
    try {
      data = JSON.parse(text);
    } catch {
      data = {
        success: response.ok,
        message: response.ok
          ? 'OK'
          : `Request failed with status ${response.status}`,
        data: null as unknown as T,
      };
    }
  }

  if (!response.ok) {
    let errorMsg = data.message || `Request failed with status ${response.status}`;
    if (data.errors) {
      if (Array.isArray(data.errors) && data.errors.length > 0) {
        const details = data.errors
          .map((e: any) => (typeof e === 'string' ? e : e.message || (e.field ? `${e.field}: ${e.message}` : '')))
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

export interface PublicCourseFilterParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  deliveryMode?: string;
}

export interface PublicTeacherFilterParams {
  page?: number;
  limit?: number;
  search?: string;
  specialization?: string;
  featured?: boolean;
}

export interface PublicInstituteInfo {
  activeCourses: number;
  activeTeachers: number;
  activeStudents: number;
  branchesCount: number;
  establishedYear: number;
  currency: string;
  billingCycle: string;
}

export interface ContactInquiryPayload {
  fullName: string;
  email: string;
  phoneNumber: string;
  subject: string;
  message: string;
}

export const publicApi = {
  /**
   * Fetch active, publicly accessible courses with pagination and filters
   */
  getCourses: async (params: PublicCourseFilterParams = {}) => {
    const query = new URLSearchParams();
    if (params.page) query.append('page', params.page.toString());
    if (params.limit) query.append('limit', params.limit.toString());
    if (params.search) query.append('search', params.search);
    if (params.category) query.append('category', params.category);
    if (params.deliveryMode) query.append('deliveryMode', params.deliveryMode);

    const qs = query.toString() ? `?${query.toString()}` : '';
    return fetchPublic<Course[]>(`/public/courses${qs}`);
  },

  /**
   * Fetch a single active course by ID (safe public fields only)
   */
  getCourseById: async (id: string) => {
    return fetchPublic<Course>(`/public/courses/${encodeURIComponent(id)}`);
  },

  /**
   * Fetch institute overview and verified real-time statistics
   */
  getInstituteInfo: async () => {
    return fetchPublic<PublicInstituteInfo>('/public/institute');
  },

  /**
   * Submit a prospective student or parent inquiry
   */
  submitContactInquiry: async (payload: ContactInquiryPayload) => {
    return fetchPublic<{ id: string }>('/public/contact-inquiries', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  /**
   * Fetch active, publicly accessible teachers with pagination and filters
   */
  getTeachers: async (params: PublicTeacherFilterParams = {}) => {
    const query = new URLSearchParams();
    if (params.page) query.append('page', params.page.toString());
    if (params.limit) query.append('limit', params.limit.toString());
    if (params.search) query.append('search', params.search);
    if (params.specialization) query.append('specialization', params.specialization);
    if (params.featured !== undefined) query.append('featured', String(params.featured));

    const qs = query.toString() ? `?${query.toString()}` : '';
    return fetchPublic<TeacherPublicProfile[]>(`/public/teachers${qs}`);
  },

  /**
   * Fetch featured active teachers for landing page
   */
  getFeaturedTeachers: async (limit = 3) => {
    return fetchPublic<TeacherPublicProfile[]>(`/public/teachers/featured?limit=${limit}`);
  },

  /**
   * Fetch a single teacher public profile by slug or ID with assigned active courses
   */
  getTeacherBySlug: async (slug: string) => {
    return fetchPublic<TeacherProfileDetailResponse>(`/public/teachers/${encodeURIComponent(slug)}`);
  },
};

