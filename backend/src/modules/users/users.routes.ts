import { Router } from 'express';
import { userController } from './users.controller';
import { validateRequest } from '../../middleware/validate';
import {
  createUserSchema,
  updateUserSchema,
  updateStatusSchema,
  userIdParamSchema,
} from './users.validation';
import { authenticate, authorize, checkResourceOwnership } from '../../middleware/auth';
import { uploadPng } from '../../middleware/upload';

const router = Router();

// Apply authentication to all user management routes
router.use(authenticate);

// Upload profile image PNG (Admin or authenticated user)
router.post(
  '/upload-profile-image',
  uploadPng.single('profileImage'),
  userController.uploadProfileImage
);

// View all users (Admin & Center Manager)
router.get('/', authorize('ADMIN', 'CENTER_MANAGER'), userController.getAll);

// Create user (Only Admin can create Teachers, Center Managers, Admins, or Students)
router.post(
  '/',
  authorize('ADMIN'),
  validateRequest({ body: createUserSchema }),
  userController.create
);

// Get specific user (Admin, or user viewing their own profile)
router.get(
  '/:id',
  validateRequest({ params: userIdParamSchema }),
  checkResourceOwnership(),
  userController.getById
);

// Update user profile (Only Admin can update user profile attributes; users cannot change their own profile data)
router.patch(
  '/:id',
  authorize('ADMIN'),
  validateRequest({ params: userIdParamSchema, body: updateUserSchema }),
  userController.update
);

// Change user status (Admin only)
router.patch(
  '/:id/status',
  authorize('ADMIN'),
  validateRequest({ params: userIdParamSchema, body: updateStatusSchema }),
  userController.updateStatus
);

export default router;
