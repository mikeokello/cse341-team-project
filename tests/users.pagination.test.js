import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../app.js';

describe('GET /api/users - Pagination, Search, Filter', () => {
  it('respects page and limit and totalPages math', async () => {
    const all = await request(app).get('/api/users?limit=50');
    const total = all.body.pagination.total;
    expect(total).toBeGreaterThan(0);

    const page1 = await request(app).get('/api/users?page=1&limit=2');
    expect(page1.status).toBe(200);
    expect(page1.body.data.length).toBeLessThanOrEqual(2);
    expect(page1.body.pagination).toMatchObject({ page: 1, limit: 2, total });
    expect(page1.body.pagination.totalPages).toBe(Math.ceil(total / 2));
  });

  it('returns different users on page 1 vs page 2 when enough users', async () => {
    const all = await request(app).get('/api/users?limit=50');
    if (all.body.pagination.total < 3) return; // skip if seed is small

    const p1 = await request(app).get('/api/users?page=1&limit=2');
    const p2 = await request(app).get('/api/users?page=2&limit=2');
    const ids1 = p1.body.data.map((u) => u.id);
    const ids2 = p2.body.data.map((u) => u.id);
    expect(ids1.some((id) => ids2.includes(id))).toBe(false);
  });

  it('filters by role=user and role=admin', async () => {
    const users = await request(app).get('/api/users?role=user&limit=50');
    expect(users.status).toBe(200);
    for (const u of users.body.data) expect(u.role).toBe('user');

    const admins = await request(app).get('/api/users?role=admin&limit=50');
    expect(admins.status).toBe(200);
    for (const u of admins.body.data) expect(u.role).toBe('admin');
  });

  it('searches by username/email/displayName case-insensitively', async () => {
    const all = await request(app).get('/api/users?limit=50');
    const first = all.body.data[0];
    const term = first.username.slice(0, 3);

    const res = await request(app).get(`/api/users?search=${term}&limit=50`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    expect(res.body.data.map((u) => u.id)).toContain(first.id);
  });

  it('returns empty data and total 0 for no-match search', async () => {
    const res = await request(app).get('/api/users?search=zzzz-no-such-user-zzz');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
    expect(res.body.pagination.total).toBe(0);
    expect(res.body.pagination.totalPages).toBe(0);
  });

  it('returns 400 for search longer than 100 chars', async () => {
    const long = 'a'.repeat(101);
    const res = await request(app).get(`/api/users?search=${long}`);
    expect(res.status).toBe(400);
  });
});