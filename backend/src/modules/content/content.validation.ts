import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

// Safe URL validator that strictly rejects dangerous schemes
const safeUrlSchema = z
  .string()
  .url('Must be a valid URL')
  .refine(
    (val) => {
      try {
        const parsed = new URL(val);
        const protocol = parsed.protocol.toLowerCase();
        return protocol === 'https:' || protocol === 'http:';
      } catch {
        return false;
      }
    },
    { message: 'Only secure HTTP/HTTPS URLs are allowed (javascript:, data:, file: schemes are rejected)' }
  );

// ==========================================
// MODULE SCHEMAS
// ==========================================
export const createModuleSchema = z.object({
  title: z
    .string()
    .min(3, 'Module title must be at least 3 characters')
    .max(150, 'Module title cannot exceed 150 characters'),
  description: z.string().max(1000, 'Description cannot exceed 1000 characters').optional(),
  order: z.number().int().positive('Order must be a positive integer').optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'UNPUBLISHED']).default('DRAFT'),
});

export const updateModuleSchema = z.object({
  title: z.string().min(3).max(150).optional(),
  description: z.string().max(1000).optional(),
  order: z.number().int().positive().optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'UNPUBLISHED']).optional(),
});

export const reorderSchema = z.object({
  order: z.number().int().positive('Order must be a positive integer'),
});

// ==========================================
// LESSON SCHEMAS
// ==========================================
export const createLessonSchema = z.object({
  title: z
    .string()
    .min(2, 'Lesson title must be at least 2 characters')
    .max(150, 'Lesson title cannot exceed 150 characters'),
  description: z.string().max(2000, 'Description cannot exceed 2000 characters').optional(),
  lessonType: z.enum(['PDF', 'URL', 'TEXT']).default('TEXT'),
  content: z.string().optional(),
  order: z.number().int().positive('Order must be a positive integer').optional(),
  estimatedDuration: z.string().max(50).optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'UNPUBLISHED']).default('DRAFT'),
});

export const updateLessonSchema = z.object({
  title: z.string().min(2).max(150).optional(),
  description: z.string().max(2000).optional(),
  lessonType: z.enum(['PDF', 'URL', 'TEXT']).optional(),
  content: z.string().optional(),
  order: z.number().int().positive().optional(),
  estimatedDuration: z.string().max(50).optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'UNPUBLISHED']).optional(),
});

// ==========================================
// EXTERNAL RESOURCE SCHEMAS
// ==========================================
export const createResourceSchema = z.object({
  title: z
    .string()
    .min(2, 'Resource title must be at least 2 characters')
    .max(150, 'Resource title cannot exceed 150 characters'),
  description: z.string().max(1000).optional(),
  url: safeUrlSchema,
  resourceType: z
    .enum(['GOOGLE_DRIVE', 'YOUTUBE', 'DOCUMENTATION', 'EXTERNAL_WEBSITE', 'OTHER'])
    .default('EXTERNAL_WEBSITE'),
});

export const updateResourceSchema = z.object({
  title: z.string().min(2).max(150).optional(),
  description: z.string().max(1000).optional(),
  url: safeUrlSchema.optional(),
  resourceType: z
    .enum(['GOOGLE_DRIVE', 'YOUTUBE', 'DOCUMENTATION', 'EXTERNAL_WEBSITE', 'OTHER'])
    .optional(),
});

// ==========================================
// PARAM SCHEMAS
// ==========================================
export const idParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid ID format'),
});

export const courseIdParamSchema = z.object({
  courseId: z.string().regex(objectIdRegex, 'Invalid course ID format'),
});

export const moduleIdParamSchema = z.object({
  moduleId: z.string().regex(objectIdRegex, 'Invalid module ID format'),
});

export const lessonIdParamSchema = z.object({
  lessonId: z.string().regex(objectIdRegex, 'Invalid lesson ID format'),
});
