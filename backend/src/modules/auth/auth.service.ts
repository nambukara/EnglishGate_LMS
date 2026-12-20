import crypto from 'crypto';
import { config } from '../../config/env';
import { authRepository } from './auth.repository';
import { userRepository } from '../users/users.repository';
import { StudentModel } from '../students/students.model';
import { TeacherModel } from '../teachers/teachers.model';
import { CenterManagerModel } from '../center-managers/center-managers.model';
import { OtpVerificationModel } from './otp.model';
import {
  StudentRegisterPayload,
  SendRegistrationOtpPayload,
  VerifyRegistrationOtpPayload,
  LoginPayload,
  ResetPasswordPayload,
  ChangePasswordPayload,
  AuthResult,
  UserAuthProfile,
  LoginResult,
  MfaVerifyPayload,
} from './auth.types';
import { ApiError } from '../../utils/apiError';
import { hashPassword, comparePassword } from '../../utils/password';
import { normalizeSriLankanPhone, isValidSriLankanPhone } from '../../utils/phone';
import { generateUniqueUserCode } from '../../utils/userCode';
import {
  generateAccessToken,
  generateRefreshToken,
  generateMfaToken,
  verifyRefreshToken,
  verifyMfaToken,
} from '../../utils/token';
import { hashToken } from '../../utils/crypto';
import { isValidPngDataUrl } from '../../utils/regex';
import { UserModel } from '../users/users.model';
import { emailService } from '../../services/email.service';
import { smsService } from '../../services/sms.service';
import { auditLogService } from '../audit-logs/audit-logs.service';

