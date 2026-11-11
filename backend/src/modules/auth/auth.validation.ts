import { z } from 'zod';
import { isValidSriLankanPhone, normalizeSriLankanPhone } from '../../utils/phone';
import { isStrongPassword } from '../../utils/password';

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
    address: z.string().min(3, 'Permanent address is required (at least 3 characters)'),
    birthday: z
      .string()
      .refine((val) => !isNaN(Date.parse(val)), {
        message: 'Please provide a valid date of birth',
      })
      .refine(
        (val) => {
          const d = new Date(val);
          const now = new Date();
          return d < now;
        },
        {
          message: 'Date of birth cannot be today or a future date',
        }
      )
      .refine(
        (val) => {
          const d = new Date(val);
          const minAgeDate = new Date();
          minAgeDate.setFullYear(minAgeDate.getFullYear() - 5);
          return d <= minAgeDate;
        },
        {
          message: 'Student must be at least 5 years old to register',
        }
      )
      .refine(
        (val) => {
          const d = new Date(val);
          const maxAgeDate = new Date();
          maxAgeDate.setFullYear(maxAgeDate.getFullYear() - 100);
          return d >= maxAgeDate;
        },
        {
          message: 'Please provide a realistic birth year (maximum age 100)',
        }
      ),
    isidNumber: z.string().min(2, 'ISID number is required (e.g. ISID-2026)'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters long')
      .refine(isStrongPassword, {
        message:
          'Password must contain at least 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character',
      }),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match. Please ensure both password fields are identical.',
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  identifier: z.string().min(1, 'User ID is required'),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('Please provide a valid email address'),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, 'Password reset token is required'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters long')
      .refine(isStrongPassword, {
        message:
          'Password must contain at least 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character',
      }),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });
