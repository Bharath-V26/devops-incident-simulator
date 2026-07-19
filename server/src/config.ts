/**
 * Environment configuration. Fails fast if required secrets are missing so a
 * misconfigured container never boots into an insecure state.
 */

function required(name: string): string {
  const v = process.env[name];
  if (!v || v.trim() === '') {
    throw new Error(`Missing required env var: ${name}`);
  }
  return v;
}

function optional(name: string, fallback: string): string {
  const v = process.env[name];
  return v && v.trim() !== '' ? v : fallback;
}

function int(name: string, fallback: number): number {
  const v = process.env[name];
  if (!v) return fallback;
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) ? n : fallback;
}

const isProd = process.env.NODE_ENV === 'production';

export const config = {
  env: optional('NODE_ENV', 'development'),
  isProd,
  host: optional('HOST', '0.0.0.0'),
  port: int('PORT', 3000),

  // Comma-separated list of allowed browser origins for CORS.
  clientOrigins: optional('CLIENT_ORIGINS', 'http://localhost:8080,http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),

  database: {
    url: required('DATABASE_URL'),
  },

  redis: {
    url: required('REDIS_URL'),
  },

  jwt: {
    secret: required('JWT_SECRET'),
    // Access token lifetime in seconds (default 15 min).
    accessTtl: int('JWT_ACCESS_TTL', 15 * 60),
    issuer: optional('JWT_ISSUER', 'opsbreaker'),
  },

  refresh: {
    // Refresh token lifetime in seconds (default 30 days).
    ttl: int('REFRESH_TTL', 30 * 24 * 60 * 60),
  },

  google: {
    // Optional — Google sign-in is disabled if unset.
    clientId: optional('GOOGLE_CLIENT_ID', ''),
  },

  auth: {
    // Auth endpoint rate limit: max attempts per window per IP.
    rateLimitMax: int('AUTH_RATE_LIMIT_MAX', 10),
    rateLimitWindowSec: int('AUTH_RATE_LIMIT_WINDOW', 60),
  },
} as const;

export type Config = typeof config;
