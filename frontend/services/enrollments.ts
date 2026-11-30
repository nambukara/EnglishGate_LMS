import { ApiResponse, CourseEnrolledStudentsResponse, MyEnrolledCourseItem, StudentEnrollmentLearningMode } from '@/types';
import { fetchWithCredentials } from './http-client';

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
