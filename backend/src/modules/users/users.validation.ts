import { z } from 'zod';
import { isValidSriLankanPhone, normalizeSriLankanPhone } from '../../utils/phone';
import { isStrongPassword } from '../../utils/password';
import { isUnder18 } from '../../utils/age';

export const createUserSchema = z
  .object({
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
      .optional()
      .refine((val) => !val || isStrongPassword(val), {
        message:
          'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character',
      }),
    role: z.enum(['ADMIN', 'TEACHER', 'STUDENT', 'CENTER_MANAGER']),
    gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
    address: z.string().optional(),
    birthday: z
      .string()
      .optional()
      .refine(
        (val) => {
          if (!val) return true;
          const d = new Date(val);
          return !isNaN(d.getTime()) && d < new Date();
        },
        {
          message: 'Please provide a valid date of birth in the past',
        }
      ),
    profileImage: z.string().optional(),
    studentProfile: z
      .object({
        isidNumber: z.string().optional(),
        learningMode: z.enum(['physical', 'online', 'hybrid']).optional(),
        registrationType: z.enum(['ONLINE', 'PHYSICAL']).optional(),
        parentName: z.string().optional(),
        parentPhone: z.string().optional(),
        guardianName: z.string().optional(),
        guardianPhone: z.string().optional(),
      })
      .optional(),
    teacherProfile: z
      .object({
        specialization: z.array(z.string()).optional(),
        bio: z.string().optional(),
      })
      .optional(),
    centerManagerProfile: z
      .object({
        centerName: z.string().optional(),
        branchCode: z.string().optional(),
        contactNumber: z.string().optional(),
        address: z.string().optional(),
      })
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === 'STUDENT' && data.birthday && isUnder18(data.birthday)) {
      const pName = data.studentProfile?.parentName || data.studentProfile?.guardianName;
        const pPhone = data.studentProfile?.parentPhone || data.studentProfile?.guardianPhone;

        if (!pName || pName.trim().length < 2) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Parent or Guardian name is required for students under 18 years old',
            path: ['studentProfile', 'parentName'],
          });
        }

        if (!pPhone || !pPhone.trim()) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Parent or Guardian contact number is required for students under 18 years old',
            path: ['studentProfile', 'parentPhone'],
          });
        } else if (!isValidSriLankanPhone(pPhone.trim())) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message:
              'Please enter a valid Sri Lankan mobile number for the parent or guardian (e.g. 0771234567 or +94771234567)',
            path: ['studentProfile', 'parentPhone'],
          });
        }
      }
    });

export const updateUserSchema = z.object({
  firstName: z.string().min(2, 'First name must be at least 2 characters').optional(),
  lastName: z.string().min(2, 'Last name must be at least 2 characters').optional(),
  email: z.string().email('Please provide a valid email address').optional(),
  phoneNumber: z
    .string()
    .refine(isValidSriLankanPhone, {
      message: 'Invalid Sri Lankan phone number',
    })
    .transform(normalizeSriLankanPhone)
    .optional(),
  role: z.enum(['ADMIN', 'TEACHER', 'STUDENT', 'CENTER_MANAGER']).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION']).optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
  address: z.string().optional(),
  birthday: z
    .string()
    .optional()
    .refine(
      (val) => {
        if (!val) return true;
        const d = new Date(val);
        return !isNaN(d.getTime()) && d < new Date();
      },
      {
        message: 'Please provide a valid date of birth in the past',
      }
    ),
  profileImage: z.string().optional(),
  studentProfile: z
    .object({
      isidNumber: z.string().optional(),
      learningMode: z.enum(['physical', 'online', 'hybrid']).optional(),
      registrationType: z.enum(['ONLINE', 'PHYSICAL']).optional(),
      parentName: z.string().optional(),
      parentPhone: z.string().optional(),
      guardianName: z.string().optional(),
      guardianPhone: z.string().optional(),
    })
    .optional(),
  teacherProfile: z
    .object({
      specialization: z.array(z.string()).optional(),
      bio: z.string().optional(),
    })
    .optional(),
  centerManagerProfile: z
    .object({
      centerName: z.string().optional(),
      branchCode: z.string().optional(),
      contactNumber: z.string().optional(),
      address: z.string().optional(),
    })
    .optional(),
});

export const updateStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION']),
  reason: z.string().optional(),
});

export const userIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID format'),
});
