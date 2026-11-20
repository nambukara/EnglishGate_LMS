import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const createZoomMeetingSchema = z.object({
  courseId: z
    .string({ required_error: 'Course ID is required' })
    .regex(objectIdRegex, 'Invalid course ID format'),
  lessonId: z
    .string()
    .regex(objectIdRegex, 'Invalid lesson ID format')
    .optional(),
  topic: z
    .string({ required_error: 'Topic is required' })
    .trim()
    .min(2, 'Topic must be at least 2 characters')
    .max(200, 'Topic cannot exceed 200 characters'),
  agenda: z
    .string()
    .trim()
    .max(2000, 'Agenda cannot exceed 2000 characters')
    .optional(),
  startTime: z
    .string({ required_error: 'Start time is required' })
    .refine((val) => !isNaN(Date.parse(val)), {
      message: 'Invalid ISO date string for start time',
    }),
  durationMinutes: z
    .number({ required_error: 'Duration is required' })
    .int('Duration must be an integer')
    .min(10, 'Duration must be at least 10 minutes')
    .max(480, 'Duration cannot exceed 480 minutes (8 hours)')
    .default(60),
  passcode: z
    .string()
    .min(4, 'Passcode must be at least 4 characters')
    .max(10, 'Passcode cannot exceed 10 characters')
    .optional(),
  timezone: z.string().default('Asia/Colombo').optional(),
});

export const updateZoomMeetingSchema = z.object({
  topic: z
    .string()
    .trim()
    .min(2, 'Topic must be at least 2 characters')
    .max(200, 'Topic cannot exceed 200 characters')
    .optional(),
  agenda: z
    .string()
    .trim()
    .max(2000, 'Agenda cannot exceed 2000 characters')
    .optional(),
  startTime: z
    .string()
    .refine((val) => !isNaN(Date.parse(val)), {
      message: 'Invalid ISO date string for start time',
    })
    .optional(),
  durationMinutes: z
    .number()
    .int()
    .min(10, 'Duration must be at least 10 minutes')
    .max(480, 'Duration cannot exceed 480 minutes')
    .optional(),
  passcode: z.string().min(4).max(10).optional(),
  status: z.enum(['SCHEDULED', 'LIVE', 'COMPLETED', 'CANCELLED']).optional(),
});

export const zoomMeetingIdParamSchema = z.object({
  id: z.string().min(1, 'Meeting ID parameter is required'),
});

export const zoomRecordingIdParamSchema = z.object({
  id: z.string().min(1, 'Recording ID parameter is required'),
});

export const courseIdParamSchema = z.object({
  courseId: z.string().regex(objectIdRegex, 'Invalid course ID format'),
});
