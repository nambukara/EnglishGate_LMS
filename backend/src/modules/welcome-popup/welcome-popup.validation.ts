import { z } from 'zod';
import { isSafeUrl } from '../../utils/regex';

const safeTargetUrlSchema = z
  .string()
  .trim()
  .min(1, 'Clickable target URL link is required')
  .max(2048, 'Target URL is too long')
  .refine((val) => isSafeUrl(val, { allowRelative: true }), {
    message: 'Target URL must be a valid http(s) URL or a relative path starting with /',
  });

const safeImageUrlSchema = z
  .string()
  .trim()
  .min(1, 'Slide photo/image is required')
  .max(3_000_000, 'Slide image payload exceeds maximum permitted size')
  .refine((val) => isSafeUrl(val, { allowRelative: true, allowDataImage: true }), {
    message: 'Image must be a valid http(s) URL, relative path, or PNG/JPEG/WebP data image',
  });

export const createWelcomeSlideSchema = z.object({
  title: z.string().trim().max(150).optional(),
  imageUrl: safeImageUrlSchema,
  targetUrl: safeTargetUrlSchema,
  description: z.string().trim().max(500).optional(),
  buttonText: z.string().trim().max(60).optional(),
  isActive: z.boolean().optional(),
  order: z.number().int().min(0).max(1000).optional(),
});

export const updateWelcomeSlideSchema = z.object({
  title: z.string().trim().max(150).optional(),
  imageUrl: safeImageUrlSchema.optional(),
  targetUrl: safeTargetUrlSchema.optional(),
  description: z.string().trim().max(500).optional(),
  buttonText: z.string().trim().max(60).optional(),
  isActive: z.boolean().optional(),
  order: z.number().int().min(0).max(1000).optional(),
});

export const welcomeSlideIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid slide ID format'),
});
