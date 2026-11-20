import { z } from 'zod';

export const contactInquirySchema = z.object({
  fullName: z
    .string({ required_error: 'Full name is required' })
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(100, 'Full name cannot exceed 100 characters'),
  email: z
    .string({ required_error: 'Email address is required' })
    .trim()
    .email('Please provide a valid email address'),
  phoneNumber: z
    .string({ required_error: 'Phone number is required' })
    .trim()
    .min(7, 'Please provide a valid phone number')
    .max(20, 'Phone number cannot exceed 20 characters'),
  subject: z
    .string({ required_error: 'Subject is required' })
    .trim()
    .min(3, 'Subject must be at least 3 characters')
    .max(150, 'Subject cannot exceed 150 characters'),
  message: z
    .string({ required_error: 'Message is required' })
    .trim()
    .min(10, 'Message must be at least 10 characters')
    .max(2000, 'Message cannot exceed 2000 characters'),
});

export const publicCourseQuerySchema = z.object({
  page: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z.string().optional().transform((val) => (val ? Math.min(parseInt(val, 10), 50) : 12)),
  search: z.string().optional(),
  category: z.string().optional(),
  level: z.string().optional(),
  deliveryMode: z.string().optional(),
});

