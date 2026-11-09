import { z } from 'zod';

export const createEnrollmentSchema = z.object({
  studentId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid student ID format'),
  courseId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid course ID format'),
  learningMode: z.enum(['physical', 'online', 'hybrid']).default('hybrid'),
});

export const enrollmentIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid enrollment ID format'),
});

