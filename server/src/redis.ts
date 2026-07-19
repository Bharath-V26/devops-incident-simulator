import { Redis } from 'ioredis';
import { config } from './config.js';

/**
 * Shared Redis client. Used for the refresh-token allowlist, auth rate limiting,
 * and the live leaderboard sorted set.
 */
export const redis = new Redis(config.redis.url, {
  maxRetriesPerRequest: 3,
  lazyConnect: false,
});

// Key helpers keep namespacing consistent across modules.
export const rk = {
  refresh: (tokenId: string) => `rt:${tokenId}`,
  refreshFamily: (familyId: string) => `rtf:${familyId}`,
  authRate: (ip: string) => `authrate:${ip}`,
  leaderboard: (scope: string) => `lb:${scope}`,
} as const;
