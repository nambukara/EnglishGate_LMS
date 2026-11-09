import { Router } from 'express';
import { studentController } from './students.controller';
import { validateRequest } from '../../middleware/validate';
import { createStudentSchema, studentIdParamSchema } from './students.validation';

const router = Router();

router.get('/', studentController.getAll);
router.post('/', validateRequest({ body: createStudentSchema }), studentController.create);
router.get('/:id', validateRequest({ params: studentIdParamSchema }), studentController.getById);

export default router;

