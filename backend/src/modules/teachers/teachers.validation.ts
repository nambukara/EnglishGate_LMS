import { z } from 'zod';

export const createTeacherSchema = z.object({
  userId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID format'),
  teacherIdNumber: z.string().min(3, 'Teacher ID number is required'),
  specialization: z.array(z.string()).min(1, 'At least one specialization is required'),
  bio: z.string().optional(),
  hourlyRateLKR: z.number().positive().optional(),
});

export const teacherIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid teacher profile ID format'),
});

