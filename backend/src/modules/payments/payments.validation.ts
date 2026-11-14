import { z } from 'zod';

export const createPaymentSchema = z
  .object({
    studentId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid student ID format').optional(),
    userId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID format').optional(),
    courseId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid course ID format'),
    amountLKR: z.number().positive('Tuition amount must be a positive number in LKR'),
    paymentMethod: z.enum(['bank_transfer', 'cash_at_center', 'card_online']),
    billingMonth: z.string().min(3).max(50).optional(),
    receiptNumber: z.string().max(50).optional(),
    slipUrl: z.string().optional(),
    notes: z.string().max(500).optional(),
    status: z.enum(['pending', 'verified', 'failed', 'refunded']).optional(),
  })
  .refine((data) => Boolean(data.studentId || data.userId), {
    message: 'Either studentId or userId must be provided',
    path: ['studentId'],
  });

export const updatePaymentStatusSchema = z.object({
  status: z.enum(['pending', 'verified', 'failed', 'refunded']),
  notes: z.string().max(500).optional(),
});

export const paymentIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid payment ID format'),
});
