import http from 'node:http';
import WebSocket from '../server/node_modules/ws/wrapper.mjs';
import { createApp } from '../server/src/app.js';
import { prisma } from '../server/src/config/prisma.js';
import { WebSocketHub } from '../server/src/websocket/wsHub.js';
import { BallSimulator } from '../server/src/simulator/ballSimulator.js';

const CLIENT_COUNT = 50;
const BALLS_TO_BROADCAST = 3;

async function runLoadTest() {
  await prisma.$connect();

  const app = createApp();
  const server = http.createServer(app);
  const wsHub = new WebSocketHub(server);
  const simulator = new BallSimulator({
    matchId: 'demo',
    onBall: async ({ ball, match }) => {
      await wsHub.publishEvent(ball.matchId, {
        type: 'ball',
        seq: ball.seq,
        matchId: ball.matchId,
        ball,
        match,
        _sentAt: Date.now(),
      });
    },
  });

  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();

  const latestBall = await prisma.ball.findFirst({
    where: { matchId: 'demo' },
    orderBy: { seq: 'desc' },
    select: { seq: true },
  });
  const startSeq = latestBall?.seq ?? 0;

  const clientRecords = Array.from({ length: CLIENT_COUNT }, () => ({
    seqs: [],
    latencies: [],
  }));

  const clients = await Promise.all(
    clientRecords.map(
      (record) =>
        new Promise((resolve, reject) => {
          const ws = new WebSocket(`ws://127.0.0.1:${port}/ws?matchId=demo&since=${startSeq}`);
          ws.on('message', (raw) => {
            const msg = JSON.parse(raw.toString());
            if (msg.type === 'ball') {
              record.seqs.push(msg.seq);
              if (msg._sentAt) {
                record.latencies.push(Date.now() - msg._sentAt);
              }
            }
            if (msg.type === 'sync') {
              resolve(ws);
            }
          });
          ws.on('error', reject);
        })
    )
  );

  const expectedSeqs = [];
  for (let i = 0; i < BALLS_TO_BROADCAST; i += 1) {
    const { ball } = await simulator.generateAndPersistBall();
    expectedSeqs.push(ball.seq);
  }

  // Wait up to 3 seconds for all 50 clients to receive all balls
  const deadline = Date.now() + 3000;
  while (Date.now() < deadline) {
    const allDone = clientRecords.every((r) => r.seqs.length >= BALLS_TO_BROADCAST);
    if (allDone) break;
    await new Promise((r) => setTimeout(r, 50));
  }

  let failures = 0;
  let maxLatency = 0;

  clientRecords.forEach((record, idx) => {
    const matches =
      record.seqs.length === expectedSeqs.length &&
      record.seqs.every((s, i) => s === expectedSeqs[i]);
    if (!matches) {
      failures += 1;
      console.error(`Client ${idx} mismatch:`, record.seqs, 'expected:', expectedSeqs);
    }
    for (const lat of record.latencies) {
      if (lat > maxLatency) maxLatency = lat;
    }
  });

  clients.forEach((ws) => ws.close());
  wsHub.close();
  await new Promise((resolve) => server.close(resolve));
  await prisma.$disconnect();

  console.log(
    JSON.stringify({
      clients: CLIENT_COUNT,
      ballsBroadcast: BALLS_TO_BROADCAST,
      failures,
      maxLatencyMs: maxLatency,
      passed: failures === 0 && maxLatency < 1000,
    })
  );

  if (failures > 0 || maxLatency >= 1000) {
    process.exit(1);
  }
  process.exit(0);
}

runLoadTest().catch((err) => {
  console.error('Load test failed:', err);
  process.exit(1);
});
