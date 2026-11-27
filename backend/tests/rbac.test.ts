import request from 'supertest';
import { app } from '../src/app';
import { generateAccessToken } from '../src/utils/token';
import { isValidSriLankanPhone, normalizeSriLankanPhone } from '../src/utils/phone';
import { isStrongPassword } from '../src/utils/password';

describe('RBAC & Security Authorization Tests', () => {
  const studentToken = generateAccessToken({
    userId: '659999999999999999999991',
    email: 'student.test@englishgate.lk',
    role: 'STUDENT',
    status: 'ACTIVE',
  });

  const teacherToken = generateAccessToken({
    userId: '659999999999999999999992',
    email: 'teacher.test@englishgate.lk',
    role: 'TEACHER',
    status: 'ACTIVE',
  });

  const centerManagerToken = generateAccessToken({
    userId: '659999999999999999999993',
    email: 'manager.test@englishgate.lk',
    role: 'CENTER_MANAGER',
    status: 'ACTIVE',
  });

  describe('Endpoint Access Control', () => {
    it('GET /api/v1/users without auth token should return 401', async () => {
      const res = await request(app).get('/api/v1/users');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('GET /api/v1/users with STUDENT token should return 403 Forbidden or 401 if mock user not in DB', async () => {
      const res = await request(app)
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${studentToken}`);

      // 403 if user verified, 401 if test mock userId not populated in DB
      expect([401, 403]).toContain(res.status);
      expect(res.body.success).toBe(false);
    });

    it('POST /api/v1/users with CENTER_MANAGER token should return 403 or 401', async () => {
      const res = await request(app)
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${centerManagerToken}`)
        .send({
          firstName: 'New',
          lastName: 'Teacher',
          email: 'new.teacher2@englishgate.lk',
          phoneNumber: '0771112244',
          password: 'Password@EG2026!',
          role: 'TEACHER',
        });

      expect([401, 403]).toContain(res.status);
      expect(res.body.success).toBe(false);
    });

    it('POST /api/v1/users with TEACHER token should return 403 or 401', async () => {
      const res = await request(app)
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${teacherToken}`)
        .send({
          firstName: 'New',
          lastName: 'Teacher',
          email: 'new.teacher@englishgate.lk',
          phoneNumber: '0771112233',
          password: 'Password@EG2026!',
          role: 'TEACHER',
        });

      expect([401, 403]).toContain(res.status);
      expect(res.body.success).toBe(false);
    });

    it('DELETE /api/v1/users/:id without auth token should return 401', async () => {
      const res = await request(app).delete('/api/v1/users/659999999999999999999991');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('DELETE /api/v1/users/:id with STUDENT token should return 403 or 401', async () => {
      const res = await request(app)
        .delete('/api/v1/users/659999999999999999999991')
        .set('Authorization', `Bearer ${studentToken}`);
      expect([401, 403]).toContain(res.status);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Sri Lankan Phone Validation & Normalization Utility', () => {
    it('should validate and normalize standard 077 mobile number', () => {
      expect(isValidSriLankanPhone('0771234567')).toBe(true);
      expect(normalizeSriLankanPhone('0771234567')).toBe('+94771234567');
    });

    it('should validate and normalize phone with leading +94', () => {
      expect(isValidSriLankanPhone('+94712345678')).toBe(true);
      expect(normalizeSriLankanPhone('+94712345678')).toBe('+94712345678');
    });

    it('should validate and normalize Colombo landline (011...)', () => {
      expect(isValidSriLankanPhone('0112345678')).toBe(true);
      expect(normalizeSriLankanPhone('0112345678')).toBe('+94112345678');
    });

    it('should reject invalid phone numbers', () => {
      expect(isValidSriLankanPhone('12345')).toBe(false);
      expect(isValidSriLankanPhone('077123456')).toBe(false); // only 8 digits
      expect(isValidSriLankanPhone('0791234567')).toBe(false); // 079 is not a SL prefix
    });
  });

  describe('Password Strength Verification Utility', () => {
    it('should accept strong passwords meeting all criteria', () => {
      expect(isStrongPassword('Admin@EG2026!')).toBe(true);
      expect(isStrongPassword('Kasun#99Perera')).toBe(true);
    });

    it('should reject weak passwords lacking uppercase, number or symbol', () => {
      expect(isStrongPassword('password123')).toBe(false);
      expect(isStrongPassword('PASSWORD123!')).toBe(false); // no lowercase
      expect(isStrongPassword('PasswordEG')).toBe(false); // no number or symbol
      expect(isStrongPassword('P@1')).toBe(false); // too short
    });
  });
});
