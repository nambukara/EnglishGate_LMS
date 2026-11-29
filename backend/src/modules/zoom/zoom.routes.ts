import { Router } from 'express';
import { zoomController } from './zoom.controller';
import { authenticate, authorize } from '../../middleware/auth';
import { validateRequest } from '../../middleware/validate';
import {
  createZoomMeetingSchema,
  updateZoomMeetingSchema,
  zoomMeetingIdParamSchema,
  zoomRecordingIdParamSchema,
} from './zoom.validation';

const router = Router();

// ==========================================
// PUBLIC WEBHOOK ENDPOINT
// ==========================================
router.post('/webhooks', zoomController.handleWebhook);
router.post('/webhook', zoomController.handleWebhook);

// ==========================================
// INTEGRATION STATUS (ADMIN ONLY)
// ==========================================
router.get(
  '/status',
  authenticate,
  authorize('ADMIN'),
  zoomController.getStatus
);

// ==========================================
// MEETING ENDPOINTS
// ==========================================
router.get(
  '/meetings',
  authenticate,
  zoomController.getAll
);

router.post(
  '/meetings',
  authenticate,
  authorize('ADMIN', 'CENTER_MANAGER', 'TEACHER'),
  validateRequest({ body: createZoomMeetingSchema }),
  zoomController.create
);

router.get(
  '/meetings/:id',
  authenticate,
  validateRequest({ params: zoomMeetingIdParamSchema }),
  zoomController.getById
);

router.patch(
  '/meetings/:id',
  authenticate,
  authorize('ADMIN', 'CENTER_MANAGER', 'TEACHER'),
  validateRequest({ params: zoomMeetingIdParamSchema, body: updateZoomMeetingSchema }),
  zoomController.update
);

router.delete(
  '/meetings/:id',
  authenticate,
  authorize('ADMIN', 'CENTER_MANAGER', 'TEACHER'),
  validateRequest({ params: zoomMeetingIdParamSchema }),
  zoomController.delete
);

router.post(
  '/meetings/:id/cancel',
  authenticate,
  authorize('ADMIN', 'CENTER_MANAGER', 'TEACHER'),
  validateRequest({ params: zoomMeetingIdParamSchema }),
  zoomController.cancel
);

router.post(
  '/meetings/:id/join',
  authenticate,
  validateRequest({ params: zoomMeetingIdParamSchema }),
  zoomController.join
);

// ==========================================
// CLOUD RECORDINGS ENDPOINTS
// ==========================================
router.get(
  '/recordings',
  authenticate,
  zoomController.getRecordings
);

router.patch(
  '/recordings/:id/publish',
  authenticate,
  authorize('ADMIN', 'CENTER_MANAGER', 'TEACHER'),
  validateRequest({ params: zoomRecordingIdParamSchema }),
  zoomController.publishRecording
);

router.patch(
  '/recordings/:id/unpublish',
  authenticate,
  authorize('ADMIN', 'CENTER_MANAGER', 'TEACHER'),
  validateRequest({ params: zoomRecordingIdParamSchema }),
  zoomController.unpublishRecording
);

router.get(
  '/recordings/:id/access',
  authenticate,
  validateRequest({ params: zoomRecordingIdParamSchema }),
  zoomController.getRecordingAccess
);

// Alias root paths to meetings for compatibility
router.get('/', authenticate, zoomController.getAll);
router.post(
  '/',
  authenticate,
  authorize('ADMIN', 'CENTER_MANAGER', 'TEACHER'),
  validateRequest({ body: createZoomMeetingSchema }),
  zoomController.create
);
router.get('/:id', authenticate, zoomController.getById);

export default router;
