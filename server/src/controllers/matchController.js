import { prisma } from '../config/prisma.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  getCachedBallsSince,
  getOrSetCache,
  warmBallCache,
} from '../services/cacheService.js';

export async function listMatches(_req, res, next) {
  try {
    const matches = await getOrSetCache('cache:matches:list', 5, () =>
      prisma.match.findMany({
        orderBy: { createdAt: 'desc' },
      })
    );
    res.status(200).json({ matches });
  } catch (err) {
    next(err);
  }
}

export async function getMatchBalls(req, res, next) {
  try {
    const { id } = req.params;
    const sinceParam = req.query.since;
    const since = sinceParam !== undefined ? Number(sinceParam) : 0;

    if (Number.isNaN(since) || since < 0 || !Number.isInteger(since)) {
      throw new AppError('Query parameter "since" must be a non-negative integer', 400);
    }

    const match = await getOrSetCache(`cache:match:${id}:meta`, 3, () =>
      prisma.match.findUnique({ where: { id } })
    );
    if (!match) {
      throw new AppError(`Match "${id}" not found`, 404);
    }

    let balls = await getCachedBallsSince(id, since);
    if (!balls) {
      balls = await prisma.ball.findMany({
        where: {
          matchId: id,
          seq: { gt: since },
        },
        orderBy: { seq: 'asc' },
      });
      if (since === 0 && balls.length > 0) {
        await warmBallCache(id, balls);
      }
    }

    res.status(200).json({ balls });
  } catch (err) {
    next(err);
  }
}

export async function simulateNextBall(req, res, next) {
  try {
    const { id } = req.params;
    const match = await prisma.match.findUnique({ where: { id } });
    if (!match) {
      throw new AppError(`Match "${id}" not found`, 404);
    }

    const simulatorFactory = req.app.get('simulateMatchBall');
    if (!simulatorFactory) {
      throw new AppError('Simulator is not initialized', 503);
    }

    const result = await simulatorFactory(id);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}
