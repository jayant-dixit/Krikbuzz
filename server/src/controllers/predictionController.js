import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { AppError } from '../middleware/errorHandler.js';
import { getMatchLeaderboard } from '../services/predictionService.js';
import { getOrSetCache } from '../services/cacheService.js';

export const createPredictionSchema = z.object({
  innings: z.number().int().min(1).max(2),
  over: z.number().int().min(0).max(50),
  bucket: z.enum(['0-5', '6-10', '11+']),
});

export async function createPrediction(req, res, next) {
  try {
    const { id: matchId } = req.params;
    const { innings, over, bucket } = req.body;
    const userId = req.user.id;

    const match = await prisma.match.findUnique({ where: { id: matchId } });
    if (!match) {
      throw new AppError(`Match "${matchId}" not found`, 404);
    }

    // Lock prediction once the over has begun
    const overAlreadyStarted =
      innings < match.currentInnings ||
      (innings === match.currentInnings && match.legalBalls > over * 6);

    if (overAlreadyStarted) {
      throw new AppError(`Predictions for innings ${innings}, over ${over} are locked`, 409);
    }

    const existing = await prisma.prediction.findUnique({
      where: {
        userId_matchId_innings_over: {
          userId,
          matchId,
          innings,
          over,
        },
      },
    });

    if (existing) {
      throw new AppError('You have already submitted a prediction for this over', 409);
    }

    const prediction = await prisma.prediction.create({
      data: {
        userId,
        matchId,
        innings,
        over,
        bucket,
        points: 0,
        status: 'PENDING',
      },
    });

    res.status(201).json({ prediction });
  } catch (err) {
    if (err.code === 'P2002') {
      return next(new AppError('You have already submitted a prediction for this over', 409));
    }
    return next(err);
  }
}

export async function getLeaderboard(req, res, next) {
  try {
    const { id: matchId } = req.params;
    const match = await prisma.match.findUnique({ where: { id: matchId } });
    if (!match) {
      throw new AppError(`Match "${matchId}" not found`, 404);
    }

    const leaderboard = await getOrSetCache(
      `cache:match:${matchId}:leaderboard`,
      10,
      () => getMatchLeaderboard(matchId)
    );
    res.status(200).json({ leaderboard });
  } catch (err) {
    next(err);
  }
}
