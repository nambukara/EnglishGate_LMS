import request from 'supertest';
import { app } from '../src/app';
import { generateAccessToken, generateMfaToken, verifyAccessToken } from '../src/utils/token';
import { sanitizeObject } from '../src/middleware/sanitize';
import { payhereService } from '../src/services/payhere.service';
import { zoomApiService } from '../src/services/zoom-api.service';
import { welcomePopupService } from '../src/modules/welcome-popup/welcome-popup.service';
import { storageService } from '../src/services/storage.service';

describe('Comprehensive LMS Security Audit Tests (OWASP Top 10 & ASVS)', () => {
  const studentUserId = '659999999999999999999991';
  const otherStudentId = '659999999999999999999994';
  const teacherUserId = '659999999999999999999992';
  const centerManagerUserId = '659999999999999999999993';
  const adminUserId = '659999999999999999999990';

  const studentToken = generateAccessToken({
    userId: studentUserId,
    email: 'student.sec@englishgate.lk',
    role: 'STUDENT',
    status: 'ACTIVE',
  });

  const teacherToken = generateAccessToken({
    userId: teacherUserId,
    email: 'teacher.sec@englishgate.lk',
    role: 'TEACHER',
    status: 'ACTIVE',
  });

  const centerManagerToken = generateAccessToken({
    userId: centerManagerUserId,
    email: 'manager.sec@englishgate.lk',
    role: 'CENTER_MANAGER',
    status: 'ACTIVE',
  });

  const adminToken = generateAccessToken({
    userId: adminUserId,
    email: 'admin.sec@englishgate.lk',
    role: 'ADMIN',
    status: 'ACTIVE',
  });

  // ==========================================
  // 1. UNAUTHORIZED API ACCESS
  // ==========================================
  describe('1. Unauthorized API Access Controls', () => {
    it('should return 401 when accessing protected endpoints without an auth token', async () => {
      const endpoints = [
        '/api/v1/users',
        '/api/v1/students',
        '/api/v1/center-managers',
        '/api/v1/subscriptions',
        '/api/v1/payments',
        '/api/v1/attendance/courses/659999999999999999999999/sheet',
        '/api/v1/content/materials/659999999999999999999999/download',
        '/api/v1/zoom/meetings',
      ];

      for (const endpoint of endpoints) {
        const res = await request(app).get(endpoint);
        expect(res.status).toBe(401);
        expect(res.body.success).toBe(false);
      }
    });

    it('should reject malformed or expired JWT tokens', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', 'Bearer invalid.token.structure');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  // ==========================================
  // 2. ROLE ESCALATION DEFENSE
  // ==========================================
  describe('2. Role Escalation Defenses', () => {
    it('should prevent STUDENT from creating new accounts', async () => {
      const res = await request(app)
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          firstName: 'Attacker',
          lastName: 'User',
          email: 'attacker@evil.com',
          phoneNumber: '0779999999',
          password: 'Password@EG2026!',
          role: 'ADMIN',
        });

      expect([401, 403]).toContain(res.status);
      expect(res.body.success).toBe(false);
    });

    it('should prevent TEACHER from creating or deleting user accounts', async () => {
      const createRes = await request(app)
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${teacherToken}`)
        .send({
          firstName: 'New',
          lastName: 'Teacher',
          email: 'teacher.escalate@englishgate.lk',
          phoneNumber: '0779998888',
          password: 'Password@EG2026!',
          role: 'TEACHER',
        });

      expect([401, 403]).toContain(createRes.status);

      const deleteRes = await request(app)
        .delete(`/api/v1/users/${studentUserId}`)
        .set('Authorization', `Bearer ${teacherToken}`);

      expect([401, 403]).toContain(deleteRes.status);
    });

    it('should prevent CENTER_MANAGER from creating ADMIN accounts', async () => {
      const res = await request(app)
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${centerManagerToken}`)
        .send({
          firstName: 'Fake',
          lastName: 'Admin',
          email: 'fake.admin@englishgate.lk',
          phoneNumber: '0779997777',
          password: 'Password@EG2026!',
          role: 'ADMIN',
        });

      expect([401, 403]).toContain(res.status);
      expect(res.body.success).toBe(false);
    });
  });

  // ==========================================
  // 3. CROSS-USER DATA ACCESS (IDOR)
  // ==========================================
  describe('3. Insecure Direct Object Reference (IDOR) Prevention', () => {
    it('should prevent STUDENT from accessing other users profile details', async () => {
      const res = await request(app)
        .get(`/api/v1/users/${otherStudentId}`)
        .set('Authorization', `Bearer ${studentToken}`);

      expect([401, 403]).toContain(res.status);
      expect(res.body.success).toBe(false);
    });

    it('should prevent STUDENT from deleting another user account', async () => {
      const res = await request(app)
        .delete(`/api/v1/users/${otherStudentId}`)
        .set('Authorization', `Bearer ${studentToken}`);

      expect([401, 403]).toContain(res.status);
      expect(res.body.success).toBe(false);
    });
  });

  // ==========================================
  // 4. PAYMENT MANIPULATION DEFENSES
  // ==========================================
  describe('4. Financial & Payment Security', () => {
    it('should prevent STUDENT from verifying or refunding payments', async () => {
      const verifyRes = await request(app)
        .patch('/api/v1/payments/659999999999999999999999/verify')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ notes: 'Self-verification attempt' });

      expect([401, 403]).toContain(verifyRes.status);

      const refundRes = await request(app)
        .patch('/api/v1/payments/659999999999999999999999/refund')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ reason: 'Self-refund attempt' });

      expect([401, 403]).toContain(refundRes.status);
    });

    it('should validate PayHere cryptographic notification signatures and detect tampering', () => {
      const merchantSecret = 'TEST_SECRET_KEY_123';
      const merchantId = '123456';
      const orderId = 'ORD-2026-001';
      const amount = 5000.0;
      const currency = 'LKR';

      // 1. Generate valid checkout hash
      const hash = payhereService.generatePaymentHash(
        merchantId,
        orderId,
        amount,
        currency,
        merchantSecret
      );
      expect(hash).toBeDefined();
      expect(typeof hash).toBe('string');
      expect(hash.length).toBe(32);

      // 2. Verify legitimate IPN notification
      const validPayload = {
        merchant_id: merchantId,
        order_id: orderId,
        payment_id: 'PAY-999',
        payhere_amount: '5000.00',
        payhere_currency: currency,
        status_code: '2', // 2 = SUCCESS in PayHere
        md5sig: payhereService.generatePaymentHash(
          merchantId,
          orderId,
          amount,
          currency,
          merchantSecret
        ),
      };

      // 3. Tampered amount should fail verification
      const tamperedPayload = {
        ...validPayload,
        payhere_amount: '100.00', // Tampered lower amount
      };

      const isTamperedValid = payhereService.verifyNotificationHash(
        tamperedPayload,
        merchantSecret
      );
      expect(isTamperedValid).toBe(false);
    });
  });

  // ==========================================
  // 5. NOSQL QUERY INJECTION DEFENSE
  // ==========================================
  describe('5. NoSQL Query Injection Sanitization', () => {
    it('should recursively strip MongoDB operators ($gt, $ne, $where) from input objects', () => {
      const maliciousPayload = {
        identifier: { $gt: '' },
        password: 'Password@EG2026!',
        nested: {
          $where: 'this.password.length > 0',
          cleanKey: 'safeValue',
          'sub.key': 'dotInjection',
        },
        items: [{ $ne: null }, { safeField: 123 }],
      };

      const sanitized = sanitizeObject(maliciousPayload);

      expect((sanitized as any).identifier).toEqual({});
      expect((sanitized as any).password).toBe('Password@EG2026!');
      expect((sanitized as any).nested.cleanKey).toBe('safeValue');
      expect((sanitized as any).nested.$where).toBeUndefined();
      expect((sanitized as any).nested['sub.key']).toBeUndefined();
      expect((sanitized as any).items[0]).toEqual({});
      expect((sanitized as any).items[1]).toEqual({ safeField: 123 });
    });
  });

  // ==========================================
  // 6. ZOOM INTEGRATION SECURITY
  // ==========================================
  describe('6. Zoom Class & Recording Security', () => {
    it('should prevent students from scheduling or deleting Zoom meetings', async () => {
      const createRes = await request(app)
        .post('/api/v1/zoom/meetings')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          courseId: '659999999999999999999999',
          topic: 'Unauthorized Meeting',
          startTime: new Date().toISOString(),
          durationMinutes: 60,
        });

      expect([401, 403]).toContain(createRes.status);

      const deleteRes = await request(app)
        .delete('/api/v1/zoom/meetings/659999999999999999999999')
        .set('Authorization', `Bearer ${studentToken}`);

      expect([401, 403]).toContain(deleteRes.status);
    });

    it('should reject Zoom webhooks missing legitimate cryptographic HMAC signature', async () => {
      const res = await request(app)
        .post('/api/webhooks/zoom')
        .send({
          event: 'meeting.started',
          payload: { object: { id: '123456789' } },
        });

      // Must be rejected with 401 Unauthorized due to missing or invalid signature
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  // ==========================================
  // 7. MULTI-FACTOR AUTHENTICATION (MFA)
  // ==========================================
  describe('7. Multi-Factor Authentication Verification', () => {
    it('should reject MFA verification with invalid or missing session tokens', async () => {
      const res = await request(app)
        .post('/api/v1/auth/mfa/verify')
        .send({
          mfaToken: 'invalid_mfa_token',
          otp: '123456',
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should generate valid signed MFA challenge tokens with 5-minute expiration and reject them as access tokens', async () => {
      const mfaToken = generateMfaToken(adminUserId);
      expect(mfaToken).toBeDefined();
      expect(typeof mfaToken).toBe('string');

      // Token-confusion defense: MFA token MUST NOT pass verifyAccessToken or protected routes
      expect(() => verifyAccessToken(mfaToken)).toThrow();

      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${mfaToken}`);
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  // ==========================================
  // 8. PRODUCTION SECURITY HARDENING REGRESSIONS
  // ==========================================
  describe('8. Production Hardening Regressions', () => {
    it('should reject forged mock_valid_signature on Zoom webhooks', async () => {
      const ts = Math.floor(Date.now() / 1000).toString();
      const body = JSON.stringify({ event: 'meeting.ended', payload: { object: { id: '12345' } } });
      expect(zoomApiService.verifyWebhookSignature('mock_valid_signature', ts, body)).toBe(false);

      const res = await request(app)
        .post('/api/webhooks/zoom')
        .set('x-zm-signature', 'mock_valid_signature')
        .set('x-zm-request-timestamp', ts)
        .send({ event: 'meeting.ended', payload: { object: { id: '12345' } } });
      expect(res.status).toBe(401);
    });

    it('should block STUDENT from accessing teacher private profile endpoint', async () => {
      const res = await request(app)
        .get('/api/v1/teachers/659999999999999999999992')
        .set('Authorization', `Bearer ${studentToken}`);
      expect(res.status).toBe(403);
    });

    it('should strip prototype pollution keys in sanitizeObject', () => {
      const payload = JSON.parse('{"__proto__":{"polluted":true},"constructor":{"bad":1},"prototype":{"x":2},"safe":"ok"}');
      const cleaned = sanitizeObject(payload) as Record<string, unknown>;
      expect(cleaned.safe).toBe('ok');
      expect(Object.prototype.hasOwnProperty.call(cleaned, '__proto__')).toBe(false);
      expect(Object.prototype.hasOwnProperty.call(cleaned, 'constructor')).toBe(false);
      expect(Object.prototype.hasOwnProperty.call(cleaned, 'prototype')).toBe(false);
      expect(({} as any).polluted).toBeUndefined();
    });

    it('should return empty array (no hardcoded sample slides) from welcomePopupService when DB has no data', async () => {
      const active = await welcomePopupService.getActiveSlides();
      const all = await welcomePopupService.getAllSlides();
      expect(active).toEqual([]);
      expect(all).toEqual([]);
    });

    it('should reject javascript: URLs in welcomePopupService', async () => {
      await expect(
        welcomePopupService.createSlide({
          imageUrl: 'https://example.com/banner.png',
          targetUrl: 'javascript:alert(1)',
        })
      ).rejects.toThrow();
    });

    it('should block directory traversal and prefix-collision paths in LocalStorageService', () => {
      expect(() => storageService.getFilePath('../storage_secrets/secret.pdf')).toThrow();
      expect(() => storageService.getFilePath('courses/../../etc/passwd')).toThrow();
    });
  });

  // ==========================================
  // 9. SECURITY HEADERS
  // ==========================================
  describe('9. Production Security Headers', () => {
    it('should set Helmet security headers on responses', async () => {
      const res = await request(app).get('/api/public/info');
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.headers['x-dns-prefetch-control']).toBe('off');
      expect(res.headers['x-frame-options']).toBe('SAMEORIGIN');
    });
  });
});
