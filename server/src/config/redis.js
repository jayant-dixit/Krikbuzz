import Redis from 'ioredis';
import { env } from './env.js';
import { logger } from './logger.js';

function createRedisClient(name) {
  const client = new Redis(env.redisUrl, {
    maxRetriesPerRequest: 3,
    enableReadyCheck: name !== 'sub',
    retryStrategy(times) {
      return Math.min(times * 200, 3000);
    },
  });

  client.on('connect', () => {
    logger.info(`Redis (${name}) connected`);
  });

  client.on('error', (err) => {
    logger.warn(`Redis (${name}) error`, { error: err.message });
  });

  return client;
}

export const redis = createRedisClient('main');
export const redisPub = createRedisClient('pub');
export const redisSub = createRedisClient('sub');
