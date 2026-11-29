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

// Create user (Admin can create Teachers, Center Managers, Admins, or Students; Center Manager can create physical Students)
router.post(
  '/',
  authorize('ADMIN', 'CENTER_MANAGER'),
  validateRequest({ body: createUserSchema }),
  userController.create
);

// Get specific user (Admin, Center Manager, or user viewing their own profile)
router.get(
  '/:id',
  validateRequest({ params: userIdParamSchema }),
  checkResourceOwnership(),
  userController.getById
);

// Update user profile (Admin can edit any user; Center Manager can edit student data)
router.patch(
  '/:id',
  authorize('ADMIN', 'CENTER_MANAGER'),
  validateRequest({ params: userIdParamSchema, body: updateUserSchema }),
  userController.update
);

// Change user status (Admin can change any status; Center Manager can change student status)
router.patch(
  '/:id/status',
  authorize('ADMIN', 'CENTER_MANAGER'),
  validateRequest({ params: userIdParamSchema, body: updateStatusSchema }),
  userController.updateStatus
);

// Delete user account (Only suspended user accounts can be deleted; Admin can delete any user; Center Manager can delete student accounts)
router.delete(
  '/:id',
  authorize('ADMIN', 'CENTER_MANAGER'),
  validateRequest({ params: userIdParamSchema }),
  userController.delete
);

export default router;
