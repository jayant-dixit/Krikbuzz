# Krikbuzz Live

**Every Ball. Every Moment. Live.**

Krikbuzz Live is a mobile-first, AI-powered real-time cricket match centre built with React, Node.js, Express, native WebSockets (`ws`), PostgreSQL (Prisma), Redis, and Google Gemini.

---

## Features

- **Live Cricket Scoreboard & Ball-by-Ball Feed** (always-live `demo` match, no external cricket API dependency)
- **Sequence-Based WebSocket Replay** (reconnect without missing a single delivery)
- **Over Predictions & Live Leaderboard** (0–5, 6–10, 11+ run buckets, transactional scoring)
- **Moderated Fan Chat** (Redis rate limiting + AI/fallback moderation)
- **AI Text & Voice Commentary** (asynchronous Gemini + Gemini TTS pipeline)
- **Ask the Match** (grounded match Q&A backed by PostgreSQL facts)

---

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS, React Router, Zustand, Lucide React, Native WebSocket
- **Backend:** Node.js, Express, `ws`, JWT, bcrypt, Zod
- **Database & Cache:** PostgreSQL, Prisma ORM, Redis (`ioredis`)
- **AI & Media:** Google Gemini, Gemini TTS, Cloudinary / S3-compatible storage
- **Testing:** Vitest, Supertest, Node.js WebSocket clients

---

## Installation & Local Setup (Windows PowerShell)

### 1. Clone and Configure Environment

```powershell
copy .env.example server\.env
```

Update `server\.env` with your PostgreSQL, Redis, JWT, and Gemini credentials.

### 2. Install Dependencies

```powershell
cd server
npm install
cd ..\client
npm install
```

### 3. Database Migration & Seed

```powershell
cd ..\server
npx prisma migrate dev --name init
npm run seed
```

### 4. Run Backend & Frontend

```powershell
# Terminal 1 (Backend)
cd server
npm run dev

# Terminal 2 (Frontend)
cd client
npm run dev
```

---

## Demo Test Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| Fan | `fan@example.com` | `password123` |
| Admin | `admin@example.com` | `admin12345` |

---

## API Endpoints (Day 1 Foundation)

- `GET /api/health` — Health check (`{ "status": "ok" }`)
- `POST /api/auth/signup` — Register a `fan` account
- `POST /api/auth/login` — Authenticate and receive JWT Bearer token
- `GET /api/matches` — List matches
- `GET /api/matches/:id/balls?since=<seq>` — Retrieve balls after `seq` in ascending order

---

## Testing

```powershell
cd server
npm test
```

---

## Feature Completion Status

- [x] Day 1: Backend foundation, PostgreSQL + Prisma schema, migrations, JWT auth, RBAC, seed, API tests
- [ ] Day 2: Ball simulator, leader election, native WebSocket `/ws`, reconnect replay, frontend live scoreboard
- [ ] Day 3: Over predictions, leaderboard, moderated fan chat, Redis rate limiting
- [ ] Day 4: Async AI text commentary, Gemini TTS voice commentary, grounded Ask the Match
- [ ] Day 5: Polished responsive UI, 50-client WS load test, full test suite, public deployment

---

## AI Usage Log

*To be populated as AI modules are implemented on Day 3 & Day 4.*

## Known Limitations

- Day 1 establishes the backend API, database schema, and client skeleton; realtime WebSocket, predictions, chat, and AI workers are scheduled for Days 2–4.
