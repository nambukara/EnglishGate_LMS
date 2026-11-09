import { Router } from 'express';
import { courseController } from './courses.controller';
import { validateRequest } from '../../middleware/validate';
import { createCourseSchema, courseIdParamSchema } from './courses.validation';

const router = Router();

router.get('/', courseController.getAll);
router.post('/', validateRequest({ body: createCourseSchema }), courseController.create);
router.get('/:id', validateRequest({ params: courseIdParamSchema }), courseController.getById);

export default router;

