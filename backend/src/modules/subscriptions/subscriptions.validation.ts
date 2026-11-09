import { z } from 'zod';

export const createSubscriptionSchema = z.object({
  userId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID format'),
  plan: z.enum(['monthly', 'termly', 'annual']),
  priceLKR: z.number().positive('Price must be positive in LKR'),
  durationMonths: z.number().int().positive(),
});

export const subscriptionIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid subscription ID format'),
});

