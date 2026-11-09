export interface IStudentProfile {
  id: string;
  userId: string;
  studentIdNumber: string; // e.g. "EG-STU-2026-001"
  gradeLevel?: string;
  learningMode: 'physical' | 'online' | 'hybrid';
  centerLocation?: string;
  parentName?: string;
  parentPhone?: string;
}

export interface CreateStudentDto {
  userId: string;
  studentIdNumber: string;
  gradeLevel?: string;
  learningMode: 'physical' | 'online' | 'hybrid';
  centerLocation?: string;
  parentName?: string;
  parentPhone?: string;
}

