import { authRepository } from './auth.repository';
import { userRepository } from '../users/users.repository';
import { StudentModel } from '../students/students.model';
import { TeacherModel } from '../teachers/teachers.model';
import { CenterManagerModel } from '../center-managers/center-managers.model';
import {
  StudentRegisterPayload,
  LoginPayload,
  ResetPasswordPayload,
  ChangePasswordPayload,
  AuthResult,
  UserAuthProfile,
} from './auth.types';
import { ApiError } from '../../utils/apiError';
import { hashPassword, comparePassword } from '../../utils/password';
import { normalizeSriLankanPhone } from '../../utils/phone';
import { generateUniqueUserCode } from '../../utils/userCode';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from '../../utils/token';
import { generatePasswordResetToken, hashToken } from '../../utils/crypto';
import { emailService } from '../../services/email.service';
import { smsService } from '../../services/sms.service';
import { auditLogService } from '../audit-logs/audit-logs.service';

export class AuthService {
  private authRepo = authRepository;
  private userRepo = userRepository;

  public async registerStudent(
    payload: StudentRegisterPayload,
    meta?: { ip?: string; userAgent?: string }
  ): Promise<AuthResult> {
    const email = payload.email.toLowerCase().trim();
    const normalizedPhone = normalizeSriLankanPhone(payload.phoneNumber);

    // 1. Check duplicate email
    const existingEmail = await this.userRepo.findByEmail(email);
    if (existingEmail) {
      throw ApiError.conflict('This email address is already registered. Please sign in or use another email.');
    }

    // 2. Check duplicate phone
    const existingPhone = await this.userRepo.findByPhone(normalizedPhone);
    if (existingPhone) {
      throw ApiError.conflict('This mobile number is already registered with an EnglishGate account. Please sign in or use another number.');
    }

    // 3. Hash password
    const passwordHash = await hashPassword(payload.password);

    // 4. Generate unique Student ID code with registration year (e.g. STU-260001)
    const userCode = await generateUniqueUserCode('STUDENT');

    // 5. Create User (Role strictly forced to STUDENT)
    const birthdayDate = payload.birthday ? new Date(payload.birthday) : undefined;
    const parentPhoneNormalized = payload.parentPhone ? normalizeSriLankanPhone(payload.parentPhone) : undefined;

    const user = await this.userRepo.create({
      userCode,
      firstName: payload.firstName.trim(),
      lastName: payload.lastName.trim(),
      email,
      phoneNumber: normalizedPhone,
      passwordHash,
      role: 'STUDENT',
      gender: payload.gender,
      birthday: birthdayDate,
      status: 'ACTIVE',
    });

    // 6. Create Student Profile with aligned Student ID Number
    const studentIdNumber = user.userCode;

    const studentProfile = await StudentModel.create({
      userId: user._id,
      studentIdNumber,
      isidNumber: payload.isidNumber.trim(),
      parentName: payload.parentName?.trim() || undefined,
      parentPhone: parentPhoneNormalized,
      guardianName: payload.parentName?.trim() || undefined,
      guardianPhone: parentPhoneNormalized,
    });

    // 6. Generate Tokens
    const tokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
    };

    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    // Save refresh token record
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await this.authRepo.create({
      userId: user._id,
      token: refreshToken,
      expiresAt,
      ipAddress: meta?.ip,
      userAgent: meta?.userAgent,
    });

    // Record audit event
    await auditLogService.log({
      actorId: user.id,
      action: 'USER_REGISTERED',
      targetUserId: user.id,
      metadata: { role: 'STUDENT', studentIdNumber },
      ipAddress: meta?.ip,
      userAgent: meta?.userAgent,
    });

    // Dispatch Registration Confirmation SMS via oZoneSender (Non-blocking)
    smsService
      .sendRegistrationSuccessSms({
        recipientPhone: user.phoneNumber,
        recipientName: user.firstName,
        userCode: user.userCode,
        role: 'STUDENT',
      })
      .catch((err) => {
        console.error('❌ Failed to dispatch student registration SMS:', err);
      });

    // If student has parent phone registered, dispatch confirmation SMS to parent as well
    if (parentPhoneNormalized) {
      smsService
        .sendParentRegistrationSms({
          parentPhone: parentPhoneNormalized,
          parentName: payload.parentName?.trim() || 'Parent / Guardian',
          studentName: `${user.firstName} ${user.lastName}`,
          studentCode: user.userCode,
        })
        .catch((err) => {
          console.error('❌ Failed to dispatch parent registration SMS:', err);
        });
    }

