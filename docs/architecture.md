# OpsBreaker — Product & Backend Architecture

**Status:** Draft for review · **Version:** 0.1 · **Last updated:** 2026-07-16

This document specifies the architecture for turning OpsBreaker from a client-only
browser game into a **centrally-hosted product** with accounts, authentication, and
cross-device progress, accessible via **browser URL, Play Store app, and standalone APK**.

It is a design/spec document — no code is written until it's approved.

---

## 1. Goals & non-goals

### Goals
- **One central backend** owned and hosted by us (not self-hosted by end users).
- **Accounts + auth** — email/password and Google sign-in.
- **Cross-device progress** — a user's XP, levels, achievements, and leaderboard
  standing follow their account on any device/client.
- **Three clients, one codebase** — the existing web game becomes a PWA and is
  wrapped for Android (APK + Play Store) rather than rewritten.
- **Containerized from day one** — Docker Compose runs the whole stack identically
  on a laptop or a test server.
- **Incremental** — start pragmatic (M1), harden and scale step by step.

### Non-goals (for now)
- No public self-hosting / open multi-tenant deployment.
- No real-time multiplayer in M1 (design leaves room for it).
- No native/game-engine mobile rewrite in M1 (revisit at M4+).

---

## 2. Confirmed technology decisions

| Area | Decision | Why |
|---|---|---|
| Backend API | **Node.js + TypeScript** (Fastify) | Same language as the frontend, fast to build, strong ecosystem, easy to evolve. Fastify chosen over Express for built-in schema validation + performance. |
| Durable data | **PostgreSQL 16** | Relational integrity for accounts/progress/leaderboards; JSONB where a flexible blob helps. |
| Cache / sessions / live data | **Redis 7** | Refresh-token allowlist, rate limiting, and a live leaderboard (sorted set). |
| Auth | **Email/password + Google OAuth**, JWT access + rotating refresh tokens | Google smooths the Android/Play Store flow; email/password gives full control. |
| Web client | Existing **vanilla JS game → PWA** | Reuse everything we've built; make it installable and offline-capable. |
| Mobile | **Wrap the PWA** (Capacitor for APK/Play Store; TWA as a lighter alternative) | One codebase produces web + Android; native later if warranted. |
| Orchestration | **Docker Compose** | Reproducible local + test-server stack. |
| Reverse proxy / TLS (M2+) | **Caddy** | Automatic HTTPS, simple config. |

---

## 3. High-level architecture

```mermaid
flowchart TD
    subgraph Clients
      B["Browser (PWA URL)"]
      A["Android APK / Play Store<br/>(wrapped PWA)"]
    end

    B -->|HTTPS| RP
    A -->|HTTPS| RP

    RP["Reverse proxy (Caddy)<br/>TLS, routing"]
    RP -->|/ static| WEB["Web (nginx)<br/>PWA assets"]
    RP -->|/api| API["API (Node + TS / Fastify)"]

    API --> PG[("PostgreSQL<br/>users, progress,<br/>leaderboards")]
    API --> RD[("Redis<br/>sessions, rate limit,<br/>live leaderboard")]
    API -.verify id_token.-> G["Google OAuth"]
```

In M1 (local), the reverse proxy is optional — clients can hit `web` and `api`
directly on localhost ports. The proxy is introduced in M2 for a single origin + TLS.

---

## 4. Data model (PostgreSQL)

```mermaid
erDiagram
    users ||--o{ auth_identities : has
    users ||--o{ refresh_tokens : has
    users ||--|| game_profiles : has
    users ||--o{ level_progress : has
    users ||--o{ achievements_unlocked : has

    users {
      uuid id PK
      citext email UK
      bool email_verified
      text password_hash "null if social-only"
      text display_name
      text avatar_url
      timestamptz created_at
      timestamptz updated_at
    }
    auth_identities {
      uuid id PK
      uuid user_id FK
      text provider "google"
      text provider_user_id
      timestamptz created_at
    }
    refresh_tokens {
      uuid id PK
      uuid user_id FK
      text token_hash
      text user_agent
      inet ip
      timestamptz expires_at
      timestamptz revoked_at
    }
    game_profiles {
      uuid user_id PK_FK
      int level
      int xp
      int total_xp
      int streak
      int best_streak
      int incidents_resolved
      int incidents_failed
      jsonb category_stats
      jsonb difficulty_stats
      timestamptz updated_at
    }
    level_progress {
      uuid user_id FK
      text incident_id "e.g. linux-l1-navigation"
      bool completed
      int best_score
      timestamptz completed_at
    }
    achievements_unlocked {
      uuid user_id FK
      text achievement_id
      timestamptz unlocked_at
    }
```

