import { z } from 'zod';

export const createSubscriptionSchema = z.object({
  userId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID format'),
  courseId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid course ID format'),
  plan: z.enum(['monthly', 'termly', 'annual']),
  priceLKR: z.number().nonnegative('Price must be non-negative in LKR'),
  durationMonths: z.number().int().min(1).max(36),
});

export const subscriptionIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid subscription ID format'),
});

