import { z } from 'zod';
import { isValidSriLankanPhone, normalizeSriLankanPhone } from '../../utils/phone';
import { isStrongPassword } from '../../utils/password';
import { isUnder18 } from '../../utils/age';

export const studentRegisterSchema = z
  .object({
    firstName: z.string().min(2, 'First name must be at least 2 characters'),
    lastName: z.string().min(2, 'Last name must be at least 2 characters'),
    email: z.string().email('Please enter a valid email address (e.g. student@example.com)'),
    phoneNumber: z
      .string()
      .refine(isValidSriLankanPhone, {
        message: 'Invalid Sri Lankan phone number format (e.g. 0771234567 or +94771234567)',
      })
      .transform(normalizeSriLankanPhone),
    gender: z.enum(['MALE', 'FEMALE', 'OTHER'], {
      errorMap: () => ({ message: 'Please select a gender (MALE, FEMALE, or OTHER)' }),
    }),
    address: z.string().optional(),
    birthday: z
      .string()
      .min(1, 'Date of birth is required')
      .refine((val) => {
        const d = new Date(val);
        return !isNaN(d.getTime()) && d < new Date();
      }, {
        message: 'Please provide a valid date of birth in the past',
      }),
    isidNumber: z.string().optional(),
    learningMode: z.enum(['online', 'physical', 'hybrid']).optional(),
    parentName: z.string().optional(),
    parentPhone: z.string().optional(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters long')
      .max(128, 'Password must not exceed 128 characters')
      .refine(isStrongPassword, {
        message:
          'Password must contain at least 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character',
      }),
    confirmPassword: z.string().max(128),
    otp: z.string().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match. Please ensure both password fields are identical.',
    path: ['confirmPassword'],
  })
  .superRefine((data, ctx) => {
    if (isUnder18(data.birthday)) {
      if (!data.parentName || data.parentName.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Parent or Guardian name is required for students under 18 years old',
          path: ['parentName'],
        });
      }

      if (!data.parentPhone || !data.parentPhone.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Parent or Guardian contact number is required for students under 18 years old',
          path: ['parentPhone'],
        });
      } else if (!isValidSriLankanPhone(data.parentPhone.trim())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Please enter a valid Sri Lankan mobile number for the parent or guardian (e.g. 0771234567 or +94771234567)',
          path: ['parentPhone'],
        });
      }
    }
  });

export const loginSchema = z.object({
  identifier: z.string().min(1, 'User ID is required').max(150),
  password: z.string().min(1, 'Password is required').max(128),
});

export const forgotPasswordSchema = z
  .object({
    phoneNumber: z.string().optional(),
    identifier: z.string().optional(),
    email: z.string().email('Please provide a valid email address').optional(),
  })
  .refine((data) => Boolean(data.phoneNumber || data.identifier || data.email), {
    message: 'Please provide your registered mobile number (e.g. 0771234567 or +94771234567)',
    path: ['phoneNumber'],
  });

export const resetPasswordSchema = z
  .object({
    token: z.string().optional(),
    phoneNumber: z.string().optional(),
    identifier: z.string().optional(),
    otp: z.string().regex(/^\d{6}$/, 'OTP must be a 6-digit numeric verification code').optional(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters long')
      .max(128, 'Password must not exceed 128 characters')
      .refine(isStrongPassword, {
        message:
          'Password must contain at least 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character',
      }),
    confirmPassword: z.string().max(128),
  })
  .refine((data) => Boolean(data.token || ((data.phoneNumber || data.identifier) && data.otp)), {
    message: 'Registered mobile number and 6-digit OTP code must be provided',
    path: ['otp'],
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required').max(128),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters long')
      .max(128, 'New password must not exceed 128 characters')
      .refine(isStrongPassword, {
        message:
          'Password must contain at least 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character',
      }),
    confirmPassword: z.string().min(1, 'Please confirm your new password').max(128),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'New passwords do not match',
    path: ['confirmPassword'],
  });

export const updateProfilePictureSchema = z.object({
  profileImage: z.string().max(3_000_000, 'Profile image payload exceeds maximum permitted size'),
});

export const sendRegistrationOtpSchema = z.object({
  email: z.string().email('Please enter a valid email address (e.g. student@example.com)'),
  phoneNumber: z
    .string()
    .refine(isValidSriLankanPhone, {
      message: 'Invalid Sri Lankan phone number format (e.g. 0771234567 or +94771234567)',
    })
    .transform(normalizeSriLankanPhone),
  firstName: z.string().optional(),
});

export const verifyRegistrationOtpSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  phoneNumber: z
    .string()
    .refine(isValidSriLankanPhone, {
      message: 'Invalid Sri Lankan phone number format',
    })
    .transform(normalizeSriLankanPhone),
  otp: z.string().length(6, 'Verification code must be exactly 6 digits'),
});

export const mfaVerifySchema = z.object({
  mfaToken: z.string().min(10, 'MFA session token is required'),
  otp: z.string().regex(/^\d{6}$/, 'MFA verification code must be exactly 6 digits'),
});

export const mfaResendSchema = z.object({
  mfaToken: z.string().min(10, 'MFA session token is required'),
});

