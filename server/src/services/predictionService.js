import { prisma } from '../config/prisma.js';

const BUCKET_INDEX = {
  '0-5': 0,
  '6-10': 1,
  '11+': 2,
};

export function getBucketForRuns(runs) {
  if (runs <= 5) return '0-5';
  if (runs <= 10) return '6-10';
  return '11+';
}

export function calculatePredictionPoints(predictedBucket, actualBucket) {
  if (predictedBucket === actualBucket) return 10;
  const diff = Math.abs(BUCKET_INDEX[predictedBucket] - BUCKET_INDEX[actualBucket]);
  return diff === 1 ? 3 : 0;
}

/**
 * Score all PENDING predictions for a completed over inside a transaction.
 */
export async function scoreOverPredictions(matchId, innings, overNumber) {
  return prisma.$transaction(async (tx) => {
    const pending = await tx.prediction.findMany({
      where: {
        matchId,
        innings,
        over: overNumber,
        status: 'PENDING',
      },
    });

    if (pending.length === 0) {
      return { scoredCount: 0, actualBucket: null, overRuns: 0 };
    }

    const ballsInOver = await tx.ball.findMany({
      where: {
        matchId,
        innings,
        overNumber,
      },
      select: { runs: true, extras: true },
    });

    const overRuns = ballsInOver.reduce((sum, b) => sum + b.runs + b.extras, 0);
    const actualBucket = getBucketForRuns(overRuns);

    for (const pred of pending) {
      const points = calculatePredictionPoints(pred.bucket, actualBucket);
      await tx.prediction.updateMany({
        where: { id: pred.id, status: 'PENDING' },
        data: {
          points,
          status: 'SCORED',
        },
      });
    }

    return {
      scoredCount: pending.length,
      actualBucket,
      overRuns,
    };
  });
}

export async function getMatchLeaderboard(matchId) {
  const rows = await prisma.prediction.groupBy({
    by: ['userId'],
    where: { matchId },
    _sum: { points: true },
    _count: { id: true },
    orderBy: {
      _sum: { points: 'desc' },
    },
    take: 50,
  });

  if (rows.length === 0) return [];

  const users = await prisma.user.findMany({
    where: { id: { in: rows.map((r) => r.userId) } },
    select: { id: true, name: true },
  });
  const userMap = new Map(users.map((u) => [u.id, u.name]));

  return rows.map((r, index) => ({
    rank: index + 1,
    userId: r.userId,
    name: userMap.get(r.userId) || 'Fan',
    points: r._sum.points || 0,
    predictionsCount: r._count.id,
  }));
}
