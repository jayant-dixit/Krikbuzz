import http from 'node:http';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { prisma } from './config/prisma.js';
import { WebSocketHub } from './websocket/wsHub.js';
import { BallSimulator } from './simulator/ballSimulator.js';
import { getMatchLeaderboard, scoreOverPredictions } from './services/predictionService.js';
import { enqueueCommentaryJob } from './workers/commentaryWorker.js';
import { cacheBall, invalidateCache } from './services/cacheService.js';
import { generateInningsHighlights } from './services/askMatchService.js';
import { MAX_OVERS, MAX_WICKETS } from './simulator/cricketEngine.js';

const app = createApp();
const server = http.createServer(app);
const wsHub = new WebSocketHub(server);

const onBallPersisted = async ({ ball, match }) => {
  await cacheBall(ball.matchId, ball);
  await invalidateCache('cache:matches:list', `cache:match:${ball.matchId}:meta`);
  await wsHub.broadcastBall({ ball, match });

  // Async AI commentary & TTS worker (never blocks scoreboard)
  enqueueCommentaryJob({
    ball,
    match,
    wsHub,
    languages: ['en', 'hi', 'hinglish'],
  });

  if (ball.isLegal && match.legalBalls > 0 && match.legalBalls % 6 === 0) {
    try {
      const scored = await scoreOverPredictions(ball.matchId, ball.innings, ball.overNumber);
      if (scored.scoredCount > 0) {
        await invalidateCache(`cache:match:${ball.matchId}:leaderboard`);
        const leaderboard = await getMatchLeaderboard(ball.matchId);
        await wsHub.publishEvent(ball.matchId, {
          type: 'leaderboard_update',
          innings: ball.innings,
          over: ball.overNumber,
          actualBucket: scored.actualBucket,
          overRuns: scored.overRuns,
          leaderboard,
        });
      }
    } catch (err) {
      logger.error('Failed to score over predictions', {
        matchId: ball.matchId,
        over: ball.overNumber,
        error: err.message,
      });
    }
  }

  // G2: Broadcast 3 grounded highlights when an innings ends
  if (match.legalBalls >= MAX_OVERS * 6 || match.wickets >= MAX_WICKETS) {
    try {
      const highlights = await generateInningsHighlights(ball.matchId, ball.innings);
      if (highlights.length > 0) {
        await wsHub.publishEvent(ball.matchId, {
          type: 'innings_summary',
          innings: ball.innings,
          highlights,
        });
      }
    } catch (err) {
      logger.error('Failed to generate innings summary', { error: err.message });
    }
  }
};

const demoSimulator = new BallSimulator({
  matchId: env.demoMatchId,
  intervalMs: env.simulatorIntervalMs,
  onBall: onBallPersisted,
});

app.set('wsHub', wsHub);
app.set('simulateMatchBall', async (matchId) => {
  if (matchId === env.demoMatchId) {
    return demoSimulator.generateAndPersistBall();
  }
  const adHocSimulator = new BallSimulator({ matchId, onBall: onBallPersisted });
  return adHocSimulator.generateAndPersistBall();
});

async function start() {
  try {
    await prisma.$connect();
    logger.info('Connected to PostgreSQL');

    server.listen(env.port, () => {
      logger.info(`Krikbuzz Live server listening on port ${env.port}`, {
        env: env.nodeEnv,
      });
      demoSimulator.start();
    });
  } catch (err) {
    logger.error('Failed to start server', { error: err.message });
    process.exit(1);
  }
}

async function shutdown() {
  logger.info('Shutting down server...');
  await demoSimulator.stop();
  wsHub.close();
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

start();
