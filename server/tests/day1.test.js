import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

const app = createApp();
const testEmail = `testfan_${Date.now()}@example.com`;

describe('Day 1 API Foundation', () => {
  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: testEmail } });
    await prisma.$disconnect();
  });

  it('GET /api/health returns status ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('POST /api/auth/signup creates a fan user and returns JWT', async () => {
    const res = await request(app).post('/api/auth/signup').send({
      name: 'Day1 Tester',
      email: testEmail,
      password: 'password123',
    });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTypeOf('string');
    expect(res.body.user).toMatchObject({
      name: 'Day1 Tester',
      email: testEmail,
      role: 'fan',
    });
    expect(res.body.user.id).toBeTypeOf('string');
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('POST /api/auth/signup rejects duplicate email with 409', async () => {
    const res = await request(app).post('/api/auth/signup').send({
      name: 'Duplicate',
      email: testEmail,
      password: 'password123',
    });
    expect(res.status).toBe(409);
  });

  it('POST /api/auth/login authenticates valid user', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: testEmail,
      password: 'password123',
    });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeTypeOf('string');
    expect(res.body.user.email).toBe(testEmail);
  });

  it('POST /api/auth/login rejects invalid credentials with 401', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: testEmail,
      password: 'wrong-password',
    });
    expect(res.status).toBe(401);
  });

  it('GET /api/matches returns seeded demo match', async () => {
    const res = await request(app).get('/api/matches');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.matches)).toBe(true);
    const demo = res.body.matches.find((m) => m.id === 'demo');
    expect(demo).toBeDefined();
  });

  it('GET /api/matches/demo/balls?since=0 returns balls array', async () => {
    const res = await request(app).get('/api/matches/demo/balls?since=0');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.balls)).toBe(true);
  });

  it('GET /api/matches/demo/balls rejects invalid since parameter', async () => {
    const res = await request(app).get('/api/matches/demo/balls?since=-1');
    expect(res.status).toBe(400);
  });
});
