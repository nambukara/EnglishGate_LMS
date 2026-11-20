import { Router } from 'express';
import { attendanceController } from './attendance.controller';
import { validateRequest } from '../../middleware/validate';
import {
  markCourseAttendanceSchema,
  quickScanAttendanceSchema,
  courseAttendanceParamSchema,
  attendanceDateQuerySchema,
} from './attendance.validation';
import { authenticate, authorize } from '../../middleware/auth';

const router = Router();

// All attendance routes require authentication
router.use(authenticate);

// 1. Bulk / Sheet Attendance Marking (Teacher, Center Manager, Admin)
router.post(
  '/mark',
  authorize('TEACHER', 'CENTER_MANAGER', 'ADMIN'),
  validateRequest({ body: markCourseAttendanceSchema }),
  attendanceController.markAttendance
);

// 2. Fast QR / Barcode / ID Scanning (Teacher, Center Manager, Admin)
router.post(
  '/quick-scan',
  authorize('TEACHER', 'CENTER_MANAGER', 'ADMIN'),
  validateRequest({ body: quickScanAttendanceSchema }),
  attendanceController.quickScan
);

// 3. Student views their own attendance history
router.get(
  '/my',
  authorize('STUDENT'),
  attendanceController.getMyAttendance
);

// 4. Retrieve course attendance history / aggregated sessions (Teacher, Center Manager, Admin)
router.get(
  '/course/:courseId/history',
  authorize('TEACHER', 'CENTER_MANAGER', 'ADMIN'),
  validateRequest({ params: courseAttendanceParamSchema }),
  attendanceController.getCourseHistory
);

// 5. Retrieve course attendance sheet for a specific date (Teacher, Center Manager, Admin)
router.get(
  '/course/:courseId',
  authorize('TEACHER', 'CENTER_MANAGER', 'ADMIN'),
  validateRequest({
    params: courseAttendanceParamSchema,
    query: attendanceDateQuerySchema,
  }),
  attendanceController.getCourseSheet
);

export default router;

