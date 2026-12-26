import { redis } from '../config/redis.js';
import { logger } from '../config/logger.js';

const inflight = new Map();
const MAX_CACHED_BALLS = 300;

/**
 * Cache-aside helper with in-flight singleflight coalescing to prevent
 * cache stampedes under 30,000+ concurrent requests.
 */
export async function getOrSetCache(key, ttlSeconds, fetcher) {
  try {
    const cached = await redis.get(key);
    if (cached !== null) {
      return JSON.parse(cached);
    }
  } catch (err) {
    logger.warn('Redis cache read failed', { key, error: err.message });
  }

  if (inflight.has(key)) {
    return inflight.get(key);
  }

  const promise = (async () => {
    try {
      const fresh = await fetcher();
      try {
        await redis.set(key, JSON.stringify(fresh), 'EX', ttlSeconds);
      } catch (err) {
        logger.warn('Redis cache write failed', { key, error: err.message });
      }
      return fresh;
    } finally {
      inflight.delete(key);
    }
  })();

  inflight.set(key, promise);
  return promise;
}

export async function invalidateCache(...keys) {
  if (keys.length === 0) return;
  try {
    await redis.del(...keys);
  } catch (err) {
    logger.warn('Redis cache invalidation failed', { keys, error: err.message });
  }
}

/**
 * Append a persisted ball to the Redis ZSET (scored by seq) for O(log N + M)
 * sub-millisecond replay & /balls?since= reads.
 */
export async function cacheBall(matchId, ball) {
  const key = `cache:match:${matchId}:balls`;
  try {
    await redis.zadd(key, ball.seq, JSON.stringify(ball));
    const count = await redis.zcard(key);
    if (count > MAX_CACHED_BALLS) {
      await redis.zremrangebyrank(key, 0, count - MAX_CACHED_BALLS - 1);
    }
  } catch (err) {
    logger.warn('Redis ZSET ball cache write failed', { matchId, error: err.message });
  }
}

export async function getCachedBallsSince(matchId, since) {
  const key = `cache:match:${matchId}:balls`;
  try {
    const count = await redis.zcard(key);
    if (count === 0) return null;

    // Ensure requested `since` is covered by the cached window
    const minEntry = await redis.zrange(key, 0, 0, 'WITHSCORES');
    const minSeq = minEntry.length >= 2 ? Number(minEntry[1]) : 0;
    if (since > 0 && since < minSeq - 1) {
      return null; // Caller needs older balls from PostgreSQL
    }
    if (since === 0 && minSeq > 1) {
      return null; // Cache window truncated older balls; read full history from PostgreSQL
    }

    const raw = await redis.zrangebyscore(key, `(${since}`, '+inf');
    return raw.map((item) => JSON.parse(item));
  } catch (err) {
    logger.warn('Redis ZSET ball cache read failed', { matchId, error: err.message });
    return null;
  }
}

export async function warmBallCache(matchId, balls) {
  if (!balls || balls.length === 0) return;
  const key = `cache:match:${matchId}:balls`;
  try {
    const recent = balls.slice(-MAX_CACHED_BALLS);
    const args = [];
    for (const ball of recent) {
      args.push(ball.seq, JSON.stringify(ball));
    }
    if (args.length > 0) {
      await redis.zadd(key, ...args);
    }
  } catch (err) {
    logger.warn('Redis ZSET warm failed', { matchId, error: err.message });
  }
}
