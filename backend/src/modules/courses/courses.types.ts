export type CourseLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
export type CourseStatus = 'DRAFT' | 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';
export type DeliveryMode = 'PHYSICAL' | 'ONLINE' | 'HYBRID';
export type AssignmentStatus = 'ACTIVE' | 'REMOVED';

export interface ICourse {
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
  createdBy?: string;
  createdAt?: string | Date;
  updatedAt?: string | Date;
  assignedTeachersCount?: number;
}

export interface CreateCourseDto {
  title: string;
  code: string;
  description: string;
  category: string;
  thumbnailUrl?: string;
  duration: string;
  durationWeeks?: number;
  level?: CourseLevel;
  deliveryMode?: DeliveryMode;
  feeLKR?: number;
  status?: CourseStatus;
}

export interface UpdateCourseDto {
  title?: string;
  code?: string;
  description?: string;
  category?: string;
  thumbnailUrl?: string;
  duration?: string;
  durationWeeks?: number;
  level?: CourseLevel;
  deliveryMode?: DeliveryMode;
  feeLKR?: number;
  status?: CourseStatus;
}

export interface CourseQueryFilters {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  status?: CourseStatus;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  myCourses?: boolean | string;
}

export interface AssignTeacherDto {
  teacherId: string;
  notes?: string;
}

export interface ICourseAssignment {
  id: string;
  courseId: string;
  teacherId: string;
  assignedBy: string;
  assignedAt: string | Date;
  status: AssignmentStatus;
  removedAt?: string | Date;
  removedBy?: string;
  notes?: string;
  teacher?: {
    id: string;
    userCode?: string;
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber?: string;
    profileImage?: string;
  };
  course?: ICourse;
}

export interface CourseStats {
  totalCourses: number;
  activeCourses: number;
  draftCourses: number;
  inactiveCourses: number;
  archivedCourses: number;
  totalAssignments: number;
}
