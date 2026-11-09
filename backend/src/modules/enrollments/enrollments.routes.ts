import { Router } from 'express';
import { enrollmentController } from './enrollments.controller';
import { validateRequest } from '../../middleware/validate';
import { createEnrollmentSchema, enrollmentIdParamSchema } from './enrollments.validation';

const router = Router();

router.get('/', enrollmentController.getAll);
router.post('/', validateRequest({ body: createEnrollmentSchema }), enrollmentController.create);
router.get('/:id', validateRequest({ params: enrollmentIdParamSchema }), enrollmentController.getById);

export default router;

