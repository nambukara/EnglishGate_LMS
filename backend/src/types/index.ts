import { Request } from 'express';

export type UserRole = 'ADMIN' | 'TEACHER' | 'STUDENT' | 'CENTER_MANAGER';

export type AccountStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';

export type Gender = 'MALE' | 'FEMALE' | 'OTHER';

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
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
  search?: string;
  role?: UserRole;
  status?: AccountStatus;
}

export interface HealthCheckResponse {
  status: 'ok' | 'degraded' | 'error';
  timestamp: string;
  uptime: number;
  environment: string;
  version: string;
}
