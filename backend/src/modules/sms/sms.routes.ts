import { Router } from 'express';
import { smsController } from './sms.controller';
import { authenticate, authorize } from '../../middleware/auth';
import { smsRateLimiter } from '../../middleware/rateLimiter';

const router = Router();

// Only authenticated users with appropriate roles
router.use(authenticate);

// Gateway status & diagnostics
router.get('/status', authorize('ADMIN', 'CENTER_MANAGER'), smsController.getStatus);
router.post('/send-test', authorize('ADMIN', 'CENTER_MANAGER'), smsRateLimiter, smsController.sendTestSms);

// Audience count preview & broadcast history
router.get('/audience-count', authorize('ADMIN', 'CENTER_MANAGER'), smsController.getAudienceCount);
router.get('/history', authorize('ADMIN', 'CENTER_MANAGER'), smsController.getBroadcastHistory);

// 1. Bulk custom SMS for all users (Admin & Center Manager)
router.post('/broadcast', authorize('ADMIN', 'CENTER_MANAGER'), smsRateLimiter, smsController.broadcastToUsers);

// 2. Bulk custom SMS inside course (send only enrolled students) - ADMIN, TEACHER, CENTER_MANAGER
router.post(
  '/courses/:courseId/broadcast',
  authorize('ADMIN', 'TEACHER', 'CENTER_MANAGER'),
  smsRateLimiter,
  smsController.broadcastToCourseStudents
);

export default router;
