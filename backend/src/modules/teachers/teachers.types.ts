export interface ITeacherProfile {
  id: string;
  userId: string;
  teacherIdNumber: string; // e.g. "EG-TCH-2026-001"
  specialization: string[];
  bio?: string;
  hourlyRateLKR?: number;
}

export interface CreateTeacherDto {
  userId: string;
  teacherIdNumber: string;
  specialization: string[];
  bio?: string;
  hourlyRateLKR?: number;
}

