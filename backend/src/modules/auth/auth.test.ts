import { authService } from './auth.service';
import {
  studentRegisterSchema,
  sendRegistrationOtpSchema,
  verifyRegistrationOtpSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from './auth.validation';
import { calculateAge, isUnder18 } from '../../utils/age';

describe('Auth Module - Service Tests', () => {
  it('should have authService initialized with all authentication workflows', () => {
    expect(authService).toBeDefined();
    expect(typeof authService.registerStudent).toBe('function');
    expect(typeof authService.sendRegistrationOtp).toBe('function');
    expect(typeof authService.verifyRegistrationOtp).toBe('function');
    expect(typeof authService.login).toBe('function');
    expect(typeof authService.logout).toBe('function');
    expect(typeof authService.getCurrentUser).toBe('function');
    expect(typeof authService.forgotPassword).toBe('function');
    expect(typeof authService.resetPassword).toBe('function');
    expect(typeof authService.changePassword).toBe('function');
    expect(typeof authService.refreshTokens).toBe('function');
  });

  describe('Registration OTP Schema Validation Tests', () => {
    it('should validate sendRegistrationOtpSchema correctly', () => {
      const valid = sendRegistrationOtpSchema.safeParse({
        email: 'student@example.com',
        phoneNumber: '0771234567',
        firstName: 'Kasun',
      });
      expect(valid.success).toBe(true);

      const invalidEmail = sendRegistrationOtpSchema.safeParse({
        email: 'invalid-email',
        phoneNumber: '0771234567',
      });
      expect(invalidEmail.success).toBe(false);

      const invalidPhone = sendRegistrationOtpSchema.safeParse({
        email: 'student@example.com',
        phoneNumber: '123',
      });
      expect(invalidPhone.success).toBe(false);
    });

    it('should validate verifyRegistrationOtpSchema correctly', () => {
      const valid = verifyRegistrationOtpSchema.safeParse({
        email: 'student@example.com',
        phoneNumber: '0771234567',
        otp: '123456',
      });
      expect(valid.success).toBe(true);

      const shortOtp = verifyRegistrationOtpSchema.safeParse({
        email: 'student@example.com',
        phoneNumber: '0771234567',
        otp: '123',
      });
      expect(shortOtp.success).toBe(false);
    });
  });

  describe('Age & Under-18 Parent Validation Tests', () => {
    it('should calculate age correctly from birthday', () => {
      const today = new Date();
      const fifteenYearsAgo = new Date(today.getFullYear() - 15, today.getMonth(), today.getDate()).toISOString().split('T')[0];
      const twentyYearsAgo = new Date(today.getFullYear() - 20, today.getMonth(), today.getDate()).toISOString().split('T')[0];

      expect(calculateAge(fifteenYearsAgo)).toBe(15);
      expect(isUnder18(fifteenYearsAgo)).toBe(true);

      expect(calculateAge(twentyYearsAgo)).toBe(20);
      expect(isUnder18(twentyYearsAgo)).toBe(false);
    });

    it('should succeed registration for adult student (>= 18) without parent details', () => {
      const today = new Date();
      const adultDob = new Date(today.getFullYear() - 20, 0, 15).toISOString().split('T')[0];

      const validAdultData = {
        firstName: 'Kamal',
        lastName: 'Perera',
        email: 'kamal.adult@example.com',
        phoneNumber: '0771234567',
        gender: 'MALE',
        birthday: adultDob,
        isidNumber: 'ISID-2026-001',
        password: 'Password@123',
        confirmPassword: 'Password@123',
      };

      const result = studentRegisterSchema.safeParse(validAdultData);
      expect(result.success).toBe(true);
    });

    it('should fail registration for minor student (< 18) when parent details are missing', () => {
      const today = new Date();
      const minorDob = new Date(today.getFullYear() - 15, 0, 15).toISOString().split('T')[0];

      const minorWithoutParent = {
        firstName: 'Nimal',
        lastName: 'Silva',
        email: 'nimal.minor@example.com',
        phoneNumber: '0771234568',
        gender: 'MALE',
        birthday: minorDob,
        isidNumber: 'ISID-2026-002',
        password: 'Password@123',
        confirmPassword: 'Password@123',
      };

      const result = studentRegisterSchema.safeParse(minorWithoutParent);
      expect(result.success).toBe(false);
      if (!result.success) {
        const errorPaths = result.error.issues.map((i) => i.path.join('.'));
        expect(errorPaths).toContain('parentName');
        expect(errorPaths).toContain('parentPhone');
      }
    });

    it('should succeed registration for minor student (< 18) with valid parent name and phone', () => {
      const today = new Date();
      const minorDob = new Date(today.getFullYear() - 15, 0, 15).toISOString().split('T')[0];

      const minorWithParent = {
        firstName: 'Nimal',
        lastName: 'Silva',
        email: 'nimal.minor@example.com',
        phoneNumber: '0771234568',
        gender: 'MALE',
        birthday: minorDob,
        isidNumber: 'ISID-2026-002',
        parentName: 'Sunil Silva',
        parentPhone: '0719876543',
        password: 'Password@123',
        confirmPassword: 'Password@123',
      };

      const result = studentRegisterSchema.safeParse(minorWithParent);
      expect(result.success).toBe(true);
    });
  });

  describe('SMS OTP Forgot Password & Reset Password Validation Tests', () => {
    it('should validate forgotPasswordSchema with identifier (userCode, phone, or email)', () => {
      // With userCode
      const withUserCode = forgotPasswordSchema.safeParse({ identifier: 'STU-260001' });
      expect(withUserCode.success).toBe(true);

      // With phone
      const withPhone = forgotPasswordSchema.safeParse({ identifier: '0771234567' });
      expect(withPhone.success).toBe(true);

      // With email
      const withEmail = forgotPasswordSchema.safeParse({ identifier: 'student@example.com' });
      expect(withEmail.success).toBe(true);

      // With legacy email field
      const withLegacyEmail = forgotPasswordSchema.safeParse({ email: 'student@example.com' });
      expect(withLegacyEmail.success).toBe(true);

      // Empty payload should fail
      const empty = forgotPasswordSchema.safeParse({});
      expect(empty.success).toBe(false);
    });

    it('should validate resetPasswordSchema with SMS OTP', () => {
      const validOtpReset = resetPasswordSchema.safeParse({
        identifier: 'STU-260001',
        otp: '123456',
        password: 'Password@EG2026!',
        confirmPassword: 'Password@EG2026!',
      });
      expect(validOtpReset.success).toBe(true);
    });

    it('should reject resetPasswordSchema when OTP is not 6 digits', () => {
      const invalidOtp = resetPasswordSchema.safeParse({
        identifier: 'STU-260001',
        otp: '1234', // Only 4 digits
        password: 'Password@EG2026!',
        confirmPassword: 'Password@EG2026!',
      });
      expect(invalidOtp.success).toBe(false);
    });

    it('should reject resetPasswordSchema when passwords do not match', () => {
      const mismatched = resetPasswordSchema.safeParse({
        identifier: 'STU-260001',
        otp: '123456',
        password: 'Password@EG2026!',
        confirmPassword: 'DifferentPassword123!',
      });
      expect(mismatched.success).toBe(false);
      if (!mismatched.success) {
        const errorMessages = mismatched.error.issues.map((i) => i.message);
        expect(errorMessages).toContain('Passwords do not match');
      }
    });

    it('should reject resetPasswordSchema when password does not meet complexity rules', () => {
      const weakPassword = resetPasswordSchema.safeParse({
        identifier: 'STU-260001',
        otp: '123456',
        password: 'weak',
        confirmPassword: 'weak',
      });
      expect(weakPassword.success).toBe(false);
    });

    it('should validate legacy resetPasswordSchema with security token', () => {
      const validTokenReset = resetPasswordSchema.safeParse({
        token: 'reset-token-sample-uuid-or-hash',
        password: 'Password@EG2026!',
        confirmPassword: 'Password@EG2026!',
      });
      expect(validTokenReset.success).toBe(true);
    });

    it('should reject resetPasswordSchema when neither token nor OTP+identifier are provided', () => {
      const missingAuth = resetPasswordSchema.safeParse({
        password: 'Password@EG2026!',
        confirmPassword: 'Password@EG2026!',
      });
      expect(missingAuth.success).toBe(false);
    });
  });
});
