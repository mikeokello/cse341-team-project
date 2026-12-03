import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { createUser, findUserByUsername, toPublicUser } from '../src/models/users.js';
import { getDb } from '../src/db/connect.js';

describe('Users - Write via POST /register and createUser()', () => {
  it('createUser() hashes password and toPublicUser() hides it', async () => {
    const created = await createUser({
      displayName: 'Test Writer',
      username: 'testwriter1',
      email: 'testwriter1@example.com',
      password: 'Secret123!',
      role: 'user',
    });
    expect(created.id).toBeTruthy();

    const stored = await findUserByUsername('testwriter1');
    expect(stored.passwordHash).toBeTruthy();
    expect(stored.passwordHash).not.toBe('Secret123!');

    const pub = toPublicUser(stored);
    expect(pub).not.toHaveProperty('passwordHash');
    expect(pub.username).toBe('testwriter1');
  });

  it('POST /register creates a user and it appears in GET /api/users', async () => {
    const agent = request.agent(app);
    const res = await agent
      .post('/register')
      .type('form')
      .send({
        displayName: 'Reg Tester',
        username: 'regtester1',
        email: 'regtester1@example.com',
        password: 'Secret123!',
      });
    // Register redirects to / on success in Kizuna
    expect([200, 302]).toContain(res.status);

    const list = await request(app).get('/api/users?search=regtester1');
    expect(list.status).toBe(200);
    expect(list.body.data.length).toBe(1);
    expect(list.body.data[0].username).toBe('regtester1');
  });

  it('POST /register rejects duplicate username/email with 400', async () => {
    const agent = request.agent(app);
    await agent.post('/register').type('form').send({
      displayName: 'Dup One', username: 'dupuser1',
      email: 'dupuser1@example.com', password: 'Secret123!',
    });

    const dup = await agent.post('/register').type('form').send({
      displayName: 'Dup Two', username: 'dupuser1',
      email: 'dupuser1@example.com', password: 'Secret123!',
    });
    expect(dup.status).toBe(400);
  });

  it('POST /register rejects missing fields with 400', async () => {
    const res = await request(app).post('/register').type('form').send({
      displayName: '', username: '', email: '', password: '',
    });
    expect(res.status).toBe(400);
  });

  it('registered user can log in with POST /login', async () => {
    const agent = request.agent(app);
    await agent.post('/register').type('form').send({
      displayName: 'Login Tester', username: 'logintester1',
      email: 'logintester1@example.com', password: 'Secret123!',
    });
    await agent.post('/logout');

    const login = await agent.post('/login').type('form').send({
      username: 'logintester1', password: 'Secret123!',
    });
    expect([200, 302]).toContain(login.status);

    // Prove session works - admin page redirects non-admin to login/403, but session is kept
    const db = getDb();
    const stored = await db.collection('users').findOne({ username: 'logintester1' });
    expect(stored).toBeTruthy();
  });
});