import { Router } from 'express';
import { centerManagerController } from './center-managers.controller';
import { validateRequest } from '../../middleware/validate';
import { createCenterManagerSchema, centerManagerIdParamSchema } from './center-managers.validation';

const router = Router();

router.get('/', centerManagerController.getAll);
router.post('/', validateRequest({ body: createCenterManagerSchema }), centerManagerController.create);
router.get('/:id', validateRequest({ params: centerManagerIdParamSchema }), centerManagerController.getById);

export default router;

