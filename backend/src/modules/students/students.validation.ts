import { z } from 'zod';

export const createStudentSchema = z.object({
  userId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID format'),
  studentIdNumber: z.string().min(3, 'Student ID number is required'),
  gradeLevel: z.string().optional(),
  learningMode: z.enum(['physical', 'online', 'hybrid']).default('hybrid'),
  centerLocation: z.string().optional(),
  parentName: z.string().optional(),
  parentPhone: z.string().optional(),
});

export const studentIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid student profile ID format'),
});

