import { Router } from 'express';
import { courseController } from './courses.controller';
import { contentController } from '../content/content.controller';
import { zoomController } from '../zoom/zoom.controller';
import { createModuleSchema } from '../content/content.validation';
import { authenticate, authorize } from '../../middleware/auth';
import { validateRequest } from '../../middleware/validate';
import {
  createCourseSchema,
  updateCourseSchema,
  updateCourseStatusSchema,
  assignTeacherSchema,
  courseIdParamSchema,
  courseTeacherParamSchema,
  courseQuerySchema,
} from './courses.validation';

const router = Router();

// Public endpoints (no authentication required)
router.get('/public', validateRequest({ query: courseQuerySchema }), courseController.getPublicCourses);
router.get('/public/stats', courseController.getPublicStats);

// 1. Statistics endpoint (Admin only)
router.get('/stats', authenticate, authorize('ADMIN'), courseController.getStats);

// 2. Course listing (Authenticated users with RBAC filtering)
router.get('/', authenticate, validateRequest({ query: courseQuerySchema }), courseController.getAll);

// 3. Create course (Admin only)
router.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  validateRequest({ body: createCourseSchema }),
  courseController.create
);

// 4. Course details (Authenticated with RBAC check)
router.get(
  '/:id',
  authenticate,
  validateRequest({ params: courseIdParamSchema }),
  courseController.getById
);

// 5. Update course (Admin only)
router.patch(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  validateRequest({ params: courseIdParamSchema, body: updateCourseSchema }),
  courseController.update
);

// 6. Update course status (Admin only)
router.patch(
  '/:id/status',
  authenticate,
  authorize('ADMIN'),
  validateRequest({ params: courseIdParamSchema, body: updateCourseStatusSchema }),
  courseController.updateStatus
);

// 7. Delete course (Admin only)
router.delete(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  validateRequest({ params: courseIdParamSchema }),
  courseController.delete
);

// 8. Teacher assignment endpoints
router.get(
  '/:id/teachers',
  authenticate,
  validateRequest({ params: courseIdParamSchema }),
  courseController.getCourseTeachers
);

router.post(
  '/:id/teachers',
  authenticate,
  authorize('ADMIN'),
  validateRequest({ params: courseIdParamSchema, body: assignTeacherSchema }),
  courseController.assignTeacher
);

router.delete(
  '/:id/teachers/:teacherId',
  authenticate,
  authorize('ADMIN'),
  validateRequest({ params: courseTeacherParamSchema }),
  courseController.removeTeacher
);

// 9. Course modules endpoints
router.get('/:courseId/modules', authenticate, contentController.getModulesByCourse);
router.post(
  '/:courseId/modules',
  authenticate,
  authorize('ADMIN', 'CENTER_MANAGER', 'TEACHER'),
  validateRequest({ body: createModuleSchema }),
  contentController.createModule
);

// 10. Course online classes (Zoom meetings)
router.get('/:courseId/meetings', authenticate, zoomController.getByCourse);

export default router;
