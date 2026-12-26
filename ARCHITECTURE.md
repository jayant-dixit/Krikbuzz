# Architecture — Krikbuzz Live

## System Architecture Overview

```text
React Frontend (Vite + Tailwind + Zustand + Native WebSocket)
        │
        │ REST APIs + WebSocket (/ws?matchId=<id>&since=<seq>)
        ▼
Express Backend (Modular Monolith)
 ├── Auth Module (JWT + bcrypt + RBAC)
 ├── Match Module (Scoreboard & Ball Retrieval)
 ├── Ball Simulator (Single Leader via Redis NX PX Lock, 3s cadence)
 ├── WebSocket Hub (Subscriptions, Replay, Heartbeats, Slow-Client Guard)
 ├── Prediction Module (Transactional Scoring)
 ├── Chat Module (Redis Rate Limit + AI/Fallback Moderation)
 ├── AI Commentary Worker (Async Gemini + Deterministic Fallback)
 ├── Voice Commentary Worker (Async Gemini TTS + Cloudinary/Local Storage)
 └── Ask the Match (PostgreSQL Grounded Facts + Gemini Formatter)
        │
        ├──► PostgreSQL (Source of Truth via Prisma)
        └──► Redis (Caching, Rate Limiting, Pub/Sub, Leader Lock)
```

---

## WebSocket Delivery & Reconnection Replay Algorithm

To guarantee zero missed deliveries and zero duplicates during network drops:

1. Client connects to `/ws?matchId=<id>&since=<lastSeq>`.
2. Server registers the socket in `matchClients[matchId]` **immediately** with `replaying = true` and `buffer = []` before querying PostgreSQL.
3. Any live ball published during replay is pushed into `clientState.buffer`.
4. Server queries `Ball` rows from PostgreSQL where `matchId = id AND seq > since` ordered by `seq ASC`.
5. Server sends all historical balls in ascending `seq` order, updating `lastSentSeq`.
6. Server sorts and flushes `clientState.buffer`, discarding any event with `seq <= lastSentSeq` (deduplication), then sets `replaying = false`.
7. Live delivery continues, ignoring any frame with `seq <= lastSentSeq`.
8. Heartbeats (`ping`/`pong` every 30s) and `ws.bufferedAmount > 1MB` slow-client termination prevent memory leaks.

---

## Database Entity Relationships

- `User` 1──N `Prediction` (`@@unique([userId, matchId, innings, over])`)
- `User` 1──N `ChatMessage`
- `Match` 1──N `Ball` (`@@unique([matchId, seq])`)
- `Match` 1──N `Prediction`
- `Match` 1──N `ChatMessage`
- `Match` 1──N `Commentary` (`@@unique([matchId, ballSeq, language])`)

---

## Redis Usage

1. **Leader Election**: `SET sim:leader:<matchId> <instanceId> NX PX 10000` ensures only one simulator instance generates balls for a match.
2. **Pub/Sub**: `krikbuzz:match:events` channel fans out `ball`, `chat`, `leaderboard_update`, and `commentary_ready` events across backend instances.
3. **High-Throughput Caching (30,000+ Requests)**:
   - **Redis ZSET Ball Cache** (`cache:match:<id>:balls`, scored by `seq`): Serves `GET /api/matches/:id/balls?since=<seq>` and WebSocket reconnect replay in `O(log N + M)` sub-millisecond time without hitting PostgreSQL.
   - **Cache-Aside + Singleflight Coalescing**: `cache:matches:list`, `cache:match:<id>:meta`, `cache:match:<id>:leaderboard`, and `cache:match:<id>:chat` coalesce concurrent cache-miss bursts into a single PostgreSQL query to prevent cache stampedes, with immediate invalidation on writes.
4. **Rate Limiting**: `INCR` + `EXPIRE 10` on `ratelimit:chat:<userId>` enforces max 5 chat messages per 10 seconds (HTTP 429).

---

## AI & Voice Commentary Pipelines

1. **Persist-First Rule**: `Ball` is committed to PostgreSQL and broadcast to WebSocket clients before `enqueueCommentaryJob()` is scheduled via `setImmediate`.
2. **Single-Asset Reuse**: `Commentary` has a unique constraint on `(matchId, ballSeq, language)` so audio is generated once per ball/language and shared across all connected fans.
3. **Grounded Ask the Match**: `askMatchService.js` computes all numbers (total runs, wickets, overs, CRR, top scorer, previous over runs) directly in PostgreSQL/Node.js. Unsupported or empty-data queries return `"I don't have enough match data to answer that question accurately."`.

---

## Scaling to 100,000 Fans

- **Horizontal WebSocket Tier**: Multiple stateless Node.js instances behind a load balancer, coordinated by Redis Pub/Sub.
- **Read Replicas & Caching**: Cache `GET /api/matches` and `GET /api/matches/:id/leaderboard` in Redis (short TTL) and route historical ball queries to PostgreSQL read replicas.
- **CDN for Audio**: Serve generated TTS audio from Cloudinary/S3 + CDN so audio streaming never hits backend Node.js processes.

---

## Security & Trade-offs

- **Modular Monolith vs Microservices**: Chosen to avoid distributed-transaction complexity while keeping modules cleanly separated and workers asynchronous.
- **Security**: `bcrypt` (10 rounds), JWT Bearer auth, server-side RBAC (`requireRole('admin')`), Zod validation on all inputs, Helmet security headers, and `.env` excluded from Git.
