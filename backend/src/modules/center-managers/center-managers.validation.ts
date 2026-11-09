import { z } from 'zod';

export const createCenterManagerSchema = z.object({
  userId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID format'),
  centerName: z.string().min(2, 'Center name is required'),
  branchCode: z.string().min(2, 'Branch code is required'),
  contactNumber: z.string().min(8, 'Contact number is required'),
  address: z.string().optional(),
});

export const centerManagerIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid center manager ID format'),
});

