import { Router } from 'express';
import { teacherController } from './teachers.controller';
import { authenticate, authorize } from '../../middleware/auth';
import { validateRequest } from '../../middleware/validate';
import { createTeacherSchema, teacherIdParamSchema } from './teachers.validation';

const router = Router();

// Teacher portal - view my assigned courses (must be defined before /:id)
router.get('/me/courses', authenticate, authorize('TEACHER'), teacherController.getMyCourses);

// Admin or Teacher viewing specific teacher's courses
router.get(
  '/:id/courses',
  authenticate,
  authorize('ADMIN', 'TEACHER'),
  teacherController.getCoursesByTeacherId
);

// Admin & Center Manager view all registered teachers (with search)
router.get('/', authenticate, authorize('ADMIN', 'CENTER_MANAGER'), teacherController.getAll);

// Create teacher profile
router.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  validateRequest({ body: createTeacherSchema }),
  teacherController.create
);

// Get teacher profile by ID
router.get('/:id', authenticate, validateRequest({ params: teacherIdParamSchema }), teacherController.getById);

export default router;
