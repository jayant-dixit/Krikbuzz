import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { enqueueCommentaryJob } from '../src/workers/commentaryWorker.js';
import {
  generateInningsHighlights,
  INSUFFICIENT_DATA_MESSAGE,
} from '../src/services/askMatchService.js';

const app = createApp();

describe('Day 4 AI Commentary & Ask the Match', () => {
  const testMatchId = `test-day4-${Date.now()}`;
  const emptyMatchId = `test-day4-empty-${Date.now()}`;
  let matchRecord;

  beforeAll(async () => {
    await prisma.$connect();

    matchRecord = await prisma.match.create({
      data: {
        id: testMatchId,
        teamA: 'India',
        teamB: 'New Zealand',
        status: 'LIVE',
        currentInnings: 1,
        totalRuns: 18,
        wickets: 1,
        legalBalls: 8,
        currentOver: 1,
      },
    });

    await prisma.match.create({
      data: {
        id: emptyMatchId,
        teamA: 'Australia',
        teamB: 'England',
        status: 'LIVE',
      },
    });

    // Over 0 (6 balls, 12 runs) + Over 1 (2 balls, 6 runs)
    await prisma.ball.createMany({
      data: [
        { matchId: testMatchId, seq: 1, innings: 1, overNumber: 0, ballNumber: 1, batter: 'V. Kohli', bowler: 'T. Boult', runs: 4, extras: 0, isLegal: true, wicket: false },
        { matchId: testMatchId, seq: 2, innings: 1, overNumber: 0, ballNumber: 2, batter: 'V. Kohli', bowler: 'T. Boult', runs: 6, extras: 0, isLegal: true, wicket: false },
        { matchId: testMatchId, seq: 3, innings: 1, overNumber: 0, ballNumber: 3, batter: 'V. Kohli', bowler: 'T. Boult', runs: 1, extras: 0, isLegal: true, wicket: false },
        { matchId: testMatchId, seq: 4, innings: 1, overNumber: 0, ballNumber: 4, batter: 'R. Sharma', bowler: 'T. Boult', runs: 1, extras: 0, isLegal: true, wicket: false },
        { matchId: testMatchId, seq: 5, innings: 1, overNumber: 0, ballNumber: 5, batter: 'V. Kohli', bowler: 'T. Boult', runs: 0, extras: 0, isLegal: true, wicket: false },
        { matchId: testMatchId, seq: 6, innings: 1, overNumber: 0, ballNumber: 6, batter: 'V. Kohli', bowler: 'T. Boult', runs: 0, extras: 0, isLegal: true, wicket: true },
        { matchId: testMatchId, seq: 7, innings: 1, overNumber: 1, ballNumber: 1, batter: 'S. Yadav', bowler: 'M. Henry', runs: 4, extras: 0, isLegal: true, wicket: false },
        { matchId: testMatchId, seq: 8, innings: 1, overNumber: 1, ballNumber: 2, batter: 'S. Yadav', bowler: 'M. Henry', runs: 2, extras: 0, isLegal: true, wicket: false },
      ],
    });
  });

  afterAll(async () => {
    await prisma.match.deleteMany({ where: { id: { in: [testMatchId, emptyMatchId] } } });
    await prisma.$disconnect();
  });

  it('generates and persists async commentary without duplicates', async () => {
    const ball = await prisma.ball.findFirst({ where: { matchId: testMatchId, seq: 2 } });
    const events = [];
    const fakeHub = {
      publishEvent: async (_matchId, event) => {
        events.push(event);
      },
    };

    enqueueCommentaryJob({
      ball,
      match: matchRecord,
      wsHub: fakeHub,
      languages: ['en', 'hi'],
    });

    await new Promise((r) => setTimeout(r, 400));

    const saved = await prisma.commentary.findMany({
      where: { matchId: testMatchId, ballSeq: 2 },
    });
    expect(saved.length).toBe(2);
    expect(events.some((e) => e.type === 'commentary_ready' && e.language === 'en')).toBe(true);

    // Enqueue again — should not create duplicates
    enqueueCommentaryJob({
      ball,
      match: matchRecord,
      wsHub: fakeHub,
      languages: ['en', 'hi'],
    });
    await new Promise((r) => setTimeout(r, 200));

    const afterDuplicate = await prisma.commentary.findMany({
      where: { matchId: testMatchId, ballSeq: 2 },
    });
    expect(afterDuplicate.length).toBe(2);
  });

  it('answers factual match questions accurately from PostgreSQL', async () => {
    const topScorerRes = await request(app)
      .post(`/api/matches/${testMatchId}/ask`)
      .send({ question: 'Who is the top scorer?' });
    expect(topScorerRes.status).toBe(200);
    expect(topScorerRes.body.answer).toContain('V. Kohli');
    expect(topScorerRes.body.answer).toContain('11');

    const prevOverRes = await request(app)
      .post(`/api/matches/${testMatchId}/ask`)
      .send({ question: 'How many runs were scored in the previous over?' });
    expect(prevOverRes.status).toBe(200);
    expect(prevOverRes.body.answer).toContain('12');

    const scoreRes = await request(app)
      .post(`/api/matches/${testMatchId}/ask`)
      .send({ question: 'What is the current score?' });
    expect(scoreRes.status).toBe(200);
    expect(scoreRes.body.answer).toContain('18/1');
  });

  it('refuses unsupported questions and insufficient data without hallucinating', async () => {
    const unsupported = await request(app)
      .post(`/api/matches/${testMatchId}/ask`)
      .send({ question: 'What is the weather forecast for tomorrow in London?' });
    expect(unsupported.status).toBe(200);
    expect(unsupported.body.answer).toBe(INSUFFICIENT_DATA_MESSAGE);

    const noData = await request(app)
      .post(`/api/matches/${emptyMatchId}/ask`)
      .send({ question: 'Who is the top scorer?' });
    expect(noData.status).toBe(200);
    expect(noData.body.answer).toBe(INSUFFICIENT_DATA_MESSAGE);
  });

  it('generates 3 grounded innings highlights from stored balls (G2)', async () => {
    const highlights = await generateInningsHighlights(testMatchId, 1);
    expect(highlights).toHaveLength(3);
    expect(highlights[0]).toContain('18/1');
    expect(highlights[1]).toContain('V. Kohli');
    expect(highlights[2]).toContain('2 fours and 1 sixes');
  });
});
