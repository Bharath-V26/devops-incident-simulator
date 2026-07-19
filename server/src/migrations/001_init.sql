-- OpsBreaker initial schema (M1)
-- Accounts, auth, and game progress. See docs/architecture.md §4.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";  -- gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS "citext";    -- case-insensitive email

-- ── Users ──────────────────────────────────────────────────────────────────
CREATE TABLE users (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email          citext UNIQUE NOT NULL,
  email_verified boolean NOT NULL DEFAULT false,
  password_hash  text,                       -- null for social-only accounts
  display_name   text NOT NULL,
  avatar_url     text,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

-- ── External identity providers (Google, …) ─────────────────────────────────
CREATE TABLE auth_identities (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider         text NOT NULL,            -- 'google'
  provider_user_id text NOT NULL,
  created_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, provider_user_id)
);
CREATE INDEX idx_auth_identities_user ON auth_identities(user_id);

-- ── Refresh tokens (only the hash is stored) ────────────────────────────────
CREATE TABLE refresh_tokens (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  family_id   uuid NOT NULL,                 -- rotation family for theft detection
  token_hash  text NOT NULL,
  user_agent  text,
  ip          inet,
  expires_at  timestamptz NOT NULL,
  revoked_at  timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_refresh_tokens_user ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_family ON refresh_tokens(family_id);

-- ── Game profile (one per user) ─────────────────────────────────────────────
CREATE TABLE game_profiles (
  user_id            uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  level              int NOT NULL DEFAULT 1,
  xp                 int NOT NULL DEFAULT 0,
  xp_to_next_level   int NOT NULL DEFAULT 500,
  total_xp           int NOT NULL DEFAULT 0,
  streak             int NOT NULL DEFAULT 0,
  best_streak        int NOT NULL DEFAULT 0,
  incidents_resolved int NOT NULL DEFAULT 0,
  incidents_failed   int NOT NULL DEFAULT 0,
  category_stats     jsonb NOT NULL DEFAULT '{}'::jsonb,
  difficulty_stats   jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at         timestamptz NOT NULL DEFAULT now()
);
-- Leaderboard ordering (also mirrored to Redis; this is the durable source).
CREATE INDEX idx_game_profiles_total_xp ON game_profiles(total_xp DESC);

-- ── Learning-path level progress ────────────────────────────────────────────
CREATE TABLE level_progress (
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  incident_id  text NOT NULL,                -- e.g. 'linux-l1-navigation'
  completed    boolean NOT NULL DEFAULT false,
  best_score   int NOT NULL DEFAULT 0,
  completed_at timestamptz,
  PRIMARY KEY (user_id, incident_id)
);

-- ── Achievements ────────────────────────────────────────────────────────────
CREATE TABLE achievements_unlocked (
  user_id        uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  achievement_id text NOT NULL,
  unlocked_at    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, achievement_id)
);
