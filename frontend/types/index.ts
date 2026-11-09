export type UserRole = 'admin' | 'teacher' | 'student' | 'center_manager';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  phone?: string;
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
  active?: boolean;
}

export interface NavItem {
  title: string;
  href: string;
  iconName: string;
  badge?: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data: T;
  errors?: unknown;
}

export interface SystemHealthData {
  status: string;
  timestamp: string;
  uptimeSeconds: number;
  environment: string;
  version: string;
  service: string;
}

export interface DatabaseHealthData {
  database: string;
  status: 'connected' | 'disconnected' | 'connecting';
  readyState: number;
  host?: string;
  name?: string;
  pingMs?: number;
}

