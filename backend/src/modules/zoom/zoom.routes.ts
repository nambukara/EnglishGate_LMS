import { Router } from 'express';
import { zoomController } from './zoom.controller';
import { validateRequest } from '../../middleware/validate';
import { createZoomMeetingSchema, zoomMeetingIdParamSchema } from './zoom.validation';

const router = Router();

router.get('/', zoomController.getAll);
router.post('/', validateRequest({ body: createZoomMeetingSchema }), zoomController.create);
router.get('/:id', validateRequest({ params: zoomMeetingIdParamSchema }), zoomController.getById);

export default router;

