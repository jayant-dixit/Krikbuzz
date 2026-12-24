import http from 'node:http';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import WebSocket from 'ws';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { WebSocketHub } from '../src/websocket/wsHub.js';
import { BallSimulator } from '../src/simulator/ballSimulator.js';
import { calculateRunRate, formatOvers } from '../src/simulator/cricketEngine.js';

describe('Day 2 Ball Simulator & Realtime WebSocket', () => {
  const testMatchId = `test-day2-${Date.now()}`;
  let server;
  let wsHub;
  let simulator;
  let port;
  let fanToken;
  let adminToken;

  beforeAll(async () => {
    await prisma.$connect();
    await prisma.match.create({
      data: {
        id: testMatchId,
        teamA: 'India',
        teamB: 'England',
        status: 'LIVE',
      },
    });

    const app = createApp();
    server = http.createServer(app);
    wsHub = new WebSocketHub(server);
    simulator = new BallSimulator({
      matchId: testMatchId,
      onBall: async ({ ball, match }) => {
        await wsHub.broadcastBall({ ball, match });
      },
    });

    app.set('wsHub', wsHub);
    app.set('simulateMatchBall', async (matchId) => {
      if (matchId === testMatchId) {
        return simulator.generateAndPersistBall();
      }
      const other = new BallSimulator({
        matchId,
        onBall: async ({ ball, match }) => wsHub.broadcastBall({ ball, match }),
      });
      return other.generateAndPersistBall();
    });

    await new Promise((resolve) => {
      server.listen(0, () => {
        port = server.address().port;
        resolve();
      });
    });

    const fanRes = await request(app).post('/api/auth/login').send({
      email: 'fan@example.com',
      password: 'password123',
    });
    fanToken = fanRes.body.token;

    const adminRes = await request(app).post('/api/auth/login').send({
      email: 'admin@example.com',
      password: 'admin12345',
    });
    adminToken = adminRes.body.token;
  });

  afterAll(async () => {
    await simulator.stop();
    wsHub.close();
    await new Promise((resolve) => server.close(resolve));
    await prisma.match.deleteMany({ where: { id: testMatchId } });
    await prisma.$disconnect();
  });

  it('calculates overs and run rate accurately', () => {
    expect(formatOvers(0)).toBe('0.0');
    expect(formatOvers(6)).toBe('1.0');
    expect(formatOvers(14)).toBe('2.2');
    expect(calculateRunRate(24, 12)).toBe('12.00');
    expect(calculateRunRate(0, 0)).toBe('0.00');
  });

  it('handles legal balls, wides, no-balls, and wickets correctly', async () => {
    const b1 = await simulator.generateAndPersistBall({
      runs: 4,
      extras: 0,
      extraType: null,
      isLegal: true,
      wicket: false,
    });
    expect(b1.ball.seq).toBe(1);
    expect(b1.match.totalRuns).toBe(4);
    expect(b1.match.legalBalls).toBe(1);

    const b2 = await simulator.generateAndPersistBall({
      runs: 0,
      extras: 1,
      extraType: 'WD',
      isLegal: false,
      wicket: false,
    });
    expect(b2.ball.seq).toBe(2);
    expect(b2.match.totalRuns).toBe(5);
    expect(b2.match.legalBalls).toBe(1); // wide does not increment legalBalls

    const b3 = await simulator.generateAndPersistBall({
      runs: 0,
      extras: 0,
      extraType: null,
      isLegal: true,
      wicket: true,
    });
    expect(b3.ball.seq).toBe(3);
    expect(b3.match.wickets).toBe(1);
    expect(b3.match.legalBalls).toBe(2);
  });

  it('protects POST /api/matches/:id/simulate as admin-only', async () => {
    const fanAttempt = await request(server)
      .post(`/api/matches/${testMatchId}/simulate`)
      .set('Authorization', `Bearer ${fanToken}`);
    expect(fanAttempt.status).toBe(403);

    const adminAttempt = await request(server)
      .post(`/api/matches/${testMatchId}/simulate`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminAttempt.status).toBe(201);
    expect(adminAttempt.body.ball.seq).toBe(4);
  });

  it('replays missed balls on reconnect and delivers live balls without duplicates', async () => {
    const received = [];
    await new Promise((resolve, reject) => {
      const ws = new WebSocket(`ws://127.0.0.1:${port}/ws?matchId=${testMatchId}&since=1`);
      const timeout = setTimeout(() => {
        ws.close();
        reject(new Error('Timed out waiting for WebSocket replay + live ball'));
      }, 6000);

      ws.on('message', async (raw) => {
        const msg = JSON.parse(raw.toString());
        if (msg.type === 'ball') {
          received.push(msg.seq);
        }
        if (msg.type === 'sync') {
          // Trigger one live ball after replay completes
          await request(server)
            .post(`/api/matches/${testMatchId}/simulate`)
            .set('Authorization', `Bearer ${adminToken}`);
        }
        if (received.includes(5)) {
          clearTimeout(timeout);
          ws.close();
          resolve();
        }
      });

      ws.on('error', reject);
    });

    // Should have received seq 2, 3, 4 (replay) and 5 (live) in strictly increasing order
    expect(received).toEqual([2, 3, 4, 5]);
  });
});
