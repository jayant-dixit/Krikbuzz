import crypto from 'node:crypto';
import { prisma } from '../config/prisma.js';
import { redis } from '../config/redis.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import {
  buildShortCommentary,
  generateDeliveryOutcome,
  MAX_OVERS,
  MAX_WICKETS,
  pickPlayers,
} from './cricketEngine.js';

const INSTANCE_ID = crypto.randomUUID();
const LOCK_TTL_MS = 10000;

export class BallSimulator {
  constructor({ matchId = env.demoMatchId, intervalMs = env.simulatorIntervalMs, onBall } = {}) {
    this.matchId = matchId;
    this.intervalMs = intervalMs;
    this.onBall = onBall;
    this.timer = null;
    this.isRunning = false;
  }

  async acquireLeaderLock() {
    const key = `sim:leader:${this.matchId}`;
    try {
      const current = await redis.get(key);
      if (current === INSTANCE_ID) {
        await redis.pexpire(key, LOCK_TTL_MS);
        return true;
      }
      const acquired = await redis.set(key, INSTANCE_ID, 'PX', LOCK_TTL_MS, 'NX');
      return acquired === 'OK';
    } catch (err) {
      logger.warn('Redis leader lock fallback to local mode', { error: err.message });
      return true;
    }
  }

  async releaseLeaderLock() {
    const key = `sim:leader:${this.matchId}`;
    try {
      const current = await redis.get(key);
      if (current === INSTANCE_ID) {
        await redis.del(key);
      }
    } catch {
      // Ignore cleanup errors on shutdown
    }
  }

  /**
   * Persist next ball atomically in PostgreSQL before broadcasting.
   */
  async generateAndPersistBall(customOutcome = null) {
    const result = await prisma.$transaction(async (tx) => {
      let match = await tx.match.findUnique({ where: { id: this.matchId } });
      if (!match) {
        throw new Error(`Match "${this.matchId}" not found`);
      }

      // Loop innings/match indefinitely for continuous demo match
      const inningsEnded =
        match.legalBalls >= MAX_OVERS * 6 || match.wickets >= MAX_WICKETS;

      if (inningsEnded) {
        if (match.currentInnings === 1) {
          match = await tx.match.update({
            where: { id: this.matchId },
            data: {
              currentInnings: 2,
              totalRuns: 0,
              wickets: 0,
              legalBalls: 0,
              currentOver: 0,
              status: 'LIVE',
            },
          });
        } else {
          // Start a fresh match cycle while keeping Ball.seq monotonic
          match = await tx.match.update({
            where: { id: this.matchId },
            data: {
              currentInnings: 1,
              totalRuns: 0,
              wickets: 0,
              legalBalls: 0,
              currentOver: 0,
              status: 'LIVE',
            },
          });
        }
      }

      const lastBall = await tx.ball.findFirst({
        where: { matchId: this.matchId },
        orderBy: { seq: 'desc' },
        select: { seq: true },
      });

      const nextSeq = (lastBall?.seq ?? 0) + 1;
      const outcome = customOutcome || generateDeliveryOutcome();
      const nextLegalBalls = outcome.isLegal ? match.legalBalls + 1 : match.legalBalls;
      const overNumber = Math.floor(match.legalBalls / 6);
      const ballNumber = (match.legalBalls % 6) + (outcome.isLegal ? 1 : 0);
      const { batter, bowler } = pickPlayers(match.legalBalls, match.wickets);

      const totalBallRuns = outcome.runs + outcome.extras;
      const nextTotalRuns = match.totalRuns + totalBallRuns;
      const nextWickets = outcome.wicket ? Math.min(match.wickets + 1, MAX_WICKETS) : match.wickets;
      const nextCurrentOver = Math.floor(nextLegalBalls / 6);

      const commentary = buildShortCommentary({
        ...outcome,
        batter,
        bowler,
      });

      const ball = await tx.ball.create({
        data: {
          matchId: this.matchId,
          seq: nextSeq,
          innings: match.currentInnings,
          overNumber,
          ballNumber,
          batter,
          bowler,
          runs: outcome.runs,
          extras: outcome.extras,
          extraType: outcome.extraType,
          isLegal: outcome.isLegal,
          wicket: outcome.wicket,
          commentary,
        },
      });

      const updatedMatch = await tx.match.update({
        where: { id: this.matchId },
        data: {
          totalRuns: nextTotalRuns,
          wickets: nextWickets,
          legalBalls: nextLegalBalls,
          currentOver: nextCurrentOver,
          status: 'LIVE',
        },
      });

      return { ball, match: updatedMatch };
    });

    if (this.onBall) {
      await this.onBall(result);
    }

    return result;
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;

    const tick = async () => {
      if (!this.isRunning) return;
      try {
        const isLeader = await this.acquireLeaderLock();
        if (isLeader) {
          await this.generateAndPersistBall();
        }
      } catch (err) {
        logger.error('Simulator tick failed', {
          matchId: this.matchId,
          error: err.message,
        });
      } finally {
        if (this.isRunning) {
          this.timer = setTimeout(tick, this.intervalMs);
        }
      }
    };

    this.timer = setTimeout(tick, this.intervalMs);
    logger.info('Ball simulator started', {
      matchId: this.matchId,
      intervalMs: this.intervalMs,
      instanceId: INSTANCE_ID,
    });
  }

  async stop() {
    this.isRunning = false;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    await this.releaseLeaderLock();
  }
}
