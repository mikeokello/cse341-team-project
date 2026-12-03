import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../app.js';

describe('GET /api/users - Read', () => {
  it('returns 200 with data and pagination', async () => {
    const res = await request(app).get('/api/users');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.pagination).toMatchObject({
      total: expect.any(Number),
      page: 1,
      limit: 10,
    });
    expect(typeof res.body.pagination.totalPages).toBe('number');
  });

  it('returns public users without passwordHash or password', async () => {
    const res = await request(app).get('/api/users?limit=50');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    for (const u of res.body.data) {
      expect(u).toHaveProperty('id');
      expect(u).toHaveProperty('username');
      expect(u).toHaveProperty('email');
      expect(u).toHaveProperty('role');
      expect(u).not.toHaveProperty('passwordHash');
      expect(u).not.toHaveProperty('password');
    }
  });

  it('returns 400 for invalid page', async () => {
    const res = await request(app).get('/api/users?page=0');
    expect(res.status).toBe(400);
  });

  it('returns 400 for invalid limit', async () => {
    const res = await request(app).get('/api/users?limit=999');
    expect(res.status).toBe(400);
  });

  it('returns 400 for invalid role', async () => {
    const res = await request(app).get('/api/users?role=superadmin');
    expect(res.status).toBe(400);
  });
});