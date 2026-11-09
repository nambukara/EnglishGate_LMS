import { z } from 'zod';

export const createCourseSchema = z.object({
  code: z.string().min(2, 'Course code is required'),
  title: z.string().min(3, 'Course title is required'),
  description: z.string().min(5, 'Course description is required'),
  level: z.enum(['beginner', 'intermediate', 'advanced']),
  deliveryMode: z.enum(['physical', 'online', 'hybrid']),
  feeLKR: z.number().positive('Course fee must be positive in LKR'),
  durationWeeks: z.number().int().positive('Duration must be positive integer weeks'),
});

export const courseIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid course ID format'),
});

