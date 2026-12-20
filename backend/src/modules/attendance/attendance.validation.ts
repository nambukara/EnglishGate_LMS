import { z } from 'zod';

export const markCourseAttendanceSchema = z.object({
  courseId: z.string().min(1, 'Course ID is required'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
  sessionType: z.enum(['PHYSICAL', 'ONLINE']).optional().default('PHYSICAL'),
  records: z
    .array(
      z.object({
        studentId: z.string().min(1, 'Student ID is required'),
        status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED']),
        notes: z.string().max(250).optional(),
      })
    )
    .min(1, 'At least one attendance record must be provided'),
});

export const quickScanAttendanceSchema = z.object({
  courseId: z.string().min(1, 'Course ID is required'),
  studentIdentifier: z.string().min(1, 'Student identifier (ID code / ISID / QR) is required').max(100),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format').optional(),
  status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED']).optional().default('PRESENT'),
  sessionType: z.enum(['PHYSICAL', 'ONLINE']).optional().default('PHYSICAL'),
  notes: z.string().max(250).optional(),
});

export const courseAttendanceParamSchema = z.object({
  courseId: z.string().min(1, 'Course ID is required'),
});

export const attendanceDateQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format').optional(),
});

