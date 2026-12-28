import { WebSocketServer, WebSocket } from 'ws';
import { prisma } from '../config/prisma.js';
import { redisPub, redisSub } from '../config/redis.js';
import { logger } from '../config/logger.js';
import {
  getCachedBallsSince,
  getOrSetCache,
  warmBallCache,
} from '../services/cacheService.js';

const REDIS_CHANNEL = 'krikbuzz:match:events';
const HEARTBEAT_INTERVAL_MS = 30000;
const MAX_BUFFERED_BYTES = 8 * 1024 * 1024; // 8 MB slow-client threshold
const REPLAY_PAUSE_BYTES = 256 * 1024; // Yield event loop during large replays

export class WebSocketHub {
  constructor(server) {
    this.wss = new WebSocketServer({ noServer: true });
    this.matchClients = new Map(); // matchId -> Set<ClientState>
    this.heartbeatTimer = null;
    this.subInitialized = false;

    this.setupUpgrade(server);
    this.setupConnectionHandler();
    this.setupHeartbeat();
    this.setupRedisSub();
  }

  setupUpgrade(server) {
    server.on('upgrade', (req, socket, head) => {
      const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      if (url.pathname !== '/ws') {
        socket.destroy();
        return;
      }

      this.wss.handleUpgrade(req, socket, head, (ws) => {
        this.wss.emit('connection', ws, req, url);
      });
    });
  }

  setupRedisSub() {
    if (this.subInitialized) return;
    this.subInitialized = true;

    redisSub.subscribe(REDIS_CHANNEL).catch((err) => {
      logger.warn('Redis subscribe failed; using local broadcast', { error: err.message });
    });

    redisSub.on('message', (channel, message) => {
      if (channel !== REDIS_CHANNEL) return;
      try {
        const event = JSON.parse(message);
        this.deliverToLocalClients(event.matchId, event);
      } catch (err) {
        logger.error('Failed to parse Redis pub/sub event', { error: err.message });
      }
    });
  }

  setupConnectionHandler() {
    this.wss.on('connection', async (ws, _req, url) => {
      const matchId = url.searchParams.get('matchId') || 'demo';
      const sinceRaw = url.searchParams.get('since');
      const since = sinceRaw !== null && !Number.isNaN(Number(sinceRaw))
        ? Math.max(0, Math.floor(Number(sinceRaw)))
        : 0;

      const clientState = {
        ws,
        matchId,
        isAlive: true,
        replaying: true,
        lastSentSeq: since,
        buffer: [],
      };

      // 1. Subscribe to live events FIRST before querying historical balls
      if (!this.matchClients.has(matchId)) {
        this.matchClients.set(matchId, new Set());
      }
      this.matchClients.get(matchId).add(clientState);

      ws.on('pong', () => {
        clientState.isAlive = true;
      });

      const cleanup = () => {
        const clients = this.matchClients.get(matchId);
        if (clients) {
          clients.delete(clientState);
          if (clients.size === 0) {
            this.matchClients.delete(matchId);
          }
        }
      };

      ws.on('close', cleanup);
      ws.on('error', cleanup);

      try {
        // 2. Fetch historical balls (Redis ZSET first, PostgreSQL fallback)
        let historicalBalls = await getCachedBallsSince(matchId, since);
        if (!historicalBalls) {
          historicalBalls = await prisma.ball.findMany({
            where: {
              matchId,
              seq: { gt: since },
            },
            orderBy: { seq: 'asc' },
          });
          if (since === 0 && historicalBalls.length > 0) {
            await warmBallCache(matchId, historicalBalls);
          }
        }

        const match = await getOrSetCache(`cache:match:${matchId}:meta`, 3, () =>
          prisma.match.findUnique({ where: { id: matchId } })
        );

        // 3. Send historical balls in ascending seq order with backpressure yielding
        for (let i = 0; i < historicalBalls.length; i += 1) {
          const ball = historicalBalls[i];
          if (ws.readyState !== WebSocket.OPEN) break;

          // Yield briefly so TCP socket can flush during large historical replays
          if (ws.bufferedAmount > REPLAY_PAUSE_BYTES) {
            await new Promise((r) => setTimeout(r, 25));
          }

          if (ball.seq > clientState.lastSentSeq) {
            const isLastHistorical = i === historicalBalls.length - 1;
            this.sendJson(
              clientState,
              {
                type: 'ball',
                seq: ball.seq,
                matchId,
                ball,
                ...(isLastHistorical ? { match } : {}),
                replayed: true,
              },
              { isReplay: true }
            );
            clientState.lastSentSeq = ball.seq;
          }
        }

        // 4. Flush buffered live events, deduplicating against lastSentSeq
        clientState.buffer.sort((a, b) => (a.seq ?? 0) - (b.seq ?? 0));
        for (const bufferedEvent of clientState.buffer) {
          if (ws.readyState !== WebSocket.OPEN) break;
          if (bufferedEvent.type === 'ball') {
            if (bufferedEvent.seq > clientState.lastSentSeq) {
              this.sendJson(clientState, bufferedEvent);
              clientState.lastSentSeq = bufferedEvent.seq;
            }
          } else {
            this.sendJson(clientState, bufferedEvent);
          }
        }
        clientState.buffer = [];
        clientState.replaying = false;

        if (ws.readyState === WebSocket.OPEN) {
          this.sendJson(clientState, {
            type: 'sync',
            matchId,
            lastSeq: clientState.lastSentSeq,
            match,
          });
        }
      } catch (err) {
        logger.error('WebSocket replay failed', {
          matchId,
          since,
          error: err.message,
        });
        cleanup();
        if (ws.readyState === WebSocket.OPEN) {
          ws.close(1011, 'Replay error');
        }
      }
    });
  }