Notes:
- `game_profiles` mirrors today's `GameState.saveToStorage()` payload, but promotes
  the leaderboard-relevant fields (`total_xp`, `level`) to columns for indexing.
- `level_progress` (PK `user_id, incident_id`) is the server home of today's
  `GameState.levelProgress` map used by the Learning Path dashboard.
- `citext` = case-insensitive email. `password_hash` is **Argon2id** (or bcrypt).
- Migrations managed with a tool like `node-pg-migrate` or Drizzle.

---

## 5. Authentication design

- **Access token:** short-lived JWT (~15 min), signed with `JWT_SECRET`, sent as
  `Authorization: Bearer`. Stateless verification on every request.
- **Refresh token:** long-lived (~30 days), opaque random string. Only its **hash**
  is stored (`refresh_tokens` + Redis allowlist). Rotated on each refresh; reuse of a
  revoked token invalidates the family (theft detection).
- **Email/password:** register → Argon2id hash → issue tokens. Password reset + email
  verification are M2 (email provider needed).
- **Google:** client obtains a Google **ID token**, sends it to `POST /api/auth/google`;
  the API verifies it against Google's public keys, then finds/creates the user +
  `auth_identities` row and issues our own tokens.

```mermaid
sequenceDiagram
    participant C as Client
    participant API
    participant DB as Postgres
    participant R as Redis

    C->>API: POST /api/auth/login (email, password)
    API->>DB: fetch user, verify Argon2 hash
    API->>R: store refresh-token hash (allowlist)
    API-->>C: access JWT (15m) + refresh token (30d)
    Note over C,API: later — access token expired
    C->>API: POST /api/auth/refresh (refresh token)
    API->>R: validate + rotate
    API-->>C: new access + refresh token
```

---

## 6. API surface (REST, v1)

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/auth/register` | Email/password signup |
| `POST` | `/api/auth/login` | Email/password login |
| `POST` | `/api/auth/google` | Exchange Google ID token for our tokens |
| `POST` | `/api/auth/refresh` | Rotate tokens |
| `POST` | `/api/auth/logout` | Revoke refresh token |
| `GET`  | `/api/me` | Current user profile |
| `GET`  | `/api/progress` | Full state: profile + level_progress + achievements |
| `PUT`  | `/api/progress` | Upsert full state (simple bulk sync) |
| `POST` | `/api/progress/level` | Mark a level complete `{ incidentId, score }` |
| `POST` | `/api/progress/achievement` | Unlock `{ achievementId }` |
| `GET`  | `/api/leaderboard?scope=global&limit=20` | Top players (Redis-backed) |
| `GET`  | `/api/health` | Liveness/readiness |

All request/response bodies validated by JSON Schema (Fastify native). CORS locked to
known client origins.

---

## 7. Progress sync & migration from `localStorage`

Today progress lives in `localStorage` (`opsbreaker-gamestate`, `levelProgress`, etc.).

- **Source of truth becomes the server** once logged in.
- **On login:** `GET /api/progress`. If the server profile is empty **and** local
  progress exists, prompt a one-time *"Import your local progress?"* → `PUT /api/progress`.
- **During play:** on `completeLevel` / `completeIncident`, call
  `POST /api/progress/level` (and keep a debounced `PUT /api/progress` as a safety net).
- **Offline:** `localStorage` remains a write-through cache; queued changes flush to the
  API on reconnect (PWA offline support). v1 can start online-only and add the queue in M2.
- **Conflict rule (v1):** field-wise "max wins" for numeric progress; `level_progress`
  merged by `completed = OR`, `best_score = MAX`.

### Client changes required
- New `js/core/api.js` — token storage (in-memory access + secure refresh), fetch wrapper with auto-refresh.
- New login/register screen + `js/ui/auth.js`.
- `js/core/state.js` — `saveToStorage`/`loadFromStorage` gain server counterparts (`syncUp` / `syncDown`); `localStorage` demoted to cache.
- `endIncident(true)` and `completeLevel` also POST to the API.

---

## 8. Docker Compose topology (M1)

```
services:
  web       # nginx serving the PWA build            -> :8080
  api       # Node + TS (Fastify)                     -> :3000
  postgres  # postgres:16, named volume pg_data       -> internal :5432
  redis     # redis:7, named volume redis_data        -> internal :6379