function generateSecureOtp(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

function hashOtp(otp: string): string {
  return crypto.createHmac('sha256', config.JWT_SECRET).update(otp).digest('hex');
}

function verifyOtpHash(inputOtp: string, storedHash: string): boolean {
  const computed = hashOtp(inputOtp);
  if (computed.length !== storedHash.length) {
    return false;
  }
  return crypto.timingSafeEqual(Buffer.from(computed, 'utf-8'), Buffer.from(storedHash, 'utf-8'));
}

export class AuthService {
  private authRepo = authRepository;
  private userRepo = userRepository;

  /**
   * Generates and dispatches a 6-digit OTP to the student's email and Sri Lankan mobile number.
   */
  public async sendRegistrationOtp(payload: SendRegistrationOtpPayload) {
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

    // 3. Generate cryptographically secure 6-digit OTP
    const otp = generateSecureOtp();
    const otpHash = hashOtp(otp);

    // 4. Save/upsert OTP record with 10-minute validity
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await OtpVerificationModel.findOneAndUpdate(
      { email, phoneNumber: normalizedPhone, purpose: 'STUDENT_REGISTRATION' },
      {
        email,
        phoneNumber: normalizedPhone,
        otpHash,
        purpose: 'STUDENT_REGISTRATION',
        attempts: 0,
        verified: false,
        expiresAt,
      },
      { upsert: true, new: true }
    );

    const recipientName = payload.firstName?.trim() || 'Student';

    // 5. Dispatch via Email (non-blocking)
    emailService
      .sendRegistrationOtpEmail({
        toEmail: email,
        recipientName,
        otp,
      })
      .catch((err) => {
        console.error('❌ Failed to dispatch registration OTP email:', err);
      });

    // 6. Dispatch via SMS (non-blocking)
    smsService
      .sendRegistrationOtpSms({
        recipientPhone: normalizedPhone,
        recipientName,
        otp,
      })
      .catch((err) => {
        console.error('❌ Failed to dispatch registration OTP SMS:', err);
      });

    return {
      success: true,
      message: 'Verification code sent successfully to your email and phone number.',
      expiresInSeconds: 600,
      ...(config.NODE_ENV !== 'production' ? { devOtp: otp } : {}),
    };
  }

  /**
   * Verifies the 6-digit OTP code against the pending registration request.
   */
  public async verifyRegistrationOtp(payload: VerifyRegistrationOtpPayload) {
    const email = payload.email.toLowerCase().trim();
    const normalizedPhone = normalizeSriLankanPhone(payload.phoneNumber);
    const code = payload.otp.trim();

    const record = await OtpVerificationModel.findOne({
      email,
      phoneNumber: normalizedPhone,
      purpose: 'STUDENT_REGISTRATION',
    });

    if (!record) {
      throw ApiError.badRequest('No active verification request found. Please request a new OTP code.');
    }

    if (record.expiresAt < new Date()) {
      await OtpVerificationModel.deleteOne({ _id: record._id });
      throw ApiError.badRequest('The verification code has expired. Please request a new one.');
    }

    if (record.attempts >= 5) {
      await OtpVerificationModel.deleteOne({ _id: record._id });
      throw ApiError.badRequest('Too many failed attempts. Please request a new verification code.');
    }

    if (!verifyOtpHash(code, record.otpHash)) {
      record.attempts += 1;
      await record.save();
      const remaining = 5 - record.attempts;
      throw ApiError.badRequest(
        `Incorrect verification code. ${remaining > 0 ? `${remaining} attempts remaining.` : 'Please request a new code.'}`
      );
    }

    record.verified = true;
    await record.save();

    return {
      success: true,
      verified: true,
      message: 'Verification code verified successfully.',
    };
  }

  public async registerStudent(
    payload: StudentRegisterPayload,
    meta?: { ip?: string; userAgent?: string }
  ): Promise<AuthResult> {
    const email = payload.email.toLowerCase().trim();
    const normalizedPhone = normalizeSriLankanPhone(payload.phoneNumber);

    // Unconditionally require OTP verification before student registration
    if (payload.otp) {
      await this.verifyRegistrationOtp({
        email,
        phoneNumber: normalizedPhone,
        otp: payload.otp,
      });
      // Atomically consume used OTP so it cannot be reused
      await OtpVerificationModel.deleteOne({
        email,
        phoneNumber: normalizedPhone,
        purpose: 'STUDENT_REGISTRATION',
      });
    } else {
      // Check for a previously verified, non-expired OTP record and atomically consume it
      const verifiedRecord = await OtpVerificationModel.findOneAndDelete({
        email,
        phoneNumber: normalizedPhone,
        purpose: 'STUDENT_REGISTRATION',
        verified: true,
        expiresAt: { $gt: new Date() },
      });

      if (!verifiedRecord) {
        throw ApiError.badRequest(
          'Phone and email OTP verification is required before completing registration.'
        );
      }
    }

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
      address: payload.address?.trim() || undefined,
      birthday: birthdayDate,
      status: 'ACTIVE',
    });

    // 6. Create Student Profile with aligned Student ID Number (compensating rollback on failure)
    const studentIdNumber = user.userCode;

    let studentProfile;
    try {
      studentProfile = await StudentModel.create({
        userId: user._id,
        studentIdNumber,
        isidNumber: payload.isidNumber?.trim() || undefined,
        learningMode: payload.learningMode || 'online',
        registrationType: 'ONLINE',
        parentName: payload.parentName?.trim() || undefined,
        parentPhone: parentPhoneNormalized,
        guardianName: payload.parentName?.trim() || undefined,
        guardianPhone: parentPhoneNormalized,
      });
    } catch (profileErr) {
      await this.userRepo.delete(user.id).catch((cleanupErr) => {
        console.error('⚠️ Failed to rollback orphaned user after student profile creation failure:', cleanupErr);
      });
      throw profileErr;
    }

    // 7. Generate Tokens
    const tokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
    };

    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    // Save hashed refresh token record (never store raw refresh token in DB)
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await this.authRepo.create({
      userId: user._id,
      token: hashToken(refreshToken),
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
        profileImage: user.profileImage,
        gender: user.gender,
        address: user.address,
        birthday: user.birthday,
        lastLoginAt: user.lastLoginAt,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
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
  ): Promise<LoginResult> {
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

    // Check account-level brute-force lockout
    if (user.lockoutUntil && new Date(user.lockoutUntil) > new Date()) {
      const remainingMinutes = Math.max(
        1,
        Math.ceil((new Date(user.lockoutUntil).getTime() - Date.now()) / (60 * 1000))
      );
      await auditLogService.log({
        actorId: user.id,
        action: 'UNAUTHORIZED_ACCESS_BLOCKED',
        targetUserId: user.id,
        metadata: { reason: 'Login attempt on locked account', remainingMinutes },
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });
      throw ApiError.forbidden(
        `Account temporarily locked due to multiple failed login attempts. Please try again in ${remainingMinutes} minute(s).`
      );
    }

    // Verify password
    const isPasswordValid = await comparePassword(payload.password, user.passwordHash);
    if (!isPasswordValid) {
      const attempts = (user.failedLoginAttempts || 0) + 1;
      const updateData: Record<string, any> = { failedLoginAttempts: attempts };

      if (attempts >= 5) {
        updateData.lockoutUntil = new Date(Date.now() + 15 * 60 * 1000); // 15 min lockout
        updateData.failedLoginAttempts = 0;
        await auditLogService.log({
          actorId: user.id,
          action: 'UNAUTHORIZED_ACCESS_BLOCKED',
          targetUserId: user.id,
          metadata: { reason: 'Account locked due to 5 consecutive failed login attempts' },
          ipAddress: meta?.ip,
          userAgent: meta?.userAgent,
        });
      }

      await this.userRepo.update(user.id, updateData);

      await auditLogService.log({
        actorId: user.id,
        action: 'LOGIN_FAILED',
        targetUserId: user.id,
        metadata: { reason: 'Incorrect password', failedAttempts: attempts },
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });
      throw ApiError.unauthorized('Invalid login credentials');
    }

    // Password is valid -> reset failed attempts and lockout
    if (user.failedLoginAttempts || user.lockoutUntil) {
      await this.userRepo.update(user.id, { failedLoginAttempts: 0, lockoutUntil: null });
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

    // MFA Challenge for ADMIN accounts
    const isMfaEnforcedForAdmin =
      user.role === 'ADMIN' && (user.mfaEnabled || config.ADMIN_MFA_ENFORCED);

    if (isMfaEnforcedForAdmin) {
      const mfaOtp = generateSecureOtp();
      const otpHash = hashOtp(mfaOtp);
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

      await OtpVerificationModel.findOneAndUpdate(
        { email: user.email, purpose: 'ADMIN_MFA' },
        {
          email: user.email,
          phoneNumber: user.phoneNumber,
          otpHash,
          purpose: 'ADMIN_MFA',
          attempts: 0,
          verified: false,
          expiresAt,
        },
        { upsert: true, new: true }
      );

      const mfaToken = generateMfaToken(user.id);

      // Dispatch via dedicated Admin MFA email and SMS templates
      emailService
        .sendAdminMfaOtpEmail({
          toEmail: user.email,
          recipientName: user.firstName,
          otp: mfaOtp,
        })
        .catch((err) => console.error('Failed to dispatch Admin MFA email:', err));

      if (user.phoneNumber) {
        smsService
          .sendAdminMfaOtpSms({
            recipientPhone: user.phoneNumber,
            recipientName: user.firstName,
            otp: mfaOtp,
          })
          .catch((err) => console.error('Failed to dispatch Admin MFA SMS:', err));
      }

      const maskedPhone =
        user.phoneNumber && user.phoneNumber.length >= 7
          ? `${user.phoneNumber.slice(0, 3)}••••${user.phoneNumber.slice(-3)}`
          : user.email;

      return {
        mfaRequired: true,
        mfaToken,
        message: `Two-factor authentication required. A 6-digit verification code has been dispatched to ${maskedPhone}.`,
        maskedDestination: maskedPhone,
        ...(config.NODE_ENV !== 'production' ? { devOtp: mfaOtp } : {}),
      };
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

    // Save hashed refresh token record
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await this.authRepo.create({
      userId: user._id,
      token: hashToken(refreshToken),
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
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        profile,
      },
      tokens: {
        accessToken,
        refreshToken,
      },
    };
  }

  public async verifyMfa(
    payload: MfaVerifyPayload,
    meta?: { ip?: string; userAgent?: string }
  ): Promise<AuthResult> {
    let decoded;
    try {
      decoded = verifyMfaToken(payload.mfaToken);
    } catch {
      throw ApiError.unauthorized('MFA session token is invalid or has expired. Please sign in again.');
    }

    const user = await this.userRepo.findById(decoded.userId);
    if (!user) {
      throw ApiError.unauthorized('User associated with this MFA session was not found');
    }

    if (user.status !== 'ACTIVE') {
      throw ApiError.forbidden('Your account is not active. Please contact EnglishGate administration.');
    }

    const otpRecord = await OtpVerificationModel.findOne({
      email: user.email,
      purpose: 'ADMIN_MFA',
    });

    if (!otpRecord) {
      throw ApiError.badRequest('No active MFA verification request found. Please sign in again.');
    }

    if (new Date() > otpRecord.expiresAt) {
      await OtpVerificationModel.deleteOne({ _id: otpRecord._id });
      throw ApiError.badRequest('MFA verification code has expired. Please sign in again.');
    }

    if (otpRecord.attempts >= 5) {
      await OtpVerificationModel.deleteOne({ _id: otpRecord._id });
      throw ApiError.badRequest('Maximum MFA verification attempts exceeded. Please sign in again.');
    }

    if (!verifyOtpHash(payload.otp.trim(), otpRecord.otpHash)) {
      otpRecord.attempts += 1;
      await otpRecord.save();
      const remaining = 5 - otpRecord.attempts;
      throw ApiError.badRequest(
        `Invalid MFA verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`
      );
    }

    // Clean up verified OTP record
    await OtpVerificationModel.deleteOne({ _id: otpRecord._id });

    // Update last login
    await this.userRepo.updateLastLogin(user.id);

    const tokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
    };

    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await this.authRepo.create({
      userId: user._id,
      token: hashToken(refreshToken),
      expiresAt,
      ipAddress: meta?.ip,
      userAgent: meta?.userAgent,
    });

    await auditLogService.log({
      actorId: user.id,
      action: 'LOGIN_SUCCESS',
      targetUserId: user.id,
      metadata: { role: user.role, mfaVerified: true },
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
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      tokens: {
        accessToken,
        refreshToken,
      },
    };
  }

  public async resendMfa(mfaToken: string): Promise<{ message: string; expiresInSeconds: number; devOtp?: string }> {
    let decoded;
    try {
      decoded = verifyMfaToken(mfaToken);
    } catch {
      throw ApiError.unauthorized('MFA session token is invalid or has expired. Please sign in again.');
    }

    const user = await this.userRepo.findById(decoded.userId);
    if (!user) {
      throw ApiError.unauthorized('User not found');
    }
    if (user.status !== 'ACTIVE') {
      throw ApiError.forbidden('Your account is not active. Please contact EnglishGate administration.');
    }

    const mfaOtp = generateSecureOtp();
    const otpHash = hashOtp(mfaOtp);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await OtpVerificationModel.findOneAndUpdate(
      { email: user.email, purpose: 'ADMIN_MFA' },
      {
        email: user.email,
        phoneNumber: user.phoneNumber,
        otpHash,
        purpose: 'ADMIN_MFA',
        attempts: 0,
        verified: false,
        expiresAt,
      },
      { upsert: true, new: true }
    );

    emailService
      .sendAdminMfaOtpEmail({
        toEmail: user.email,
        recipientName: user.firstName,
        otp: mfaOtp,
      })
      .catch((err) => console.error('Failed to resend Admin MFA email:', err));

    if (user.phoneNumber) {
      smsService
        .sendAdminMfaOtpSms({
          recipientPhone: user.phoneNumber,
          recipientName: user.firstName,
          otp: mfaOtp,
        })
        .catch((err) => console.error('Failed to resend Admin MFA SMS:', err));
    }

    return {
      message: 'A new 6-digit verification code has been dispatched to your email and phone.',
      expiresInSeconds: 300,
      ...(config.NODE_ENV !== 'production' ? { devOtp: mfaOtp } : {}),
    };
  }

  public async logout(refreshToken?: string, userId?: string): Promise<void> {
    let resolvedUserId = userId;
    if (refreshToken) {
      const revoked = await this.authRepo.revokeToken(refreshToken);
      if (!resolvedUserId && revoked?.userId) {
        resolvedUserId = revoked.userId.toString();
      }
    }
    if (resolvedUserId) {
      await auditLogService.log({
        actorId: resolvedUserId,
        action: 'LOGOUT',
        targetUserId: resolvedUserId,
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
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      profile,
    };
  }

  public async forgotPassword(
    phoneOrIdentifierInput: string,
    meta?: { ip?: string; userAgent?: string }
  ): Promise<{ message: string; maskedPhone?: string; phoneNumber?: string; identifier?: string; expiresInSeconds: number }> {
    const rawInput = (phoneOrIdentifierInput || '').trim();
    if (!rawInput) {
      throw ApiError.badRequest('Registered mobile number is required');
    }

    let user: any = null;

    // 1. Check if input is a valid Sri Lankan phone number or numeric mobile format
    if (isValidSriLankanPhone(rawInput) || /^(\+94|0)?\d{9,10}$/.test(rawInput)) {
      try {
        const normalized = normalizeSriLankanPhone(rawInput);
        user = await this.userRepo.findByPhone(normalized);
      } catch {
        // ignore
      }
      if (!user) {
        const local = rawInput.startsWith('+94') ? '0' + rawInput.slice(3) : rawInput;
        user = await this.userRepo.findByPhone(local);
      }
    }

    // Fallback for userCode/email in legacy tests
    if (!user) {
      user = await this.userRepo.findByEmailOrPhone(rawInput);
    }

    // Security best practice: Do not reveal whether an account exists
    if (!user || !user.phoneNumber) {
      return {
        message: 'If an account exists with this mobile number, a 6-digit verification code has been dispatched via SMS.',
        expiresInSeconds: 600,
      };
    }

    // 1. Generate cryptographically secure 6-digit numeric OTP for SMS
    const otp = generateSecureOtp();
    const otpHash = hashOtp(otp);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // 2. Upsert OTP verification record for this mobile number
    await OtpVerificationModel.findOneAndUpdate(
      { phoneNumber: user.phoneNumber, purpose: 'PASSWORD_RESET' },
      {
        email: user.email,
        phoneNumber: user.phoneNumber,
        otpHash,
        purpose: 'PASSWORD_RESET',
        attempts: 0,
        verified: false,
        expiresAt,
      },
      { upsert: true, new: true }
    );

    // 3. Dispatch SMS OTP ONLY (Strictly mobile SMS)
    const recipientName = user.firstName || 'Student';
    smsService
      .sendPasswordResetOtpSms({
        recipientPhone: user.phoneNumber,
        recipientName,
        otp,
      })
      .catch((err) => {
        console.error('❌ Failed to dispatch password reset OTP SMS:', err);
      });

    // 4. Record audit event
    await auditLogService.log({
      actorId: user.id,
      action: 'PASSWORD_RESET_REQUESTED',
      targetUserId: user.id,
      metadata: { method: 'SMS_OTP' },
      ipAddress: meta?.ip,
      userAgent: meta?.userAgent,
    });

    // Always return identical generic response to prevent account enumeration & phone PII leakage
    return {
      message: 'If an account exists with this mobile number, a 6-digit verification code has been dispatched via SMS.',
      expiresInSeconds: 600,
    };
  }

  public async resetPassword(
    payload: ResetPasswordPayload,
    meta?: { ip?: string; userAgent?: string }
  ): Promise<void> {
    let user: any = null;

    if (payload.token) {
      // Legacy token-based reset
      const hashedToken = hashToken(payload.token);
      user = await this.userRepo.findByResetToken(hashedToken);
      if (!user) {
        throw ApiError.badRequest('Password reset token is invalid or has expired');
      }
    } else if ((payload.phoneNumber || payload.identifier) && payload.otp) {
      // SMS OTP-based reset using Mobile Number
      const phoneInput = (payload.phoneNumber || payload.identifier || '').trim();
      if (isValidSriLankanPhone(phoneInput) || /^(\+94|0)?\d{9,10}$/.test(phoneInput)) {
        try {
          const normalized = normalizeSriLankanPhone(phoneInput);
          user = await this.userRepo.findByPhone(normalized);
        } catch {
          // ignore
        }
        if (!user) {
          const local = phoneInput.startsWith('+94') ? '0' + phoneInput.slice(3) : phoneInput;
          user = await this.userRepo.findByPhone(local);
        }
      }
      if (!user) {
        user = await this.userRepo.findByEmailOrPhone(phoneInput);
      }

      if (!user) {
        throw ApiError.badRequest('Invalid or expired verification code.');
      }

      const cleanOtp = payload.otp.trim();
      const otpRecord = await OtpVerificationModel.findOne({
        phoneNumber: user.phoneNumber,
        purpose: 'PASSWORD_RESET',
      });

      if (!otpRecord) {
        throw ApiError.badRequest('Invalid or expired verification code.');
      }

      if (new Date() > otpRecord.expiresAt) {
        await OtpVerificationModel.deleteOne({ _id: otpRecord._id });
        throw ApiError.badRequest('The verification code has expired. Please request a new code.');
      }

      if (otpRecord.attempts >= 5) {
        await OtpVerificationModel.deleteOne({ _id: otpRecord._id });
        throw ApiError.badRequest('Maximum verification attempts exceeded. Please request a new code.');
      }

      if (!verifyOtpHash(cleanOtp, otpRecord.otpHash)) {
        otpRecord.attempts += 1;
        await otpRecord.save();
        const remaining = 5 - otpRecord.attempts;
        throw ApiError.badRequest(
          `Invalid verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`
        );
      }

      // Cleanup verified OTP record
      await OtpVerificationModel.deleteOne({ _id: otpRecord._id });
    } else {
      throw ApiError.badRequest('Registered mobile number and 6-digit OTP code must be provided');
    }

    const newPasswordHash = await hashPassword(payload.password);

    // Update password and explicitly $unset reset fields so legacy tokens cannot be replayed
    await UserModel.findByIdAndUpdate(user.id, {
      $set: {
        passwordHash: newPasswordHash,
        passwordChangedAt: new Date(),
        failedLoginAttempts: 0,
        lockoutUntil: null,
      },
      $unset: {
        passwordResetToken: 1,
        passwordResetExpires: 1,
      },
    }).exec();

    // Revoke all existing sessions for security
    await this.authRepo.revokeAllUserTokens(user.id);

    // Record audit event
    await auditLogService.log({
      actorId: user.id,
      action: 'PASSWORD_RESET_COMPLETED',
      targetUserId: user.id,
      ipAddress: meta?.ip,
      userAgent: meta?.userAgent,
      metadata: { method: payload.token ? 'TOKEN' : 'SMS_OTP' },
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
      passwordChangedAt: new Date(),
    });

    // Invalidate all active refresh tokens for security
    await this.authRepo.revokeAllUserTokens(user.id);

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
    let decoded;
    try {
      decoded = verifyRefreshToken(oldRefreshToken);
    } catch {
      throw ApiError.unauthorized('Invalid or expired refresh token. Please sign in.');
    }

    // Atomically consume the valid refresh token to prevent concurrent rotation races
    const consumedRecord = await this.authRepo.consumeValidToken(oldRefreshToken);
    if (!consumedRecord) {
      // Reuse detection: if an already-revoked token is replayed, revoke all sessions for this user
      const existingToken = await this.authRepo.findAnyByRawToken(oldRefreshToken);
      if (existingToken && existingToken.revoked) {
        await this.authRepo.revokeAllUserTokens(existingToken.userId.toString());
        await auditLogService.log({
          actorId: existingToken.userId.toString(),
          action: 'UNAUTHORIZED_ACCESS_BLOCKED',
          targetUserId: existingToken.userId.toString(),
          metadata: { reason: 'Refresh token reuse detected — all user sessions revoked' },
          ipAddress: meta?.ip,
          userAgent: meta?.userAgent,
        });
      }
      throw ApiError.unauthorized('Invalid or expired refresh token. Please sign in.');
    }

    const user = await this.userRepo.findById(decoded.userId);
    if (!user || user.status !== 'ACTIVE') {
      throw ApiError.unauthorized('User account is invalid or no longer active');
    }

    // Reject refresh token issued before password change
    if (user.passwordChangedAt && decoded.iat) {
      const tokenIssuedMs = decoded.iat * 1000;
      if (tokenIssuedMs < user.passwordChangedAt.getTime() - 1000) {
        throw ApiError.unauthorized('Session has expired due to a recent password change. Please sign in again.');
      }
    }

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
      token: hashToken(newRefreshToken),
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

    const trimmedImage = (profileImage || '').trim();
    if (trimmedImage && !isValidPngDataUrl(trimmedImage, 2 * 1024 * 1024)) {
      throw ApiError.badRequest(
        'Invalid profile picture. Only valid PNG images (up to 2 MB) are permitted.'
      );
    }

    await this.userRepo.update(user.id, {
      profileImage: trimmedImage,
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
