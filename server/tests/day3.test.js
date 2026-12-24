import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { redis } from '../src/config/redis.js';
import {
  calculatePredictionPoints,
  getMatchLeaderboard,
  scoreOverPredictions,
} from '../src/services/predictionService.js';

const app = createApp();

describe('Day 3 Predictions, Leaderboard & Moderated Chat', () => {
  const testMatchId = `test-day3-${Date.now()}`;
  const fanEmail = `day3fan_${Date.now()}@example.com`;
  let fanToken;
  let fanId;

  beforeAll(async () => {
    await prisma.$connect();

    await prisma.match.create({
      data: {
        id: testMatchId,
        teamA: 'India',
        teamB: 'South Africa',
        status: 'LIVE',
        currentInnings: 1,
        legalBalls: 6, // Over 0 complete, Over 1 about to start
        currentOver: 1,
      },
    });

    const signupRes = await request(app).post('/api/auth/signup').send({
      name: 'Day3 Fan',
      email: fanEmail,
      password: 'password123',
    });
    fanToken = signupRes.body.token;
    fanId = signupRes.body.user.id;
  });

  afterAll(async () => {
    await redis.del(`ratelimit:chat:${fanId}`);
    await prisma.match.deleteMany({ where: { id: testMatchId } });
    await prisma.user.deleteMany({ where: { email: fanEmail } });
    await prisma.$disconnect();
  });

  it('computes bucket points correctly (10 exact, 3 adjacent, 0 wrong)', () => {
    expect(calculatePredictionPoints('6-10', '6-10')).toBe(10);
    expect(calculatePredictionPoints('0-5', '6-10')).toBe(3);
    expect(calculatePredictionPoints('6-10', '11+')).toBe(3);
    expect(calculatePredictionPoints('0-5', '11+')).toBe(0);
  });

  it('locks predictions for overs that already started (409)', async () => {
    const res = await request(app)
      .post(`/api/matches/${testMatchId}/predictions`)
      .set('Authorization', `Bearer ${fanToken}`)
      .send({ innings: 1, over: 0, bucket: '6-10' });

    expect(res.status).toBe(409);
  });

  it('creates prediction and prevents duplicate for same over (409)', async () => {
    const first = await request(app)
      .post(`/api/matches/${testMatchId}/predictions`)
      .set('Authorization', `Bearer ${fanToken}`)
      .send({ innings: 1, over: 1, bucket: '6-10' });

    expect(first.status).toBe(201);
    expect(first.body.prediction.bucket).toBe('6-10');

    const dup = await request(app)
      .post(`/api/matches/${testMatchId}/predictions`)
      .set('Authorization', `Bearer ${fanToken}`)
      .send({ innings: 1, over: 1, bucket: '11+' });

    expect(dup.status).toBe(409);
  });

  it('scores predictions transactionally and updates leaderboard', async () => {
    // Seed 6 balls in over 1 totaling 8 runs -> bucket 6-10 (exact 10 pts)
    await prisma.ball.createMany({
      data: [
        { matchId: testMatchId, seq: 1, innings: 1, overNumber: 1, ballNumber: 1, batter: 'A', bowler: 'B', runs: 4, extras: 0, isLegal: true, wicket: false },
        { matchId: testMatchId, seq: 2, innings: 1, overNumber: 1, ballNumber: 2, batter: 'A', bowler: 'B', runs: 1, extras: 0, isLegal: true, wicket: false },
        { matchId: testMatchId, seq: 3, innings: 1, overNumber: 1, ballNumber: 3, batter: 'A', bowler: 'B', runs: 0, extras: 0, isLegal: true, wicket: false },
        { matchId: testMatchId, seq: 4, innings: 1, overNumber: 1, ballNumber: 4, batter: 'A', bowler: 'B', runs: 2, extras: 0, isLegal: true, wicket: false },
        { matchId: testMatchId, seq: 5, innings: 1, overNumber: 1, ballNumber: 5, batter: 'A', bowler: 'B', runs: 1, extras: 0, isLegal: true, wicket: false },
        { matchId: testMatchId, seq: 6, innings: 1, overNumber: 1, ballNumber: 6, batter: 'A', bowler: 'B', runs: 0, extras: 0, isLegal: true, wicket: false },
      ],
    });

    const scored = await scoreOverPredictions(testMatchId, 1, 1);
    expect(scored).toEqual({ scoredCount: 1, actualBucket: '6-10', overRuns: 8 });

    // Re-running must be idempotent (0 scored)
    const secondRun = await scoreOverPredictions(testMatchId, 1, 1);
    expect(secondRun.scoredCount).toBe(0);

    const lbRes = await request(app).get(`/api/matches/${testMatchId}/leaderboard`);
    expect(lbRes.status).toBe(200);
    expect(lbRes.body.leaderboard[0]).toMatchObject({
      userId: fanId,
      points: 10,
    });
  });

  it('rejects abusive chat messages with HTTP 422 and does not store them', async () => {
    const res = await request(app)
      .post(`/api/matches/${testMatchId}/chat`)
      .set('Authorization', `Bearer ${fanToken}`)
      .send({ text: 'You are an idiot and loser!' });

    expect(res.status).toBe(422);

    const stored = await prisma.chatMessage.findMany({ where: { matchId: testMatchId } });
    expect(stored.length).toBe(0);
  });

  it('persists valid chat and enforces 5 messages per 10 seconds rate limit (HTTP 429)', async () => {
    await redis.del(`ratelimit:chat:${fanId}`);

    for (let i = 1; i <= 5; i += 1) {
      const res = await request(app)
        .post(`/api/matches/${testMatchId}/chat`)
        .set('Authorization', `Bearer ${fanToken}`)
        .send({ text: `Great shot #${i}!` });
      expect(res.status).toBe(201);
    }

    const sixth = await request(app)
      .post(`/api/matches/${testMatchId}/chat`)
      .set('Authorization', `Bearer ${fanToken}`)
      .send({ text: 'Great shot #6!' });

    expect(sixth.status).toBe(429);
  });
});
