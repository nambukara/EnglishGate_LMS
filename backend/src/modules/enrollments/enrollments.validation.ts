import { z } from 'zod';

export const createEnrollmentSchema = z
  .object({
    courseId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid course ID format'),
    studentId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid student ID format').optional(),
    userId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID format').optional(),
    learningMode: z.enum(['physical', 'online', 'hybrid']).default('hybrid'),
    notes: z.string().max(500, 'Notes cannot exceed 500 characters').optional(),
  })
  .refine((data) => Boolean(data.studentId || data.userId), {
    message: 'Either studentId or userId must be provided to enroll a student',
    path: ['studentId'],
  });

export const enrollmentIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid enrollment ID format'),
});

export const selfEnrollSchema = z.object({
  courseId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid course ID format'),
});

export const courseIdParamSchema = z.object({
  courseId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid course ID format'),
});
