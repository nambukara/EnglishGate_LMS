import { z } from 'zod';

const SAFE_SLIP_DATA_URI = /^data:(image\/(png|jpeg|jpg|webp)|application\/pdf);base64,[A-Za-z0-9+/=]+$/i;

function isSafeSlipValue(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.length > 3_000_000) return false;
  if (SAFE_SLIP_DATA_URI.test(trimmed)) return true;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.startsWith('/\\')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    // Allow plain deposit reference strings (e.g. "BOC-REF-99214") while rejecting scheme-like or HTML/XSS chars
    return !/[:<>'"`]/.test(trimmed) && trimmed.length <= 200;
  }
}

export const createPaymentSchema = z.object({
  studentId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid student ID format').optional(),
  userId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID format').optional(),
  courseId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid course ID format'),
  amountLKR: z.number().positive('Tuition amount must be a positive number in LKR').max(10_000_000),
  paymentMethod: z.enum(['bank_transfer', 'cash_at_center', 'card_online']),
  billingMonth: z.string().min(3).max(50).optional(),
  receiptNumber: z.string().max(50).optional(),
  slipUrl: z
    .string()
    .refine(isSafeSlipValue, {
      message: 'Invalid payment slip format. Allowed: PNG/JPEG/WebP/PDF upload, http(s) URL, or deposit reference.',
    })
    .optional(),
  notes: z.string().max(500).optional(),
  status: z.enum(['pending', 'verified', 'failed', 'refunded']).optional(),
});

export const updatePaymentStatusSchema = z.object({
  status: z.enum(['pending', 'verified', 'failed', 'refunded']),
  notes: z.string().max(500).optional(),
});

export const verifyPaymentBodySchema = z.object({
  notes: z.string().max(500).optional(),
});

export const refundPaymentBodySchema = z.object({
  reason: z.string().max(500).optional(),
});

export const paymentQuerySchema = z.object({
  studentId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid student ID format').optional(),
  courseId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid course ID format').optional(),
  status: z.enum(['pending', 'verified', 'failed', 'refunded']).optional(),
  paymentMethod: z.enum(['bank_transfer', 'cash_at_center', 'card_online']).optional(),
  search: z.string().max(100).optional(),
});

export const paymentIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid payment ID format'),
});
