import { ApiResponse, User, UserRole } from '../types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

async function fetchWithCredentials<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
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

export interface UserFilterParams {
  page?: number;
  limit?: number;
  search?: string;
  role?: UserRole;
  status?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface CreateUserPayload {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  password?: string;
  role: UserRole;
  birthday?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER';
  address?: string;
  profileImage?: string;
  studentProfile?: {
    isidNumber?: string;
    learningMode?: 'physical' | 'online' | 'hybrid';
    registrationType?: 'ONLINE' | 'PHYSICAL';
    parentName?: string;
    parentPhone?: string;
  };
  teacherProfile?: {
    specialization?: string[];
    bio?: string;
  };
  centerManagerProfile?: {
    centerName?: string;
    branchCode?: string;
    contactNumber?: string;
    address?: string;
  };
}

export interface UpdateUserPayload {
  firstName?: string;
  lastName?: string;
  email?: string;
  phoneNumber?: string;
  role?: UserRole;
  status?: string;
  birthday?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER';
  address?: string;
  profileImage?: string;
  studentProfile?: {
    isidNumber?: string;
    learningMode?: 'physical' | 'online' | 'hybrid';
    registrationType?: 'ONLINE' | 'PHYSICAL';
    parentName?: string;
    parentPhone?: string;
  };
  teacherProfile?: {
    specialization?: string[];
    bio?: string;
  };
  centerManagerProfile?: {
    centerName?: string;
    branchCode?: string;
    contactNumber?: string;
    address?: string;
  };
}

export const usersApi = {
  getUsers: (params: UserFilterParams = {}) => {
    const query = new URLSearchParams();
    if (params.page) query.append('page', params.page.toString());
    if (params.limit) query.append('limit', params.limit.toString());
    if (params.search) query.append('search', params.search);
    if (params.role) query.append('role', params.role);
    if (params.status) query.append('status', params.status);
    if (params.sortBy) query.append('sortBy', params.sortBy);
    if (params.sortOrder) query.append('sortOrder', params.sortOrder);

    const queryString = query.toString();
    return fetchWithCredentials<User[]>(`/users${queryString ? `?${queryString}` : ''}`);
  },

  getUserById: (id: string) => fetchWithCredentials<User>(`/users/${id}`),

  createUser: (data: CreateUserPayload) =>
    fetchWithCredentials<User>('/users', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateUser: (id: string, data: UpdateUserPayload) =>
    fetchWithCredentials<User>(`/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  updateUserStatus: (id: string, status: string, reason?: string) =>
    fetchWithCredentials<User>(`/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, reason }),
    }),

  deleteUser: (id: string) =>
    fetchWithCredentials<{ id: string; userCode?: string; deleted: boolean }>(`/users/${id}`, {
      method: 'DELETE',
    }),

  uploadProfileImage: async (file: File) => {
    const formData = new FormData();
    formData.append('profileImage', file);
    const url = `${API_BASE_URL}/users/upload-profile-image`;
    const response = await fetch(url, {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Failed to upload profile picture');
    }
    return data as ApiResponse<{ imageUrl: string }>;
  },
};

