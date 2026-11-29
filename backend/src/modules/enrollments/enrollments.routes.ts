import { Router } from 'express';
import { enrollmentController } from './enrollments.controller';
import { validateRequest } from '../../middleware/validate';
import {
  createEnrollmentSchema,
  selfEnrollSchema,
  enrollmentIdParamSchema,
  courseIdParamSchema,
} from './enrollments.validation';
import { authenticate, authorize } from '../../middleware/auth';

const router = Router();

router.use(authenticate);

// 1. Student access to their own enrolled courses & online self-enrollment
router.get('/my-courses', authorize('STUDENT'), enrollmentController.getMyCourses);
router.post(
  '/self-enroll',
  authorize('STUDENT'),
  validateRequest({ body: selfEnrollSchema }),
  enrollmentController.selfEnroll
);

// 2. View enrolled students for a specific course (Admin, Center Manager, Teacher)
router.get(
  '/course/:courseId',
  authorize('ADMIN', 'CENTER_MANAGER', 'TEACHER'),
  validateRequest({ params: courseIdParamSchema }),
  enrollmentController.getCourseEnrolledStudents
);

// 3. General enrollments list & single enrollment (Admin & Center Manager)
router.get('/', authorize('ADMIN', 'CENTER_MANAGER'), enrollmentController.getAll);
router.post(
  '/',
  authorize('ADMIN', 'CENTER_MANAGER'),
  validateRequest({ body: createEnrollmentSchema }),
  enrollmentController.create
);
router.get(
  '/:id',
  authorize('ADMIN', 'CENTER_MANAGER'),
  validateRequest({ params: enrollmentIdParamSchema }),
  enrollmentController.getById
);

// 4. Cancel/Unenroll student (Admin & Center Manager)
router.delete(
  '/:id',
  authorize('ADMIN', 'CENTER_MANAGER'),
  validateRequest({ params: enrollmentIdParamSchema }),
  enrollmentController.cancel
);

export default router;
