import { Router } from 'express';
import { studentController } from './students.controller';
import { zoomController } from '../zoom/zoom.controller';
import { authenticate, authorize } from '../../middleware/auth';
import { validateRequest } from '../../middleware/validate';
import { createStudentSchema, studentIdParamSchema } from './students.validation';

const router = Router();

router.use(authenticate);

router.get('/me/meetings', authorize('STUDENT'), zoomController.getMyStudentMeetings);
router.get('/', authorize('ADMIN', 'CENTER_MANAGER'), studentController.getAll);
router.post(
  '/',
  authorize('ADMIN', 'CENTER_MANAGER'),
  validateRequest({ body: createStudentSchema }),
  studentController.create
);
router.get(
  '/:id',
  authorize('ADMIN', 'CENTER_MANAGER', 'STUDENT'),
  validateRequest({ params: studentIdParamSchema }),
  studentController.getById
);

export default router;

