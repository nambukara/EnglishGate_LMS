import { ApiResponse, CourseEnrolledStudentsResponse, MyEnrolledCourseItem, StudentEnrollmentLearningMode } from '@/types';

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

export interface CreateEnrollmentPayload {
  courseId: string;
  studentId?: string;
  userId?: string;
  learningMode?: StudentEnrollmentLearningMode;
  notes?: string;
}

export const enrollmentsApi = {
  /**
   * Enroll a student into a course (Admin & Center Manager)
   */
  async enrollStudent(payload: CreateEnrollmentPayload): Promise<ApiResponse<any>> {
    return fetchWithCredentials<any>('/enrollments', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  /**
   * View all enrolled students in a course (Admin, Center Manager, Teacher)
   */
  async getCourseEnrolledStudents(courseId: string): Promise<ApiResponse<CourseEnrolledStudentsResponse>> {
    return fetchWithCredentials<CourseEnrolledStudentsResponse>(`/enrollments/course/${courseId}`);
  },

  /**
   * Get authenticated student's enrolled courses (Student)
   */
  async getMyEnrolledCourses(): Promise<ApiResponse<MyEnrolledCourseItem[]>> {
    return fetchWithCredentials<MyEnrolledCourseItem[]>('/enrollments/my-courses');
  },

  /**
   * Self-enroll authenticated student into an online or hybrid course
   */
  async selfEnroll(courseId: string): Promise<ApiResponse<any>> {
    return fetchWithCredentials<any>('/enrollments/self-enroll', {
      method: 'POST',
      body: JSON.stringify({ courseId }),
    });
  },

  /**
   * Cancel / unenroll a student (Admin & Center Manager)
   */
  async cancelEnrollment(enrollmentId: string): Promise<ApiResponse<any>> {
    return fetchWithCredentials<any>(`/enrollments/${enrollmentId}`, {
      method: 'DELETE',
    });
  },

  /**
   * General enrollments list
   */
  async getEnrollments(): Promise<ApiResponse<any[]>> {
    return fetchWithCredentials<any[]>('/enrollments');
  },
};
