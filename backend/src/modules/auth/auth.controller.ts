import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/apiResponse';
import { authService } from './auth.service';
import { setAuthCookies, clearAuthCookies, REFRESH_TOKEN_COOKIE } from '../../utils/cookie';
import { AuthenticatedRequest } from '../../types';

export class AuthController {
  public sendRegistrationOtp = asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.sendRegistrationOtp(req.body);
    ApiResponse.success(res, result.message, result);
  });

  public verifyRegistrationOtp = asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.verifyRegistrationOtp(req.body);
    ApiResponse.success(res, result.message, result);
  });

  public register = asyncHandler(async (req: Request, res: Response) => {
    const meta = {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    };

    const result = await authService.registerStudent(req.body, meta);

    // Set secure HTTP-only cookies
    setAuthCookies(res, result.tokens.accessToken, result.tokens.refreshToken);

    ApiResponse.created(res, 'Student registration completed successfully', {
      user: result.user,
      accessToken: result.tokens.accessToken,
    });
  });

  public login = asyncHandler(async (req: Request, res: Response) => {
    const meta = {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    };

    const result = await authService.login(req.body, meta);

    // Check if MFA challenge is required for Admin account
    if ('mfaRequired' in result) {
      ApiResponse.success(res, result.message, result);
      return;
    }

    // Set secure HTTP-only cookies
    setAuthCookies(res, result.tokens.accessToken, result.tokens.refreshToken);

    ApiResponse.success(res, 'Authentication successful', {
      user: result.user,
      accessToken: result.tokens.accessToken,
    });
  });

  public verifyMfa = asyncHandler(async (req: Request, res: Response) => {
    const meta = {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    };

    const result = await authService.verifyMfa(req.body, meta);

    setAuthCookies(res, result.tokens.accessToken, result.tokens.refreshToken);

    ApiResponse.success(res, 'Two-factor authentication verified successfully', {
      user: result.user,
      accessToken: result.tokens.accessToken,
    });
  });

  public resendMfa = asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.resendMfa(req.body.mfaToken);
    ApiResponse.success(res, result.message, result);
  });

  public logout = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const refreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE] || req.body?.refreshToken;
    const userId = req.user?.id;

    await authService.logout(refreshToken, userId);

    // Clear authentication cookies
    clearAuthCookies(res);

    ApiResponse.success(res, 'Logged out successfully', null);
  });

  public getMe = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const user = await authService.getCurrentUser(req.user!.id);
    ApiResponse.success(res, 'Current user profile retrieved successfully', user);
  });

  public forgotPassword = asyncHandler(async (req: Request, res: Response) => {
    const meta = {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    };

    const phoneOrIdentifier = req.body.phoneNumber || req.body.identifier || req.body.email;
    const result = await authService.forgotPassword(phoneOrIdentifier, meta);

    ApiResponse.success(
      res,
      result.message || 'If an account exists, password reset OTP has been sent via SMS.',
      result
    );
  });

  public resetPassword = asyncHandler(async (req: Request, res: Response) => {
    const meta = {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    };

    await authService.resetPassword(req.body, meta);

    // Ensure stale cookies are removed
    clearAuthCookies(res);

    ApiResponse.success(
      res,
      'Password has been reset successfully. Please log in with your new password.',
      null
    );
  });

  public changePassword = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const meta = {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    };

    await authService.changePassword(req.user!.id, req.body, meta);

    // Clear existing cookies since all refresh sessions were revoked
    clearAuthCookies(res);

    ApiResponse.success(res, 'Password changed successfully. Please sign in again.', null);
  });

  public refresh = asyncHandler(async (req: Request, res: Response) => {
    const refreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE] || req.body?.refreshToken;

    if (!refreshToken) {
      return ApiResponse.error(res, 'Refresh token missing', 401);
    }

    const meta = {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    };

    const tokens = await authService.refreshTokens(refreshToken, meta);

    // Rotate HTTP-only cookies
    setAuthCookies(res, tokens.accessToken, tokens.refreshToken);

    return ApiResponse.success(res, 'Tokens refreshed successfully', {
      accessToken: tokens.accessToken,
    });
  });

  public updateProfilePicture = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const meta = {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    };

    const updatedUser = await authService.updateProfilePicture(
      req.user!.id,
      req.body.profileImage,
      meta
    );

    ApiResponse.success(res, 'Profile picture updated successfully', updatedUser);
  });
}

export const authController = new AuthController();
