export type EnrollmentStatus = 'active' | 'completed' | 'suspended' | 'cancelled';

export interface IEnrollment {
  id: string;
  studentId: string;
  courseId: string;
  enrolledAt: Date;
  status: EnrollmentStatus;
  learningMode: 'physical' | 'online' | 'hybrid';
}

export interface CreateEnrollmentDto {
  studentId: string;
  courseId: string;
  learningMode?: 'physical' | 'online' | 'hybrid';
}

