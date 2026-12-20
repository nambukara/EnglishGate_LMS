import request from 'supertest';
import { app } from '../src/app';

describe('API Foundation & Health Check Endpoints', () => {
  it('GET /api/v1/health should return 200 with standard response structure', async () => {
    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('success', true);
    expect(res.body).toHaveProperty('message', 'API is running');
    expect(res.body).toHaveProperty('data');
    expect(res.body.data).toHaveProperty('status', 'ok');
    expect(res.body.data).toHaveProperty('service', 'EnglishGate LMS API');
  });

  it('GET /api/v1/health/database should return database status JSON', async () => {
    const res = await request(app).get('/api/v1/health/database');

    // Without a live DB, status is 503 (success: false); with live DB, 200 (success: true).
    expect([200, 503]).toContain(res.status);
    expect(res.body).toHaveProperty('success', res.status === 200);
    expect(res.body).toHaveProperty('data');
    expect(res.body.data).toHaveProperty('database', 'mongodb');
    expect(res.body.data).toHaveProperty('readyState');
  });

  it('GET /api/v1/non-existent-endpoint should return 404 with standard error JSON', async () => {
    const res = await request(app).get('/api/v1/non-existent-endpoint');

    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty('success', false);
    expect(res.body.message).toContain('Route not found');
  });
});

