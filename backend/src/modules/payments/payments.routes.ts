import { Router } from 'express';
import { paymentController } from './payments.controller';
import { validateRequest } from '../../middleware/validate';
import {
  createPaymentSchema,
  paymentIdParamSchema,
  paymentQuerySchema,
  verifyPaymentBodySchema,
  refundPaymentBodySchema,
} from './payments.validation';
import { authenticate, authorize } from '../../middleware/auth';

const router = Router();

router.use(authenticate);

// 1. Aggregated stats (Admin & Center Manager)
router.get('/stats', authorize('ADMIN', 'CENTER_MANAGER'), paymentController.getStats);

// 2. List payments with RBAC (Admin & Center Manager sees all; Student sees own)
router.get(
  '/',
  authorize('ADMIN', 'CENTER_MANAGER', 'STUDENT'),
  validateRequest({ query: paymentQuerySchema }),
  paymentController.getAll
);

// 3. Record tuition payment (Admin & Center Manager for any student; Student for own course enrollment)
router.post(
  '/',
  authorize('ADMIN', 'CENTER_MANAGER', 'STUDENT'),
  validateRequest({ body: createPaymentSchema }),
  paymentController.recordTuition
);

// 4. Get single payment (Admin, Center Manager, Student)
router.get(
  '/:id',
  authorize('ADMIN', 'CENTER_MANAGER', 'STUDENT'),
  validateRequest({ params: paymentIdParamSchema }),
  paymentController.getById
);

// 5. Verify payment (Admin & Center Manager)
router.patch(
  '/:id/verify',
  authorize('ADMIN', 'CENTER_MANAGER'),
  validateRequest({ params: paymentIdParamSchema, body: verifyPaymentBodySchema }),
  paymentController.verify
);

// 6. Refund payment (Admin & Center Manager)
router.patch(
  '/:id/refund',
  authorize('ADMIN', 'CENTER_MANAGER'),
  validateRequest({ params: paymentIdParamSchema, body: refundPaymentBodySchema }),
  paymentController.refund
);

export default router;
