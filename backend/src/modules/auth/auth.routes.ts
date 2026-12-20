import { Router } from 'express';
import { authController } from './auth.controller';
import { validateRequest } from '../../middleware/validate';
import {
  studentRegisterSchema,
  sendRegistrationOtpSchema,
  verifyRegistrationOtpSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  updateProfilePictureSchema,
  mfaVerifySchema,
  mfaResendSchema,
} from './auth.validation';
import { authenticate } from '../../middleware/auth';
import {
  loginRateLimiter,
  passwordResetRateLimiter,
  otpRateLimiter,
  registerRateLimiter,
  refreshRateLimiter,
} from '../../middleware/rateLimiter';

const router = Router();

// Send registration OTP for public student registration
router.post(
  '/register/send-otp',
  otpRateLimiter,
  validateRequest({ body: sendRegistrationOtpSchema }),
  authController.sendRegistrationOtp
);

// Verify registration OTP code
router.post(
  '/register/verify-otp',
  otpRateLimiter,
  validateRequest({ body: verifyRegistrationOtpSchema }),
  authController.verifyRegistrationOtp
);

// Public student registration (requires verified OTP)
router.post(
  '/register',
  registerRateLimiter,
  validateRequest({ body: studentRegisterSchema }),
  authController.register
);

// Login with rate limiting
router.post(
  '/login',
  loginRateLimiter,
  validateRequest({ body: loginSchema }),
  authController.login
);

// Verify MFA code (for Admin 2FA challenge)
router.post(
  '/mfa/verify',
  loginRateLimiter,
  validateRequest({ body: mfaVerifySchema }),
  authController.verifyMfa
);

// Resend MFA verification code
router.post(
  '/mfa/resend',
  loginRateLimiter,
  validateRequest({ body: mfaResendSchema }),
  authController.resendMfa
);

// Logout
router.post('/logout', authController.logout);

// Get current user profile (requires valid session)
router.get('/me', authenticate, authController.getMe);

// Update own profile picture (PNG image)
router.patch(
  '/profile-picture',
  authenticate,
  validateRequest({ body: updateProfilePictureSchema }),
  authController.updateProfilePicture
);

// Change password (authenticated users)
router.post(
  '/change-password',
  authenticate,
  validateRequest({ body: changePasswordSchema }),
  authController.changePassword
);

// Forgot password request with rate limiting
router.post(
  '/forgot-password',
  passwordResetRateLimiter,
  validateRequest({ body: forgotPasswordSchema }),
  authController.forgotPassword
);

// Reset password with token
router.post(
  '/reset-password',
  passwordResetRateLimiter,
  validateRequest({ body: resetPasswordSchema }),
  authController.resetPassword
);

// Refresh access token
router.post('/refresh', refreshRateLimiter, authController.refresh);

export default router;
