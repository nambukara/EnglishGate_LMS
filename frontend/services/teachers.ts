import { fetchWithCredentials } from './http-client';
import {
  AdminTeacherProfile,
  UpdateTeacherProfilePayload,
  Course,
} from '@/types';

export interface TeacherFilterParams {
  search?: string;
  isPublic?: boolean;
  isFeatured?: boolean;
}

export const teachersApi = {
  /**
   * Fetch all teachers with administrative public profile status
   */
  getTeacherProfiles: async (params: TeacherFilterParams = {}) => {
    const query = new URLSearchParams();
    if (params.search) query.append('search', params.search);
    if (params.isPublic !== undefined) query.append('isPublic', String(params.isPublic));
    if (params.isFeatured !== undefined) query.append('isFeatured', String(params.isFeatured));

    const qs = query.toString() ? `?${query.toString()}` : '';
    return fetchWithCredentials<AdminTeacherProfile[]>(`/teachers/profiles${qs}`);
  },

  /**
   * Fetch a single teacher profile configuration by ID or userCode
   */
  getTeacherProfile: async (teacherId: string) => {
    return fetchWithCredentials<AdminTeacherProfile>(`/teachers/${encodeURIComponent(teacherId)}/profile`);
  },

  /**
   * Update or create a teacher public profile configuration (Admin only)
   */
  updateTeacherProfile: async (teacherId: string, payload: UpdateTeacherProfilePayload) => {
    return fetchWithCredentials<AdminTeacherProfile>(`/teachers/${encodeURIComponent(teacherId)}/profile`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  /**
   * Fast toggle profile public visibility (Admin only)
   */
  toggleVisibility: async (teacherId: string, isPublic: boolean) => {
    return fetchWithCredentials<{ id: string; isPublic: boolean }>(
      `/teachers/${encodeURIComponent(teacherId)}/profile/visibility`,
      {
        method: 'PATCH',
        body: JSON.stringify({ isPublic }),
      }
    );
  },

  /**
   * Fast toggle featured status (Admin only)
   */
  toggleFeatured: async (teacherId: string, isFeatured: boolean) => {
    return fetchWithCredentials<{ id: string; isFeatured: boolean }>(
      `/teachers/${encodeURIComponent(teacherId)}/profile/featured`,
      {
        method: 'PATCH',
        body: JSON.stringify({ isFeatured }),
      }
    );
  },

  /**
   * Remove custom teacher profile image (Admin only)
   */
  removeProfileImage: async (teacherId: string) => {
    return fetchWithCredentials<{ id: string; profileImage: string }>(
      `/teachers/${encodeURIComponent(teacherId)}/profile/image`,
      {
        method: 'DELETE',
      }
    );
  },

  /**
   * Get courses assigned to a teacher
   */
  getAssignedCourses: async (teacherId: string) => {
    return fetchWithCredentials<Course[]>(`/teachers/${encodeURIComponent(teacherId)}/courses`);
  },
};
