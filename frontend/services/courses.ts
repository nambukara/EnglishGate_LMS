import {
  ApiResponse,
  Course,
  CourseStats,
  CourseAssignment,
  TeacherUser,
  CourseStatus,
  CourseLevel,
  DeliveryMode,
} from '../types';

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

export interface CourseFilterParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  deliveryMode?: DeliveryMode;
  status?: CourseStatus;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  myCourses?: boolean;
}

export interface CreateCoursePayload {
  title: string;
  code?: string;
  description: string;
  deliveryMode: DeliveryMode;
  feeLKR: number;
  thumbnailUrl?: string;
  classDate?: string;
  classTime?: string;
  time?: string;
  status?: CourseStatus;
  teacherId?: string;
  category?: string;
  duration?: string;
  durationWeeks?: number;
  level?: CourseLevel;
  whatIsIncluded?: string[];
}

export interface UpdateCoursePayload extends Partial<CreateCoursePayload> {}

export const coursesApi = {
  /**
   * Get courses with pagination and filters
   */
  getCourses: async (params: CourseFilterParams = {}) => {
    const query = new URLSearchParams();
    if (params.page) query.append('page', params.page.toString());
    if (params.limit) query.append('limit', params.limit.toString());
    if (params.search) query.append('search', params.search);
    if (params.category) query.append('category', params.category);
    if (params.deliveryMode) query.append('deliveryMode', params.deliveryMode);
    if (params.status) query.append('status', params.status);
    if (params.sortBy) query.append('sortBy', params.sortBy);
    if (params.sortOrder) query.append('sortOrder', params.sortOrder);
    if (params.myCourses) query.append('myCourses', 'true');

    const qs = query.toString() ? `?${query.toString()}` : '';
    return fetchWithCredentials<Course[]>(`/courses${qs}`);
  },

  /**
   * Get public active courses without authentication
   */
  getPublicCourses: async (params: CourseFilterParams = {}) => {
    const query = new URLSearchParams();
    if (params.page) query.append('page', params.page.toString());
    if (params.limit) query.append('limit', params.limit.toString());
    if (params.search) query.append('search', params.search);
    if (params.category) query.append('category', params.category);
    if (params.deliveryMode) query.append('deliveryMode', params.deliveryMode);
    const qs = query.toString() ? `?${query.toString()}` : '';
    return fetchWithCredentials<Course[]>(`/courses/public${qs}`);
  },

  /**
   * Get public course statistics without authentication
   */
  getPublicStats: async () => {
    return fetchWithCredentials<{ activeCourses: number; totalAssignments: number }>('/courses/public/stats');
  },

  /**
   * Get course statistics (Admin only)
   */
  getCourseStats: async () => {
    return fetchWithCredentials<CourseStats>('/courses/stats');
  },

  /**
   * Get a single course by ID
   */
  getCourseById: async (id: string) => {
    return fetchWithCredentials<Course>(`/courses/${id}`);
  },

  /**
   * Create a new course (Admin only)
   */
  createCourse: async (payload: CreateCoursePayload) => {
    return fetchWithCredentials<Course>('/courses', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  /**
   * Update course details (Admin only)
   */
  updateCourse: async (id: string, payload: UpdateCoursePayload) => {
    return fetchWithCredentials<Course>(`/courses/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  /**
   * Update course status (Admin only)
   */
  updateCourseStatus: async (id: string, status: CourseStatus) => {
    return fetchWithCredentials<Course>(`/courses/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  /**
   * Delete a course (Admin only)
   */
  deleteCourse: async (id: string) => {
    return fetchWithCredentials<{ id: string; message: string }>(`/courses/${id}`, {
      method: 'DELETE',
    });
  },

  /**
   * Get teachers assigned to a course
   */
  getCourseTeachers: async (courseId: string, includeHistory = false) => {
    const qs = includeHistory ? '?includeHistory=true' : '';
    return fetchWithCredentials<CourseAssignment[]>(`/courses/${courseId}/teachers${qs}`);
  },

  /**
   * Assign a teacher to a course (Admin only)
   */
  assignTeacher: async (courseId: string, teacherId: string, notes?: string) => {
    return fetchWithCredentials<CourseAssignment>(`/courses/${courseId}/teachers`, {
      method: 'POST',
      body: JSON.stringify({ teacherId, notes }),
    });
  },

  /**
   * Remove a teacher assignment (Admin only)
   */
  removeTeacher: async (courseId: string, teacherId: string) => {
    return fetchWithCredentials<{ message: string; assignment: CourseAssignment }>(
      `/courses/${courseId}/teachers/${teacherId}`,
      {
        method: 'DELETE',
      }
    );
  },

  /**
   * Get all registered teachers (Admin only - for teacher assignment selection)
   */
  getAvailableTeachers: async (search?: string) => {
    const qs = search ? `?search=${encodeURIComponent(search)}` : '';
    return fetchWithCredentials<TeacherUser[]>(`/teachers${qs}`);
  },

  /**
   * Get courses assigned to current teacher
   */
  getMyAssignedCourses: async () => {
    return fetchWithCredentials<Course[]>('/teachers/me/courses');
  },

  /**
   * Get courses assigned to a specific teacher
   */
  getTeacherCourses: async (teacherId: string) => {
    return fetchWithCredentials<Course[]>(`/teachers/${teacherId}/courses`);
  },
};

export const coursesService = coursesApi;


