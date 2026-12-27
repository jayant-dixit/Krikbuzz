# Krikbuzz Live

**Every Ball. Every Moment. Live.**

Krikbuzz Live is a mobile-first, AI-powered real-time cricket match centre built with React, Node.js, Express, native WebSockets (`ws`), PostgreSQL (Prisma), Redis, and Google Gemini.

---

## Features

- **Live Cricket Scoreboard & Ball-by-Ball Feed**: Always-live `demo` match simulator running every 3 seconds with full cricket scoring rules (dots, 1–6 runs, wickets, wides, no-balls, byes, leg byes, overs, CRR) and zero third-party cricket API dependency.
- **Sequence-Based WebSocket Replay**: Subscribe-first + buffered PostgreSQL replay algorithm at `/ws?matchId=<id>&since=<seq>` so fans reconnect without missing a single delivery.
- **Over Predictions & Live Leaderboard**: Predict `0-5`, `6-10`, or `11+` runs per innings/over, locked when the over begins, scored transactionally (10 pts exact, 3 pts adjacent, 0 pts wrong).
- **Moderated Fan Chat**: Realtime chat with Redis rate limiting (5 messages / 10 seconds -> HTTP 429) and AI/deterministic moderation (abusive content rejected with HTTP 422 without storing or broadcasting).
- **AI Text & Voice Commentary**: Asynchronous background worker generates English, Hindi, and Hinglish commentary plus Gemini TTS audio (one shared asset per ball/language), never blocking the scoreboard.
- **Ask the Match (Voice + Text)**: PostgreSQL-grounded match Q&A with strict anti-hallucination refusal when data is unavailable, plus browser `SpeechRecognition` mic input and `speechSynthesis` voice output.
- **AI Innings Summary (G2)**: Generates 3 grounded highlights from stored `Ball` rows when an innings ends.
- **PWA Offline Scorecard & Wicket Push Alerts (Bonus)**: Installable PWA (`manifest.webmanifest` + `sw.js`) with offline scoreboard persistence and browser `Notification` alerts on live wickets.
- **Admin Match Controls**: Role-gated `POST /api/matches/:id/simulate` endpoint and UI controls.

---

## Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS v4, Zustand, Lucide React, Native WebSocket
- **Backend**: Node.js, Express, `ws`, JWT (`jsonwebtoken`), `bcrypt`, Zod
- **Database & Cache**: PostgreSQL, Prisma ORM, Redis (`ioredis`)
- **AI & Storage**: Google Gemini (`gemini-2.5-flash`), Gemini TTS (`gemini-2.5-flash-preview-tts`), Cloudinary (with local `/uploads/audio/` fallback)
- **Testing**: Vitest, Supertest, Node.js `ws` 50-client load test

---

## Installation & Local Setup (Windows PowerShell)

### 1. Configure Environment

```powershell
copy .env.example server\.env
```

Edit `server\.env` with your PostgreSQL, Redis, JWT, and optional Gemini/Cloudinary credentials.

### 2. Start PostgreSQL & Redis (Docker)

```powershell
docker compose up -d
```

### 3. Install Dependencies & Run Migrations

```powershell
cd server
npm install
npx prisma migrate dev --name init
npm run seed

cd ..\client
npm install
```

### 4. Run Development Servers

