import { describe, it, expect, afterAll } from 'vitest';
import { redis } from '../src/config/redis.js';
import {
  cacheBall,
  getCachedBallsSince,
  getOrSetCache,
  invalidateCache,
  warmBallCache,
} from '../src/services/cacheService.js';

describe('Redis High-Throughput Cache & ZSET Ball Replay', () => {
  const testKey = `test:cache:${Date.now()}`;
  const testMatchId = `test-cache-match-${Date.now()}`;

  afterAll(async () => {
    await redis.del(testKey, `cache:match:${testMatchId}:balls`);
  });

  it('coalesces concurrent cache misses with singleflight (prevents stampede)', async () => {
    await invalidateCache(testKey);
    let dbCalls = 0;

    const fetcher = async () => {
      dbCalls += 1;
      await new Promise((r) => setTimeout(r, 30));
      return { ok: true, count: 42 };
    };

    const results = await Promise.all(
      Array.from({ length: 100 }, () => getOrSetCache(testKey, 10, fetcher))
    );

    expect(dbCalls).toBe(1);
    expect(results.every((r) => r.count === 42)).toBe(true);

    // Subsequent call hits Redis directly
    const hit = await getOrSetCache(testKey, 10, fetcher);
    expect(dbCalls).toBe(1);
    expect(hit.count).toBe(42);
  });

  it('caches and queries balls by seq range in Redis ZSET', async () => {
    await warmBallCache(testMatchId, [
      { seq: 1, runs: 0 },
      { seq: 2, runs: 4 },
    ]);
    await cacheBall(testMatchId, { seq: 3, runs: 6 });

    const all = await getCachedBallsSince(testMatchId, 0);
    expect(all.map((b) => b.seq)).toEqual([1, 2, 3]);

    const since1 = await getCachedBallsSince(testMatchId, 1);
    expect(since1.map((b) => b.seq)).toEqual([2, 3]);
  });
});
