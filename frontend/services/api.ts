import { ApiResponse, SystemHealthData, DatabaseHealthData } from '../types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
  const url = `${API_BASE_URL}${endpoint}`;
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  const data: ApiResponse<T> = await response.json();

  if (!response.ok && !data.success) {
    throw new Error(data.message || `Request failed with status ${response.status}`);
  }

  return data;
}

export const apiService = {
  getSystemHealth: () => request<SystemHealthData>('/health'),
  getDatabaseHealth: () => request<DatabaseHealthData>('/health/database'),
};

