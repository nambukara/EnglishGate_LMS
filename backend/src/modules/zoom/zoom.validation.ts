import { z } from 'zod';

export const createZoomMeetingSchema = z.object({
  courseId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid course ID format'),
  teacherId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid teacher ID format'),
  topic: z.string().min(3, 'Topic is required'),
  startTime: z.string().datetime('Invalid ISO date string for start time'),
  durationMinutes: z.number().int().positive('Duration must be positive minutes'),
  passcode: z.string().optional(),
});

export const zoomMeetingIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid meeting record ID format'),
});

