import {
  ApiResponse,
  CourseModule,
  Lesson,
  Material,
  ExternalResource,
  ContentStatus,
  LessonType,
  ResourceType,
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
    const errorMsg = data.message || `Request failed with status ${response.status}`;
    const error = new Error(errorMsg);
    (error as unknown as { errors?: unknown }).errors = data.errors;
    throw error;
  }

  return data;
}

export interface CreateModulePayload {
  title: string;
  description?: string;
  order?: number;
  status?: ContentStatus;
}

export interface UpdateModulePayload extends Partial<CreateModulePayload> {}

export interface CreateLessonPayload {
  title: string;
  description?: string;
  lessonType: LessonType;
  content?: string;
  order?: number;
  estimatedDuration?: string;
  status?: ContentStatus;
}

export interface UpdateLessonPayload extends Partial<CreateLessonPayload> {}

export interface CreateResourcePayload {
  title: string;
  description?: string;
  url: string;
  resourceType?: ResourceType;
}

export interface UpdateResourcePayload extends Partial<CreateResourcePayload> {}

export const contentApi = {
  // ==========================================
  // MODULES
  // ==========================================
  getModulesByCourse: (courseId: string) =>
    fetchWithCredentials<CourseModule[]>(`/courses/${courseId}/modules`),

  getModuleById: (id: string) =>
    fetchWithCredentials<CourseModule>(`/modules/${id}`),

  createModule: (courseId: string, payload: CreateModulePayload) =>
    fetchWithCredentials<CourseModule>(`/courses/${courseId}/modules`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateModule: (id: string, payload: UpdateModulePayload) =>
    fetchWithCredentials<CourseModule>(`/modules/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  reorderModule: (id: string, order: number) =>
    fetchWithCredentials<CourseModule>(`/modules/${id}/reorder`, {
      method: 'PATCH',
      body: JSON.stringify({ order }),
    }),

  publishModule: (id: string) =>
    fetchWithCredentials<CourseModule>(`/modules/${id}/publish`, {
      method: 'PATCH',
    }),

  unpublishModule: (id: string) =>
    fetchWithCredentials<CourseModule>(`/modules/${id}/unpublish`, {
      method: 'PATCH',
    }),

  deleteModule: (id: string) =>
    fetchWithCredentials<{ id: string; message: string }>(`/modules/${id}`, {
      method: 'DELETE',
    }),

  // ==========================================
  // LESSONS
  // ==========================================
  getLessonsByModule: (moduleId: string) =>
    fetchWithCredentials<Lesson[]>(`/modules/${moduleId}/lessons`),

  getLessonById: (id: string) =>
    fetchWithCredentials<Lesson>(`/lessons/${id}`),

  createLesson: (moduleId: string, payload: CreateLessonPayload) =>
    fetchWithCredentials<Lesson>(`/modules/${moduleId}/lessons`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateLesson: (id: string, payload: UpdateLessonPayload) =>
    fetchWithCredentials<Lesson>(`/lessons/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  reorderLesson: (id: string, order: number) =>
    fetchWithCredentials<Lesson>(`/lessons/${id}/reorder`, {
      method: 'PATCH',
      body: JSON.stringify({ order }),
    }),

  publishLesson: (id: string) =>
    fetchWithCredentials<Lesson>(`/lessons/${id}/publish`, {
      method: 'PATCH',
    }),

  unpublishLesson: (id: string) =>
    fetchWithCredentials<Lesson>(`/lessons/${id}/unpublish`, {
      method: 'PATCH',
    }),

  deleteLesson: (id: string) =>
    fetchWithCredentials<{ id: string; message: string }>(`/lessons/${id}`, {
      method: 'DELETE',
    }),

  // ==========================================
  // MATERIALS (PDFs)
  // ==========================================
  getMaterialsByLesson: (lessonId: string) =>
    fetchWithCredentials<Material[]>(`/lessons/${lessonId}/materials`),

  getMaterialsByModule: (moduleId: string) =>
    fetchWithCredentials<Material[]>(`/modules/${moduleId}/materials`),

  uploadMaterial: async (lessonId: string, file: File, title?: string): Promise<ApiResponse<Material>> => {
    const formData = new FormData();
    formData.append('file', file);
    if (title) formData.append('title', title);

    const response = await fetch(`${API_BASE_URL}/lessons/${lessonId}/materials`, {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });

    const data: ApiResponse<Material> = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Failed to upload PDF material');
    }
    return data;
  },

  uploadModuleMaterial: async (moduleId: string, file: File, title?: string): Promise<ApiResponse<Material>> => {
    const formData = new FormData();
    formData.append('file', file);
    if (title) formData.append('title', title);

    const response = await fetch(`${API_BASE_URL}/modules/${moduleId}/materials`, {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });

    const data: ApiResponse<Material> = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Failed to upload PDF document to module');
    }
    return data;
  },

  deleteMaterial: (id: string) =>
    fetchWithCredentials<{ id: string; message: string }>(`/materials/${id}`, {
      method: 'DELETE',
    }),

  getMaterialViewUrl: (id: string) => `${API_BASE_URL}/materials/${id}/view`,
  getMaterialDownloadUrl: (id: string) => `${API_BASE_URL}/materials/${id}/download`,

  // ==========================================
  // EXTERNAL RESOURCES (URLs)
  // ==========================================
  getResourcesByLesson: (lessonId: string) =>
    fetchWithCredentials<ExternalResource[]>(`/lessons/${lessonId}/resources`),

  getResourcesByModule: (moduleId: string) =>
    fetchWithCredentials<ExternalResource[]>(`/modules/${moduleId}/resources`),

  createResource: (lessonId: string, payload: CreateResourcePayload) =>
    fetchWithCredentials<ExternalResource>(`/lessons/${lessonId}/resources`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createModuleResource: (moduleId: string, payload: CreateResourcePayload) =>
    fetchWithCredentials<ExternalResource>(`/modules/${moduleId}/resources`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateResource: (id: string, payload: UpdateResourcePayload) =>
    fetchWithCredentials<ExternalResource>(`/resources/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteResource: (id: string) =>
    fetchWithCredentials<{ id: string; message: string }>(`/resources/${id}`, {
      method: 'DELETE',
    }),
};

