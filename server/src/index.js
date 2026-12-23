import http from 'node:http';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { prisma } from './config/prisma.js';

const app = createApp();
const server = http.createServer(app);

async function start() {
  try {
    await prisma.$connect();
    logger.info('Connected to PostgreSQL');

    server.listen(env.port, () => {
      logger.info(`Krikbuzz Live server listening on port ${env.port}`, {
        env: env.nodeEnv,
      });
    });
  } catch (err) {
    logger.error('Failed to start server', { error: err.message });
    process.exit(1);
  }
}

start();
