import { z } from 'zod';

export const createCourseSchema = z.object({
  title: z
    .string()
    .min(3, 'Course title must be at least 3 characters')
    .max(150, 'Course title cannot exceed 150 characters'),
  code: z
    .string()
    .min(2, 'Course code must be at least 2 characters')
    .max(30, 'Course code cannot exceed 30 characters')
    .regex(/^[a-zA-Z0-9-_]+$/, 'Course code must contain only letters, numbers, hyphens, and underscores'),
  description: z
    .string()
    .min(5, 'Course description must be at least 5 characters')
    .max(3000, 'Course description cannot exceed 3000 characters'),
  category: z
    .string()
    .min(2, 'Course category is required')
    .max(60, 'Course category cannot exceed 60 characters'),
  thumbnailUrl: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  duration: z.string().min(1, 'Course duration is required').max(60, 'Duration is too long'),
  durationWeeks: z.number().int().positive('Duration weeks must be positive').optional(),
  level: z
    .enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'beginner', 'intermediate', 'advanced'])
    .default('BEGINNER'),
  deliveryMode: z
    .enum(['PHYSICAL', 'ONLINE', 'HYBRID', 'physical', 'online', 'hybrid'])
    .default('HYBRID'),
  feeLKR: z.number().min(0, 'Course fee cannot be negative').default(0),
  status: z.enum(['DRAFT', 'ACTIVE', 'INACTIVE', 'ARCHIVED']).default('DRAFT'),
});

export const updateCourseSchema = z.object({
  title: z.string().min(3).max(150).optional(),
  code: z
    .string()
    .min(2)
    .max(30)
    .regex(/^[a-zA-Z0-9-_]+$/, 'Course code must contain only letters, numbers, hyphens, and underscores')
    .optional(),
  description: z.string().min(5).max(3000).optional(),
  category: z.string().min(2).max(60).optional(),
  thumbnailUrl: z.string().url().optional().or(z.literal('')),
  duration: z.string().min(1).max(60).optional(),
  durationWeeks: z.number().int().positive().optional(),
  level: z
    .enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'beginner', 'intermediate', 'advanced'])
    .optional(),
  deliveryMode: z
    .enum(['PHYSICAL', 'ONLINE', 'HYBRID', 'physical', 'online', 'hybrid'])
    .optional(),
  feeLKR: z.number().min(0).optional(),
  status: z.enum(['DRAFT', 'ACTIVE', 'INACTIVE', 'ARCHIVED']).optional(),
});

export const updateCourseStatusSchema = z.object({
  status: z.enum(['DRAFT', 'ACTIVE', 'INACTIVE', 'ARCHIVED'], {
    errorMap: () => ({ message: 'Status must be DRAFT, ACTIVE, INACTIVE, or ARCHIVED' }),
  }),
});

export const assignTeacherSchema = z.object({
  teacherId: z.string().min(1, 'Teacher ID is required'),
  notes: z.string().max(500, 'Notes cannot exceed 500 characters').optional(),
});

export const courseIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid course ID format'),
});

export const courseTeacherParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid course ID format'),
  teacherId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid teacher ID format'),
});

export const courseQuerySchema = z.object({
  page: z.string().regex(/^\d+$/).transform(Number).optional(),
  limit: z.string().regex(/^\d+$/).transform(Number).optional(),
  search: z.string().optional(),
  category: z.string().optional(),
  status: z.enum(['DRAFT', 'ACTIVE', 'INACTIVE', 'ARCHIVED']).optional(),
  sortBy: z.enum(['createdAt', 'title', 'code', 'category', 'status']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  myCourses: z.string().optional(),
});