  sendJson(clientState, payload, { isReplay = false } = {}) {
    const { ws } = clientState;
    if (ws.readyState !== WebSocket.OPEN) return;

    // Slow-client protection for live traffic (never kill a client mid-replay)
    if (!isReplay && ws.bufferedAmount > MAX_BUFFERED_BYTES) {
      logger.warn('Terminating slow WebSocket client', {
        matchId: clientState.matchId,
        bufferedAmount: ws.bufferedAmount,
      });
      ws.terminate();
      return;
    }

    ws.send(JSON.stringify(payload));
  }

  deliverToLocalClients(matchId, event) {
    const clients = this.matchClients.get(matchId);
    if (!clients) return;

    for (const clientState of clients) {
      if (clientState.ws.readyState !== WebSocket.OPEN) continue;

      if (clientState.replaying) {
        clientState.buffer.push(event);
        continue;
      }

      if (event.type === 'ball') {
        if (event.seq <= clientState.lastSentSeq) {
          continue; // Deduplicate / prevent out-of-order
        }
        this.sendJson(clientState, event);
        clientState.lastSentSeq = event.seq;
      } else {
        this.sendJson(clientState, event);
      }
    }
  }

  async publishEvent(matchId, event) {
    const payload = { ...event, matchId };
    try {
      await redisPub.publish(REDIS_CHANNEL, JSON.stringify(payload));
    } catch (err) {
      logger.warn('Redis publish failed; delivering locally', { error: err.message });
      this.deliverToLocalClients(matchId, payload);
    }
  }

  async broadcastBall({ ball, match }) {
    await this.publishEvent(ball.matchId, {
      type: 'ball',
      seq: ball.seq,
      matchId: ball.matchId,
      ball,
      match,
    });
  }

  setupHeartbeat() {
    this.heartbeatTimer = setInterval(() => {
      for (const clients of this.matchClients.values()) {
        for (const clientState of clients) {
          if (!clientState.isAlive) {
            clientState.ws.terminate();
            continue;
          }
          clientState.isAlive = false;
          if (clientState.ws.readyState === WebSocket.OPEN) {
            clientState.ws.ping();
          }
        }
      }
    }, HEARTBEAT_INTERVAL_MS);
  }

  getClientCount(matchId) {
    if (matchId) {
      return this.matchClients.get(matchId)?.size || 0;
    }
    let total = 0;
    for (const clients of this.matchClients.values()) {
      total += clients.size;
    }
    return total;
  }

  close() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    this.wss.close();
  }
}
