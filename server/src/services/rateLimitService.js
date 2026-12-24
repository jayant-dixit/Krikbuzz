import { redis } from '../config/redis.js';
import { logger } from '../config/logger.js';

const memoryWindow = new Map();

/**
 * Sliding/fixed-window Redis rate limiter.
 * Returns { allowed: boolean, remaining: number, retryAfterSec: number }.
 */
export async function checkRateLimit(key, maxRequests, windowSeconds) {
  try {
    const count = await redis.incr(key);
    if (count === 1) {
      await redis.expire(key, windowSeconds);
    }
    const ttl = await redis.ttl(key);
    return {
      allowed: count <= maxRequests,
      remaining: Math.max(0, maxRequests - count),
      retryAfterSec: ttl > 0 ? ttl : windowSeconds,
    };
  } catch (err) {
    logger.warn('Redis rate limit fallback to in-memory', { error: err.message });
    const now = Date.now();
    const windowMs = windowSeconds * 1000;
    const entry = memoryWindow.get(key) || { count: 0, resetAt: now + windowMs };
    if (now > entry.resetAt) {
      entry.count = 0;
      entry.resetAt = now + windowMs;
    }
    entry.count += 1;
    memoryWindow.set(key, entry);
    return {
      allowed: entry.count <= maxRequests,
      remaining: Math.max(0, maxRequests - entry.count),
      retryAfterSec: Math.ceil((entry.resetAt - now) / 1000),
    };
  }
}
