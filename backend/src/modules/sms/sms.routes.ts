import { Router } from 'express';
import { smsController } from './sms.controller';
import { authenticate, authorize } from '../../middleware/auth';

const router = Router();

// Only ADMIN and CENTER_MANAGER can view gateway status or trigger test SMS
router.get('/status', authenticate, authorize('ADMIN', 'CENTER_MANAGER'), smsController.getStatus);
router.post('/send-test', authenticate, authorize('ADMIN', 'CENTER_MANAGER'), smsController.sendTestSms);

export default router;

