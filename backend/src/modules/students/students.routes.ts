import { Router } from 'express';
import { studentController } from './students.controller';
import { zoomController } from '../zoom/zoom.controller';
import { authenticate } from '../../middleware/auth';
import { validateRequest } from '../../middleware/validate';
import { createStudentSchema, studentIdParamSchema } from './students.validation';

const router = Router();

router.get('/me/meetings', authenticate, zoomController.getMyStudentMeetings);
router.get('/', studentController.getAll);
router.post('/', validateRequest({ body: createStudentSchema }), studentController.create);
router.get('/:id', validateRequest({ params: studentIdParamSchema }), studentController.getById);

export default router;

