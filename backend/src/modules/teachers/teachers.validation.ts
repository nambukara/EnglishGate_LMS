import { z } from 'zod';

export const createTeacherSchema = z.object({
  userId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID format'),
  teacherIdNumber: z.string().min(3, 'Teacher ID number is required'),
  specialization: z.array(z.string()).min(1, 'At least one specialization is required'),
  bio: z.string().optional(),
  hourlyRateLKR: z.number().positive().optional(),
});

export const teacherIdParamSchema = z.object({
  id: z.string().min(1, 'Teacher identifier is required'),
});

export const teacherSlugParamSchema = z.object({
  slug: z.string().min(1, 'Slug or teacher ID is required'),
});

const urlOrEmpty = z
  .string()
  .refine((val) => !val || /^https?:\/\/.+/i.test(val), {
    message: 'Must be a valid URL starting with http:// or https://',
  })
  .optional();

export const updateTeacherProfileSchema = z.object({
  isPublic: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  slug: z
    .string()
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase alphanumeric with hyphens (e.g. sarah-perera)')
    .optional()
    .or(z.literal('')),
  specialization: z.array(z.string()).optional(),
  bio: z.string().max(3000, 'Bio cannot exceed 3000 characters').optional(),
  qualifications: z.array(z.string()).optional(),
  experienceYears: z.number().min(0).max(60).optional(),
  showContactNumber: z.boolean().optional(),
  publicContactNumber: z.string().max(30).optional(),
  socialLinks: z
    .object({
      linkedin: urlOrEmpty,
      website: urlOrEmpty,
      twitter: urlOrEmpty,
      facebook: urlOrEmpty,
    })
    .optional(),
  profileImage: z.string().optional(),
});

export const toggleTeacherVisibilitySchema = z.object({
  isPublic: z.boolean(),
});

export const toggleTeacherFeaturedSchema = z.object({
  isFeatured: z.boolean(),
});

export const publicTeacherQuerySchema = z.object({
  page: z.union([z.string(), z.number()]).optional(),
  limit: z.union([z.string(), z.number()]).optional(),
  search: z.string().optional(),
  specialization: z.string().optional(),
  featured: z.union([z.string(), z.boolean()]).optional(),
});
