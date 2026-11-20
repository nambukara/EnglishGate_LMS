export type EnrollmentStatus = 'active' | 'completed' | 'suspended' | 'cancelled';
export type LearningMode = 'physical' | 'online' | 'hybrid';

export interface IEnrollment {
  id: string;
  studentId: string;
  userId?: string;
  courseId: string;
  enrolledAt: Date;
  status: EnrollmentStatus;
  learningMode: LearningMode;
  notes?: string;
  enrolledBy?: string;
}

export interface CreateEnrollmentDto {
  courseId: string;
  studentId?: string;
  userId?: string;
  learningMode?: LearningMode;
  notes?: string;
}

export interface EnrolledStudentResponse {
  enrollmentId: string;
  enrolledAt: Date;
  status: EnrollmentStatus;
  learningMode: LearningMode;
  notes?: string;
  student: {
    studentRecordId: string;
    userId: string;
    userCode: string;
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber?: string;
    profileImage?: string;
    status: string;
  };
  enrolledBy?: {
    id: string;
    firstName: string;
    lastName: string;
    userCode?: string;
  };
}