    return {
      user: {
        id: user.id,
        userCode: user.userCode,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phoneNumber: user.phoneNumber,
        role: user.role,
        status: user.status,
        profile: studentProfile.toJSON(),
      },
      tokens: {
        accessToken,
        refreshToken,
      },
    };
  }

  public async login(
    payload: LoginPayload,
    meta?: { ip?: string; userAgent?: string }
  ): Promise<AuthResult> {
    const rawId = payload.identifier.trim();
    // Allow login by unique User ID (e.g. ADM-0001, STU-260001) or Sri Lankan phone number (Email login removed)
    const user = await this.userRepo.findByIdentifier(rawId, true);

    if (!user) {
      await auditLogService.log({
        action: 'LOGIN_FAILED',
        metadata: { identifier: rawId, reason: 'User not found' },
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });
      throw ApiError.unauthorized('Invalid login credentials');
    }

    // Verify password
    const isPasswordValid = await comparePassword(payload.password, user.passwordHash);
    if (!isPasswordValid) {
      await auditLogService.log({
        actorId: user.id,
        action: 'LOGIN_FAILED',
        targetUserId: user.id,
        metadata: { reason: 'Incorrect password' },
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });
      throw ApiError.unauthorized('Invalid login credentials');
    }

    // Check account status
    if (user.status === 'SUSPENDED') {
      throw ApiError.forbidden('Your account has been suspended. Please contact EnglishGate administration.');
    }
    if (user.status === 'INACTIVE') {
      throw ApiError.forbidden('Your account is currently inactive. Please contact your center manager.');
    }
    if (user.status === 'PENDING_VERIFICATION') {
      throw ApiError.forbidden('Your account is pending verification.');
    }

    // Update last login timestamp
    await this.userRepo.updateLastLogin(user.id);

    // Generate tokens
    const tokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
    };

    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    // Save refresh token record
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await this.authRepo.create({
      userId: user._id,
      token: refreshToken,
      expiresAt,
      ipAddress: meta?.ip,
      userAgent: meta?.userAgent,
    });

    // Populate role profile
    let profile: unknown = null;
    if (user.role === 'STUDENT') {
      profile = await StudentModel.findOne({ userId: user._id }).exec();
    } else if (user.role === 'TEACHER') {
      profile = await TeacherModel.findOne({ userId: user._id }).exec();
    } else if (user.role === 'CENTER_MANAGER') {
      profile = await CenterManagerModel.findOne({ userId: user._id }).exec();
    }

    // Record successful login audit log
    await auditLogService.log({
      actorId: user.id,
      action: 'LOGIN_SUCCESS',
      targetUserId: user.id,
      metadata: { role: user.role },
      ipAddress: meta?.ip,
      userAgent: meta?.userAgent,
    });

    return {
      user: {
        id: user.id,
        userCode: user.userCode,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phoneNumber: user.phoneNumber,
        role: user.role,
        status: user.status,
        profileImage: user.profileImage,
        gender: user.gender,
        address: user.address,
        birthday: user.birthday,
        lastLoginAt: new Date(),
        profile,
      },
      tokens: {
        accessToken,
        refreshToken,
      },
    };
  }

  public async logout(refreshToken?: string, userId?: string): Promise<void> {
    if (refreshToken) {
      await this.authRepo.revokeToken(refreshToken);
    }
    if (userId) {
      await auditLogService.log({
        actorId: userId,
        action: 'LOGOUT',
        targetUserId: userId,
      });
    }
  }

  public async getCurrentUser(userId: string): Promise<UserAuthProfile> {
    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw ApiError.notFound('User not found');
    }

    let profile: unknown = null;
    if (user.role === 'STUDENT') {
      profile = await StudentModel.findOne({ userId: user._id }).exec();
    } else if (user.role === 'TEACHER') {
      profile = await TeacherModel.findOne({ userId: user._id }).exec();
    } else if (user.role === 'CENTER_MANAGER') {
      profile = await CenterManagerModel.findOne({ userId: user._id }).exec();
    }

    return {
      id: user.id,
      userCode: user.userCode,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phoneNumber: user.phoneNumber,
      role: user.role,
      status: user.status,
      profileImage: user.profileImage,
      gender: user.gender,
      address: user.address,
      birthday: user.birthday,
      lastLoginAt: user.lastLoginAt,
      profile,
    };
  }

  public async forgotPassword(
    email: string,
    meta?: { ip?: string; userAgent?: string }
  ): Promise<void> {
    const cleanEmail = email.toLowerCase().trim();
    const user = await this.userRepo.findByEmail(cleanEmail);

    // Security best practice: Do not reveal whether an email exists
    if (!user) {
      return;
    }

    const { plainToken, hashedToken, expiresAt } = generatePasswordResetToken(60);

    // Store hashed token and expiration in user record
    await this.userRepo.update(user.id, {
      passwordResetToken: hashedToken,
      passwordResetExpires: expiresAt,
    });

    // Dispatch email
    await emailService.sendPasswordResetEmail({
      toEmail: user.email,
      recipientName: `${user.firstName} ${user.lastName}`,
      resetToken: plainToken,
    });

    // Record audit event
    await auditLogService.log({
      actorId: user.id,
      action: 'PASSWORD_RESET_REQUESTED',
      targetUserId: user.id,
      ipAddress: meta?.ip,
      userAgent: meta?.userAgent,
    });
  }

  public async resetPassword(
    payload: ResetPasswordPayload,
    meta?: { ip?: string; userAgent?: string }
  ): Promise<void> {
    const hashedToken = hashToken(payload.token);
    const user = await this.userRepo.findByResetToken(hashedToken);

    if (!user) {
      throw ApiError.badRequest('Password reset token is invalid or has expired');
    }

    const newPasswordHash = await hashPassword(payload.password);

    // Update password, clear reset fields
    await this.userRepo.update(user.id, {
      passwordHash: newPasswordHash,
      passwordResetToken: undefined,
      passwordResetExpires: undefined,
    });

    // Revoke all existing sessions for security
    await this.authRepo.revokeAllUserTokens(user.id);

    // Record audit event
    await auditLogService.log({
      actorId: user.id,
      action: 'PASSWORD_RESET_COMPLETED',
      targetUserId: user.id,
      ipAddress: meta?.ip,
      userAgent: meta?.userAgent,
    });
  }

  public async changePassword(
    userId: string,
    payload: ChangePasswordPayload,
    meta?: { ip?: string; userAgent?: string }
  ): Promise<void> {
    const user = await this.userRepo.findByIdWithPassword(userId);
    if (!user) {
      throw ApiError.notFound('User account not found');
    }

    const isMatch = await comparePassword(payload.currentPassword, user.passwordHash);
    if (!isMatch) {
      throw ApiError.badRequest('The current password entered is incorrect');
    }

    if (payload.currentPassword === payload.newPassword) {
      throw ApiError.badRequest('New password cannot be the same as your current password');
    }

    const newPasswordHash = await hashPassword(payload.newPassword);

    await this.userRepo.update(user.id, {
      passwordHash: newPasswordHash,
    });

    // Record audit event
    await auditLogService.log({
      actorId: user.id,
      action: 'PASSWORD_RESET_COMPLETED',
      targetUserId: user.id,
      ipAddress: meta?.ip,
      userAgent: meta?.userAgent,
      metadata: { reason: 'User initiated password change in profile' },
    });
  }

  public async refreshTokens(
    oldRefreshToken: string,
    meta?: { ip?: string; userAgent?: string }
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const tokenRecord = await this.authRepo.findValidToken(oldRefreshToken);
    if (!tokenRecord) {
      throw ApiError.unauthorized('Invalid or expired refresh token. Please sign in.');
    }

    const decoded = verifyRefreshToken(oldRefreshToken);
    const user = await this.userRepo.findById(decoded.userId);

    if (!user || user.status !== 'ACTIVE') {
      await this.authRepo.revokeToken(oldRefreshToken);
      throw ApiError.unauthorized('User account is invalid or no longer active');
    }

    // Revoke old refresh token (Token rotation)
    await this.authRepo.revokeToken(oldRefreshToken);

    const tokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
    };

    const newAccessToken = generateAccessToken(tokenPayload);
    const newRefreshToken = generateRefreshToken(tokenPayload);

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await this.authRepo.create({
      userId: user._id,
      token: newRefreshToken,
      expiresAt,
      ipAddress: meta?.ip,
      userAgent: meta?.userAgent,
    });

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    };
  }

  public async updateProfilePicture(
    userId: string,
    profileImage: string,
    meta?: { ip?: string; userAgent?: string }
  ): Promise<UserAuthProfile> {
    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw ApiError.notFound('User not found');
    }

    if (profileImage) {
      // Validate PNG format: if data URI, it must be image/png
      if (profileImage.startsWith('data:image/') && !profileImage.startsWith('data:image/png;base64,')) {
        throw ApiError.badRequest('Only PNG images are supported for profile pictures.');
      }
    }

    await this.userRepo.update(user.id, {
      profileImage: profileImage || '',
    });

    await auditLogService.log({
      actorId: userId,
      action: 'USER_UPDATED',
      targetUserId: userId,
      metadata: { field: 'profileImage' },
      ipAddress: meta?.ip,
      userAgent: meta?.userAgent,
    });

    return this.getCurrentUser(userId);
  }
}

export const authService = new AuthService();
