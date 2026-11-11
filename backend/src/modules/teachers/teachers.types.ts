export interface ITeacherProfile {
  id: string;
  userId: string;
  teacherIdNumber: string; // e.g. "TCH-0001"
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

