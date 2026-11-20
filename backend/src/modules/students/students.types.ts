export interface IStudentProfile {
  id: string;
  userId: string;
  studentIdNumber: string; // e.g. "STU-260001"
  gradeLevel?: string;
  learningMode: 'physical' | 'online' | 'hybrid';
  centerLocation?: string;
  parentName?: string;
  parentPhone?: string;
  guardianName?: string;
  guardianPhone?: string;
}

export interface CreateStudentDto {
  userId: string;
  studentIdNumber: string;
  gradeLevel?: string;
  learningMode: 'physical' | 'online' | 'hybrid';
  centerLocation?: string;
  parentName?: string;
  parentPhone?: string;
  guardianName?: string;
  guardianPhone?: string;
}