```

- Secrets/config via `.env` (git-ignored): `JWT_SECRET`, `GOOGLE_CLIENT_ID`,
  `POSTGRES_*`, `REDIS_URL`, `CLIENT_ORIGINS`.
- API waits for Postgres/Redis healthchecks; runs migrations on boot.
- A separate `docker-compose.prod.yml` adds Caddy + real domains in M2.

---

## 9. Security baseline

- Argon2id password hashing; never log secrets.
- Short JWT + rotating hashed refresh tokens; reuse detection.
- HTTPS everywhere in M2 (Caddy auto-TLS); HSTS.
- Strict CORS allowlist; JSON-schema input validation on every route.
- Rate limiting (Redis) on auth endpoints; account lockout/backoff.
- Least-privilege DB user; parameterized queries only.
- Dependabot + `npm audit` in CI later.

---

## 10. Repository layout (proposed)

```
devops-incident-simulator/
├── client/                 # the game (moved from repo root)
│   ├── index.html, css/, js/
│   └── manifest.webmanifest, sw.js      # PWA (M2)
├── server/                 # Node + TS API
│   ├── src/{routes,services,db,auth,plugins}/
│   ├── migrations/
│   └── package.json, tsconfig.json
├── mobile/                 # Capacitor wrapper (M3)
├── docker-compose.yml      # dev stack
├── docker-compose.prod.yml # + Caddy/TLS (M2)
├── .env.example
└── docs/architecture.md    # this file
```
> Moving the current files into `client/` is a one-time reorg; the game keeps working.

---

## 11. Milestones & acceptance criteria

| Milestone | Deliverable | Done when… |
|---|---|---|
| **M1 — Foundation** | Compose stack (web+api+pg+redis), auth (email/pw + Google), progress endpoints, client login + sync | You can register on one browser, complete a level, log in on another browser, and see the progress. |
| **M2 — Web hosting + PWA** | Deploy behind domain + HTTPS (Caddy); installable PWA + offline cache; password reset/email verify | App is installable, reachable at a URL over HTTPS, progress survives offline. |
| **M3 — Mobile** | Capacitor APK + signed Play Store build (AAB), Google sign-in on Android, deep links | APK installs and plays; Play Store internal-testing track live. |
| **M4 — Harden & scale** | CI/CD, observability (logs/metrics), rate limits, backups, and the "game-oriented" upgrades | Load-tested, monitored, automated deploys; roadmap for real-time features. |

---

## 12. Open questions (please confirm during review)

1. **Display name / username** — required at signup, or derived from email/Google?
2. **Guest play** — allow playing before login (then prompt to save), or require login first?
3. **Email provider** for verification/reset in M2 (e.g. Resend / SES / Postmark)?
4. **Leaderboard scope** — global only, or also per-track and time-boxed (weekly)?
5. **Data ownership / privacy** — since this may be sold: do we need account deletion + export from the start (recommended)?
6. **Hosting target** for M2 testing — your own VPS, a cloud VM, or a PaaS?

---

## 13. Evolution notes (beyond M1)

- Real-time features (live leaderboards, co-op incidents) → add a WebSocket gateway; Redis pub/sub already in place.
- Horizontal scale → stateless API replicas behind the proxy; Postgres read replicas; Redis for shared state.
- Content pipeline → author incidents/lessons as data (already the case) and serve/version them via the API so new content ships without app updates.
- "Game-oriented stack" → if/when richer rendering or physics is needed, the wrapped-PWA boundary lets us swap the client without touching the backend contract.
