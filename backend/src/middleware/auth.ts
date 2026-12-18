import { Response, NextFunction } from 'express';
import { AuthenticatedRequest, UserRole } from '../types';
import { verifyAccessToken } from '../utils/token';
import { ACCESS_TOKEN_COOKIE } from '../utils/cookie';
import { ApiError } from '../utils/apiError';
import { UserModel } from '../modules/users/users.model';
import { config } from '../config/env';

export const authenticate = async (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    let token: string | undefined;

    // 1. Try reading token from HTTP-only cookie first
    if (req.cookies && req.cookies[ACCESS_TOKEN_COOKIE]) {
      token = req.cookies[ACCESS_TOKEN_COOKIE];
    }

    // 2. Fall back to Authorization header (Bearer token)
    if (!token && req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      throw ApiError.unauthorized('Authentication token missing. Please sign in.');
    }

    // Verify token signature and expiration
    const decoded = verifyAccessToken(token);

    let userRole = decoded.role;
    let userStatus = decoded.status;
    let userFirstName = 'User';
    let userLastName = 'Account';
    let userPhoneNumber = '+94770000000';

    // When MongoDB is connected, verify user against live database
    if (UserModel.db.readyState === 1) {
      const user = await UserModel.findById(decoded.userId).exec();
      if (!user) {
        throw ApiError.unauthorized('User associated with this token no longer exists.');
      }

      if (user.status === 'SUSPENDED') {
        throw ApiError.forbidden('Your account has been suspended. Please contact EnglishGate administration.');
      }

      if (user.status === 'INACTIVE') {
        throw ApiError.forbidden('Your account is currently inactive.');
      }

      if (user.status === 'PENDING_VERIFICATION') {
        throw ApiError.forbidden('Your account is pending verification.');
      }

      // Invalidate session if password was changed after token issuance
      if (user.passwordChangedAt && decoded.iat) {
        const tokenIssuedMs = decoded.iat * 1000;
        if (tokenIssuedMs < user.passwordChangedAt.getTime() - 1000) {
          throw ApiError.unauthorized('Session has expired due to a recent password change. Please sign in again.');
        }
      }

      userRole = user.role;
      userStatus = user.status;
      userFirstName = user.firstName;
      userLastName = user.lastName;
      userPhoneNumber = user.phoneNumber;
    } else if (config.NODE_ENV === 'production') {
      // Fail closed in production when the database is unavailable
      throw new ApiError(503, 'Authentication service temporarily unavailable. Please try again shortly.');
    } else {
      // In offline / test environments, enforce claims from verified cryptographic token
      if (decoded.status === 'SUSPENDED') {
        throw ApiError.forbidden('Your account has been suspended. Please contact EnglishGate administration.');
      }
      if (decoded.status === 'INACTIVE') {
        throw ApiError.forbidden('Your account is currently inactive.');
      }
      if (decoded.status === 'PENDING_VERIFICATION') {
        throw ApiError.forbidden('Your account is pending verification.');
      }
    }

    // Attach verified user to request
    req.user = {
      id: decoded.userId,
      email: decoded.email,
      role: userRole,
      status: userStatus,
      firstName: userFirstName,
      lastName: userLastName,
      phoneNumber: userPhoneNumber,
    };

    next();
  } catch (error) {
    if (error instanceof ApiError) {
      next(error);
    } else {
      next(ApiError.unauthorized('Invalid or expired authentication session. Please sign in again.'));
    }
  }
};

/**
 * Role-Based Access Control middleware.
 * Verifies that the authenticated user possesses one of the allowed roles.
 */
export const authorize = (...allowedRoles: UserRole[]) => {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(ApiError.unauthorized('Authentication required'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        ApiError.forbidden(
          `Access forbidden: Role '${req.user.role}' is not authorized to access this resource`
        )
      );
    }

    next();
  };
};

/**
 * Checks if the authenticated user owns the resource or has ADMIN privileges.
 */
export const checkResourceOwnership = (
  getTargetUserId?: (req: AuthenticatedRequest) => string
) => {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(ApiError.unauthorized('Authentication required'));
    }

    // Administrators and Center Managers have management access for their operations
    if (req.user.role === 'ADMIN' || req.user.role === 'CENTER_MANAGER') {
      return next();
    }

    const targetUserId = getTargetUserId
      ? getTargetUserId(req)
      : (req.params.id as string) || (req.params.userId as string);

    if (req.user.id !== targetUserId) {
      return next(
        ApiError.forbidden('Forbidden: You can only view or manage your own resources')
      );
    }

    next();
  };
};
