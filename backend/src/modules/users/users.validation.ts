import { z } from 'zod';
import { isValidSriLankanPhone, normalizeSriLankanPhone } from '../../utils/phone';
import { isStrongPassword } from '../../utils/password';

export const createUserSchema = z.object({
  firstName: z.string().min(2, 'First name must be at least 2 characters'),
  lastName: z.string().min(2, 'Last name must be at least 2 characters'),
  email: z.string().email('Please provide a valid email address'),
  phoneNumber: z
    .string()
    .refine(isValidSriLankanPhone, {
      message: 'Invalid Sri Lankan phone number (e.g., 0771234567 or +94771234567)',
    })
    .transform(normalizeSriLankanPhone),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long')
    .refine(isStrongPassword, {
      message:
        'Password must contain at least 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character',
    }),
  role: z.enum(['ADMIN', 'TEACHER', 'STUDENT', 'CENTER_MANAGER']),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
  address: z.string().optional(),
  birthday: z.string().optional(),
  profileImage: z.string().optional(),
  studentProfile: z
    .object({
      isidNumber: z.string().optional(),
      gradeLevel: z.string().optional(),
      learningMode: z.enum(['physical', 'online', 'hybrid']).optional(),
      centerLocation: z.string().optional(),
      guardianName: z.string().optional(),
      guardianPhone: z.string().optional(),
    })
    .optional(),
  teacherProfile: z
    .object({
      specialization: z.array(z.string()).optional(),
      bio: z.string().optional(),
      hourlyRateLKR: z.number().optional(),
    })
    .optional(),
  centerManagerProfile: z
    .object({
      branchCode: z.string().optional(),
      centerName: z.string().optional(),
      contactNumber: z.string().optional(),
      address: z.string().optional(),
    })
    .optional(),
});

export const updateUserSchema = z.object({
  firstName: z.string().min(2).optional(),
  lastName: z.string().min(2).optional(),
  phoneNumber: z
    .string()
    .refine(isValidSriLankanPhone, {
      message: 'Invalid Sri Lankan phone number',
    })
    .transform(normalizeSriLankanPhone)
    .optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
  address: z.string().optional(),
  birthday: z.string().optional(),
  profileImage: z.string().optional(),
});

export const updateStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION']),
  reason: z.string().optional(),
});

export const userIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID format'),
});
