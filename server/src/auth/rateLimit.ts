import { config } from '../config.js';
import { redis, rk } from '../redis.js';

/**
 * Simple fixed-window rate limiter for auth endpoints, keyed by IP.
 * Returns true if the request is allowed, false if the limit is exceeded.
 */
export async function allowAuthAttempt(ip: string): Promise<boolean> {
  const key = rk.authRate(ip);
  const count = await redis.incr(key);
  if (count === 1) {
    await redis.expire(key, config.auth.rateLimitWindowSec);
  }
  return count <= config.auth.rateLimitMax;
}
