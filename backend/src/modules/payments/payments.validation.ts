import { z } from 'zod';

export const createPaymentSchema = z.object({
  studentId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid student ID format'),
  courseId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid course ID format').optional(),
  amountLKR: z.number().positive('Amount must be positive in LKR'),
  paymentMethod: z.enum(['bank_transfer', 'cash_at_center', 'card_online']),
  receiptNumber: z.string().optional(),
  slipUrl: z.string().url().optional(),
  notes: z.string().optional(),
});

export const paymentIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid payment ID format'),
});

