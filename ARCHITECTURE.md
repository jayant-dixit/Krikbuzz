# Architecture — Krikbuzz Live

## System Architecture Overview

```text
React Frontend (Vite + Zustand + Native WebSocket)
        │
        │ REST APIs + WebSocket (/ws?matchId=<id>&since=<seq>)
        ▼
Express Backend (Modular Monolith)
 ├── Auth Module (JWT + bcrypt + RBAC)
 ├── Match Module (Scoreboard & Ball Retrieval)
 ├── Ball Simulator (Single Leader, 3s cadence)
 ├── WebSocket Hub (Subscriptions, Replay, Heartbeats)
 ├── Prediction Module (Transactional Scoring)
 ├── Chat Module (Redis Rate Limit + Moderation)
 ├── AI Commentary Worker (Async Gemini)
 ├── Voice Commentary Worker (Async Gemini TTS + Storage)
 └── Ask the Match (PostgreSQL Grounded Q&A)
        │
        ├──► PostgreSQL (Source of Truth via Prisma)
        └──► Redis (Caching, Rate Limiting, Pub/Sub, Leader Lock)
```

---

## Core Architecture Rules

1. **Scoreboard never waits for AI**: Balls are persisted and broadcast immediately; AI commentary and TTS run asynchronously in background workers.
2. **Persist before broadcast**: Every ball is committed to PostgreSQL before being published to WebSocket clients.
3. **Monotonic sequences**: Every ball has a unique `(matchId, seq)` constraint with strictly increasing `seq`.
4. **PostgreSQL as source of truth**: Reconnect replay queries `Ball` rows where `seq > since` ordered ascending.
5. **Single simulator leader**: Redis lock ensures only one backend instance generates deliveries for a match.

---

## Database Entity Relationships

- `User` 1──N `Prediction`
- `User` 1──N `ChatMessage`
- `Match` 1──N `Ball` (`@@unique([matchId, seq])`)
- `Match` 1──N `Prediction` (`@@unique([userId, matchId, innings, over])`)
- `Match` 1──N `ChatMessage`
- `Match` 1──N `Commentary` (`@@unique([matchId, ballSeq, language])`)

---

## Security Decisions

- Passwords hashed with `bcrypt` (10 salt rounds); `passwordHash` is never returned in API responses.
- Public signup always assigns role `fan`; `admin` routes are protected by server-side `requireRole('admin')`.
- All request payloads and query params are validated via Zod schemas.
- Secrets are loaded strictly from environment variables and excluded via `.gitignore`.
