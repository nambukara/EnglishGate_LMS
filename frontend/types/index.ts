export type UserRole = 'ADMIN' | 'TEACHER' | 'STUDENT' | 'CENTER_MANAGER';

export type AccountStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';

export type Gender = 'MALE' | 'FEMALE' | 'OTHER';

export interface User {
  id: string;
  userCode?: string;
  email: string;
  phoneNumber: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  status: AccountStatus;
  profileImage?: string;
  gender?: Gender;
  address?: string;
  birthday?: string;
  lastLoginAt?: string;
  profile?: unknown;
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
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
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

export type CourseLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
export type CourseStatus = 'DRAFT' | 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';
export type DeliveryMode = 'PHYSICAL' | 'ONLINE' | 'HYBRID';
export type AssignmentStatus = 'ACTIVE' | 'REMOVED';

export interface Course {
  id: string;
  title: string;
  code: string;
  description: string;
  category: string;
  thumbnailUrl?: string;
  duration: string;
  durationWeeks?: number;
  level: CourseLevel;
  deliveryMode: DeliveryMode;
  feeLKR: number;
  status: CourseStatus;
  isActive: boolean;
  createdBy?: {
    id: string;
    firstName: string;
    lastName: string;
    userCode?: string;
  } | string;
  createdAt: string;
  updatedAt: string;
  assignedTeachersCount?: number;
}

export interface CourseAssignment {
  id: string;
  courseId: string;
  teacherId: {
    id: string;
    userCode?: string;
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber?: string;
    profileImage?: string;
    status: AccountStatus;
  } | string;
  assignedBy: {
    id: string;
    firstName: string;
    lastName: string;
    userCode?: string;
  } | string;
  assignedAt: string;
  status: AssignmentStatus;
  removedAt?: string;
  removedBy?: {
    id: string;
    firstName: string;
    lastName: string;
    userCode?: string;
  } | string;
  notes?: string;
}

export interface TeacherUser {
  id: string;
  userCode?: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  status: AccountStatus;
  profileImage?: string;
  activeAssignmentsCount?: number;
  createdAt?: string;
}

export interface CourseStats {
  totalCourses: number;
  activeCourses: number;
  draftCourses: number;
  inactiveCourses: number;
  archivedCourses: number;
  totalAssignments: number;
}

