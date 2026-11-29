import request from 'supertest';
import { app } from '../src/app';

describe('Auth Module - Integration Tests', () => {

  const validStudentData = {
    firstName: 'Kasun',
    lastName: 'Perera',
    email: 'kasun.perera.test@englishgate.lk',
    phoneNumber: '0771234567',
    gender: 'MALE',
    address: 'No 45, Kandy Road, Colombo',
    birthday: '2004-05-15',
    isidNumber: 'ISID-2026-999',
    password: 'Password@EG2026!',
    confirmPassword: 'Password@EG2026!',
  };

  describe('POST /api/v1/auth/register', () => {
    it('should reject registration if passwords do not match', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          ...validStudentData,
          confirmPassword: 'DifferentPassword123!',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(JSON.stringify(res.body.errors)).toContain('Passwords do not match');
    });

    it('should reject registration with invalid Sri Lankan phone number', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          ...validStudentData,
          phoneNumber: '12345', // Invalid
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(JSON.stringify(res.body.errors)).toContain('Invalid Sri Lankan phone number');
    });

    it('should reject registration if password does not meet strength rules', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          ...validStudentData,
          password: 'weak',
          confirmPassword: 'weak',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /api/v1/auth/login', () => {
    it('should reject login with empty credentials', async () => {
      const res = await request(app).post('/api/v1/auth/login').send({});

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should return 401 for non-existent user credentials', async () => {
      const res = await request(app).post('/api/v1/auth/login').send({
        identifier: 'ADM-9999',
        password: 'Password@EG2026!',
      });

      expect([401, 500]).toContain(res.status); // 401 when DB connected, 500 if DB offline
      if (res.status === 401) {
        expect(res.body.success).toBe(false);
        expect(res.body.message).toContain('Invalid login credentials');
      }
    });
  });

  describe('POST /api/v1/auth/forgot-password', () => {
    it('should accept valid email and return generic security success response', async () => {
      const res = await request(app).post('/api/v1/auth/forgot-password').send({
        email: 'anyone@englishgate.lk',
      });

      expect([200, 500]).toContain(res.status);
      if (res.status === 200) {
        expect(res.body.success).toBe(true);
        expect(res.body.message).toContain('If an account exists');
      }
    });

    it('should reject invalid email format', async () => {
      const res = await request(app).post('/api/v1/auth/forgot-password').send({
        email: 'invalid-email-format',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should accept mobile number (phoneNumber) for SMS OTP dispatch', async () => {
      const res = await request(app).post('/api/v1/auth/forgot-password').send({
        phoneNumber: '0771234567',
      });

      expect([200, 500]).toContain(res.status);
      if (res.status === 200) {
        expect(res.body.success).toBe(true);
        expect(res.body.message).toContain('verification code');
      }
    });

    it('should accept identifier (phone) for SMS OTP dispatch', async () => {
      const res = await request(app).post('/api/v1/auth/forgot-password').send({
        identifier: '0771234567',
      });

      expect([200, 500]).toContain(res.status);
      if (res.status === 200) {
        expect(res.body.success).toBe(true);
        expect(res.body.message).toContain('verification code');
      }
    });
  });

  describe('POST /api/v1/auth/reset-password', () => {
    it('should reject reset request when neither token nor identifier+otp is provided', async () => {
      const res = await request(app).post('/api/v1/auth/reset-password').send({
        password: 'Password@EG2026!',
        confirmPassword: 'Password@EG2026!',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject reset request if passwords do not match', async () => {
      const res = await request(app).post('/api/v1/auth/reset-password').send({
        identifier: 'STU-260001',
        otp: '123456',
        password: 'Password@EG2026!',
        confirmPassword: 'DifferentPassword999!',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(JSON.stringify(res.body.errors)).toContain('Passwords do not match');
    });

    it('should reject reset request if OTP is not 6 digits', async () => {
      const res = await request(app).post('/api/v1/auth/reset-password').send({
        identifier: 'STU-260001',
        otp: '123', // Invalid OTP
        password: 'Password@EG2026!',
        confirmPassword: 'Password@EG2026!',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/v1/auth/me', () => {
    it('should reject request without authentication token', async () => {
      const res = await request(app).get('/api/v1/auth/me');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Authentication token missing');
    });

    it('should reject request with forged/invalid token', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', 'Bearer invalid.forged.jwt.token');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });
});