```powershell
# Terminal 1 (Backend on :5000)
cd server
npm run dev

# Terminal 2 (Frontend on :5173)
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

## API Endpoints

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health check (`{ "status": "ok" }`) |
| `POST` | `/api/auth/signup` | Public | Register fan account, returns `{ token, user }` |
| `POST` | `/api/auth/login` | Public | Authenticate user, returns `{ token, user }` |
| `GET` | `/api/matches` | Public | List matches |
| `GET` | `/api/matches/:id/balls?since=<seq>` | Public | Fetch balls with `seq > since` ascending |
| `POST` | `/api/matches/:id/predictions` | Bearer | Submit over prediction (`0-5`, `6-10`, `11+`) |
| `GET` | `/api/matches/:id/leaderboard` | Public | Fetch match prediction leaderboard |
| `GET` | `/api/matches/:id/chat` | Public | Fetch recent approved chat messages |
| `POST` | `/api/matches/:id/chat` | Bearer | Post chat message (429 rate limit, 422 moderation) |
| `POST` | `/api/matches/:id/ask` | Public | Grounded match Q&A (`{ question }` -> `{ answer }`) |
| `POST` | `/api/matches/:id/simulate` | Admin | Trigger immediate simulated delivery |

## WebSocket Contract

- **Endpoint**: `ws://<host>/ws?matchId=<id>&since=<seq>`
- **Ball Event**:
  ```json
  { "type": "ball", "seq": 1, "matchId": "demo", "ball": { ... }, "match": { ... } }
  ```
- **Other Events**: `sync`, `chat`, `leaderboard_update`, `commentary_ready`.

---

## Testing

```powershell
# Run all Vitest integration & unit tests
cd server
npm test

# Run 50-client WebSocket load test
cd server
node ..\tests\ws-load-test.js

# Build production frontend
cd ..\client
npm run build
```

---

## Deployment

- **Frontend (Vercel)**: Deploy `client/` with `VITE_API_URL` and `VITE_WS_URL` environment variables (`client/vercel.json` handles SPA routing).
- **Backend (Railway)**: Deploy `server/` using `server/railway.json` (`npx prisma migrate deploy && npm run seed && npm start`), attached to Railway PostgreSQL and Railway Redis.
- **Live Deployment URL**: *Pending deployment to Railway + Vercel (local Docker/dev verified; configure `GEMINI_API_KEY` and cloud env vars on deploy).*

---

## Feature Completion Status

- [x] Day 1: Backend foundation, PostgreSQL + Prisma schema, migrations, JWT auth, RBAC, seed, API tests
- [x] Day 2: Ball simulator, leader election, native WebSocket `/ws`, reconnect replay, frontend live scoreboard
- [x] Day 3: Over predictions, leaderboard, moderated fan chat, Redis rate limiting
- [x] Day 4: Async AI text commentary, Gemini TTS voice commentary, grounded Ask the Match
- [x] Day 5: Responsive mobile/desktop UI, admin controls, 50-client WS load test, full test suite, deployment configs

---

## AI Usage Log

| Provider | Model | Feature | Input Data | Output Data | Failure Handling & Anti-Hallucination |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Google Gemini | `gemini-2.5-flash` | AI Ball Commentary (`en`, `hi`, `hinglish`) | Single `Ball` + `Match` team/innings facts only | One-sentence ball commentary | Async worker; deterministic fact-only template fallback if key missing or API fails |
| Google Gemini | `gemini-2.5-flash-preview-tts` | Voice Commentary | Generated commentary text | Base64 WAV/audio -> Cloudinary or `/uploads/audio/` | One shared asset per `(matchId, ballSeq, language)`; falls back to `TEXT_ONLY` + browser `speechSynthesis` |
| Google Gemini | `gemini-2.5-flash` | Ask the Match Q&A | Verified PostgreSQL `Ball` + `Match` aggregations | Natural-language answer | Never computes stats in LLM; refuses unsupported/empty queries with exact fallback message |
| Google Gemini | `gemini-2.5-flash` | Chat Moderation | Chat message text | `{ abusive, reason }` | Deterministic keyword/pattern fallback moderation if API unavailable; returns HTTP 422 on abuse |

---

## Known Limitations

- Without `GEMINI_API_KEY` configured in `server/.env`, AI commentary, moderation, and Q&A automatically use their deterministic local fallbacks and browser `speechSynthesis` instead of live Gemini API calls.
- Without `CLOUDINARY_*` credentials configured, generated TTS audio files are stored locally under `server/uploads/audio/` (ephemeral on stateless containers).
- Public cloud URLs (Vercel/Railway) require pushing to GitHub and connecting Railway + Vercel accounts with production environment variables.
