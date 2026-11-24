import { authService } from './auth.service';
import {
  studentRegisterSchema,
  sendRegistrationOtpSchema,
  verifyRegistrationOtpSchema,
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
});
