import { Router } from 'express';
import { teacherController } from './teachers.controller';
import { validateRequest } from '../../middleware/validate';
import { createTeacherSchema, teacherIdParamSchema } from './teachers.validation';

const router = Router();

router.get('/', teacherController.getAll);
router.post('/', validateRequest({ body: createTeacherSchema }), teacherController.create);
router.get('/:id', validateRequest({ params: teacherIdParamSchema }), teacherController.getById);

export default router;

