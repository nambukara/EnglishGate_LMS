export interface ICourse {
  id: string;
  code: string; // e.g. "EG-IELTS-01", "EG-GENENG-02"
  title: string;
  description: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  deliveryMode: 'physical' | 'online' | 'hybrid';
  feeLKR: number;
  durationWeeks: number;
  isActive: boolean;
}

export interface CreateCourseDto {
  code: string;
  title: string;
  description: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  deliveryMode: 'physical' | 'online' | 'hybrid';
  feeLKR: number;
  durationWeeks: number;
}

