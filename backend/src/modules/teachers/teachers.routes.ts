import { Router } from 'express';
import { teacherController } from './teachers.controller';
import { authenticate, authorize } from '../../middleware/auth';
import { validateRequest } from '../../middleware/validate';
import {
  createTeacherSchema,
  teacherIdParamSchema,
  updateTeacherProfileSchema,
  toggleTeacherVisibilitySchema,
  toggleTeacherFeaturedSchema,
} from './teachers.validation';

const router = Router();

// ========================================================
// PUBLIC ACCESS ALIASES
// ========================================================
router.get('/public', teacherController.getPublicTeachers);
router.get('/public/featured', teacherController.getFeaturedPublicTeachers);
router.get('/public/:slug', teacherController.getPublicTeacherBySlug);

// ========================================================
// ADMIN PROFILE MANAGEMENT (Must precede /:id)
// ========================================================
router.get('/profiles', authenticate, authorize('ADMIN'), teacherController.getAdminProfiles);

router.get('/:id/profile', authenticate, authorize('ADMIN'), teacherController.getAdminProfileById);

router.post(
  '/:id/profile',
  authenticate,
  authorize('ADMIN'),
  validateRequest({ body: updateTeacherProfileSchema }),
  teacherController.updateProfile
);

router.put(
  '/:id/profile',
  authenticate,
  authorize('ADMIN'),
  validateRequest({ body: updateTeacherProfileSchema }),
  teacherController.updateProfile
);

router.patch(
  '/:id/profile/visibility',
  authenticate,
  authorize('ADMIN'),
  validateRequest({ body: toggleTeacherVisibilitySchema }),
  teacherController.toggleVisibility
);

router.patch(
  '/:id/profile/featured',
  authenticate,
  authorize('ADMIN'),
  validateRequest({ body: toggleTeacherFeaturedSchema }),
  teacherController.toggleFeatured
);

router.delete('/:id/profile/image', authenticate, authorize('ADMIN'), teacherController.removeProfileImage);

// ========================================================
// TEACHER PORTAL & COURSE ASSIGNMENTS
// ========================================================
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

// Get teacher profile by ID (Admin, Center Manager, or Teacher viewing own profile)
router.get(
  '/:id',
  authenticate,
  authorize('ADMIN', 'CENTER_MANAGER', 'TEACHER'),
  validateRequest({ params: teacherIdParamSchema }),
  teacherController.getById
);

export default router;
