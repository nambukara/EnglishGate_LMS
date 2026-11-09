import { Request } from 'express';

export type UserRole = 'admin' | 'teacher' | 'student' | 'center_manager';

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: UserRole;
  instituteId?: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface HealthCheckResponse {
  status: 'ok' | 'degraded' | 'error';
  timestamp: string;
  uptime: number;
  environment: string;
  version: string;
}

