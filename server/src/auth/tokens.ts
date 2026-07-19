import { createHash, randomBytes, randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { pool } from '../db/pool.js';
import { redis, rk } from '../redis.js';

/**
 * Token model (docs/architecture.md §5):
 *  - Access token: short-lived JWT, stateless verification.
 *  - Refresh token: opaque random string `<id>.<secret>`. Only the SHA-256 hash
 *    of the secret is stored (Postgres for audit + Redis allowlist for fast
 *    validation). Rotated on every refresh; reusing a revoked token revokes the
 *    whole family (theft detection).
 */

export interface AccessClaims {
  sub: string; // user id
  email: string;
}

export function signAccessToken(claims: AccessClaims): string {
  return jwt.sign(claims, config.jwt.secret, {
    expiresIn: config.jwt.accessTtl,
    issuer: config.jwt.issuer,
  });
}

export function verifyAccessToken(token: string): AccessClaims {
  const payload = jwt.verify(token, config.jwt.secret, { issuer: config.jwt.issuer });
  if (typeof payload === 'string' || !payload.sub) {
    throw new Error('invalid token payload');
  }
  return { sub: String(payload.sub), email: String((payload as jwt.JwtPayload).email ?? '') };
}

function sha256(s: string): string {
  return createHash('sha256').update(s).digest('hex');
}

export interface IssuedRefresh {
  token: string; // opaque `<id>.<secret>` — return to client, never stored raw
  expiresAt: Date;
}

interface IssueOpts {
  userId: string;
  familyId?: string; // reuse on rotation; new family on fresh login
  userAgent?: string;
  ip?: string;
}

/** Create a refresh token, persist its hash in Postgres, and allowlist it in Redis. */
export async function issueRefreshToken(opts: IssueOpts): Promise<IssuedRefresh> {
  const id = randomUUID();
  const secret = randomBytes(32).toString('base64url');
  const familyId = opts.familyId ?? randomUUID();
  const tokenHash = sha256(secret);
  const expiresAt = new Date(Date.now() + config.refresh.ttl * 1000);

  await pool.query(
    `INSERT INTO refresh_tokens (id, user_id, family_id, token_hash, user_agent, ip, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [id, opts.userId, familyId, tokenHash, opts.userAgent ?? null, opts.ip ?? null, expiresAt],
  );

  await redis.set(
    rk.refresh(id),
    JSON.stringify({ userId: opts.userId, familyId, tokenHash }),
    'EX',
    config.refresh.ttl,
  );

  return { token: `${id}.${secret}`, expiresAt };
}

export interface RotationResult {
  userId: string;
  next: IssuedRefresh;
}

/**
 * Validate a presented refresh token and rotate it. Returns the new token.
 * Throws on any invalid/expired/reused token; on detected reuse the entire
 * family is revoked so a leaked token can't be used alongside the real one.
 */
export async function rotateRefreshToken(
  presented: string,
  meta: { userAgent?: string; ip?: string },
): Promise<RotationResult> {
  const [id, secret] = presented.split('.');
  if (!id || !secret) throw new AuthTokenError('malformed refresh token');

  const allow = await redis.get(rk.refresh(id));
  const hash = sha256(secret);

  if (!allow) {
    // Not in allowlist: either expired, already rotated (reuse), or forged.
    // If the row exists, this is a reuse of a rotated/revoked token → nuke family.
    const { rows } = await pool.query<{ family_id: string; token_hash: string }>(
      'SELECT family_id, token_hash FROM refresh_tokens WHERE id = $1',
      [id],
    );
    if (rows[0] && rows[0].token_hash === hash) {
      await revokeFamily(rows[0].family_id);
    }
    throw new AuthTokenError('refresh token not recognized');
  }

  const parsed = JSON.parse(allow) as { userId: string; familyId: string; tokenHash: string };
  if (parsed.tokenHash !== hash) {
    await revokeFamily(parsed.familyId);
    throw new AuthTokenError('refresh token mismatch');
  }

  // Consume this token: remove from allowlist and mark revoked in Postgres.
  await redis.del(rk.refresh(id));
  await pool.query('UPDATE refresh_tokens SET revoked_at = now() WHERE id = $1', [id]);

  const next = await issueRefreshToken({
    userId: parsed.userId,
    familyId: parsed.familyId,
    userAgent: meta.userAgent,
    ip: meta.ip,
  });

  return { userId: parsed.userId, next };
}

/** Revoke a single refresh token (logout). Silently no-ops if unknown. */
export async function revokeRefreshToken(presented: string): Promise<void> {
  const [id, secret] = presented.split('.');
  if (!id || !secret) return;
  await redis.del(rk.refresh(id));
  await pool.query('UPDATE refresh_tokens SET revoked_at = now() WHERE id = $1', [id]);
}

async function revokeFamily(familyId: string): Promise<void> {
  const { rows } = await pool.query<{ id: string }>(
    'SELECT id FROM refresh_tokens WHERE family_id = $1 AND revoked_at IS NULL',
    [familyId],
  );
  if (rows.length) {
    const pipeline = redis.pipeline();
    for (const r of rows) pipeline.del(rk.refresh(r.id));
    await pipeline.exec();
  }
  await pool.query(
    'UPDATE refresh_tokens SET revoked_at = now() WHERE family_id = $1 AND revoked_at IS NULL',
    [familyId],
  );
}

export class AuthTokenError extends Error {}
