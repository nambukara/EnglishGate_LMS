import { z } from 'zod';

export const createContentSchema = z.object({
  courseId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid course ID format'),
  title: z.string().min(2, 'Title is required'),
  description: z.string().optional(),
  type: z.enum(['pdf', 'video', 'audio', 'article', 'quiz']),
  fileUrl: z.string().url('Invalid file URL').optional(),
  orderIndex: z.number().int().min(0).default(0),
});

export const contentIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid content ID format'),
});

