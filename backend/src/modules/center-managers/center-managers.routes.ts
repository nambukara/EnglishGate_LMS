import { Router } from 'express';
import { centerManagerController } from './center-managers.controller';
import { authenticate, authorize } from '../../middleware/auth';
import { validateRequest } from '../../middleware/validate';
import { createCenterManagerSchema, centerManagerIdParamSchema } from './center-managers.validation';

const router = Router();

router.use(authenticate);

router.get('/', authorize('ADMIN'), centerManagerController.getAll);
router.post(
  '/',
  authorize('ADMIN'),
  validateRequest({ body: createCenterManagerSchema }),
  centerManagerController.create
);
router.get(
  '/:id',
  authorize('ADMIN', 'CENTER_MANAGER'),
  validateRequest({ params: centerManagerIdParamSchema }),
  centerManagerController.getById
);

export default router;

