import { Router } from 'express';
import { subscriptionController } from './subscriptions.controller';
import { validateRequest } from '../../middleware/validate';
import { createSubscriptionSchema, subscriptionIdParamSchema } from './subscriptions.validation';
import { authenticate, authorize } from '../../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', authorize('ADMIN', 'CENTER_MANAGER', 'STUDENT'), subscriptionController.getAll);
router.post(
  '/',
  authorize('ADMIN', 'CENTER_MANAGER'),
  validateRequest({ body: createSubscriptionSchema }),
  subscriptionController.create
);
router.get(
  '/:id',
  authorize('ADMIN', 'CENTER_MANAGER', 'STUDENT'),
  validateRequest({ params: subscriptionIdParamSchema }),
  subscriptionController.getById
);

export default router;
