import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { googleEnabled, verifyGoogleIdToken } from '../auth/google.js';
import { hashPassword, verifyPassword } from '../auth/password.js';
import { allowAuthAttempt } from '../auth/rateLimit.js';
import {
  AuthTokenError,
  issueRefreshToken,
  revokeRefreshToken,
  rotateRefreshToken,
  signAccessToken,
} from '../auth/tokens.js';
import { config } from '../config.js';
import {
  createUser,
  findOrCreateGoogleUser,
  findUserByEmail,
  findUserById,
  isDisplayNameTaken,
  toPublicUser,
  type UserRow,
} from '../services/users.js';

const emailPattern = '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$';

function reqMeta(req: FastifyRequest) {
  return { userAgent: req.headers['user-agent'], ip: req.ip };
}

async function issueSession(req: FastifyRequest, user: UserRow) {
  const accessToken = signAccessToken({ sub: user.id, email: user.email });
  const refresh = await issueRefreshToken({ userId: user.id, ...reqMeta(req) });
  return {
    accessToken,
    refreshToken: refresh.token,
    expiresIn: config.jwt.accessTtl,
    user: toPublicUser(user),
  };
}

export default async function authRoutes(app: FastifyInstance) {
  // Rate-limit every auth route by IP.
  app.addHook('onRequest', async (req: FastifyRequest, reply: FastifyReply) => {
    if (!(await allowAuthAttempt(req.ip))) {
      return reply.code(429).send({ error: 'too_many_requests' });
    }
  });

  // ── Register ───────────────────────────────────────────────────────────────
  app.post(
    '/api/auth/register',
    {
      schema: {
        body: {
          type: 'object',
          required: ['email', 'password', 'displayName'],
          additionalProperties: false,
          properties: {
            email: { type: 'string', pattern: emailPattern, maxLength: 254 },
            password: { type: 'string', minLength: 8, maxLength: 200 },
            displayName: { type: 'string', minLength: 2, maxLength: 40 },
          },
        },
      },
    },
    async (req, reply) => {
      const { email, password, displayName } = req.body as {
        email: string;
        password: string;
        displayName: string;
      };
      const name = displayName.trim();
      if (await findUserByEmail(email)) {
        return reply.code(409).send({ error: 'email_taken' });
      }
      if (await isDisplayNameTaken(name)) {
        return reply.code(409).send({ error: 'username_taken' });
      }
      const passwordHash = await hashPassword(password);
      try {
        const user = await createUser({ email, displayName: name, passwordHash });
        return reply.code(201).send(await issueSession(req, user));
      } catch (err) {
        // Unique-violation race (email or display name claimed concurrently).
        if ((err as { code?: string }).code === '23505') {
          const msg = String((err as Error).message || '');
          return reply
            .code(409)
            .send({ error: msg.includes('display_name') ? 'username_taken' : 'email_taken' });
        }
        throw err;
      }
    },
  );

  // ── Login ────────────────────────────────────────────────────────────────
  app.post(
    '/api/auth/login',
    {
      schema: {
        body: {
          type: 'object',
          required: ['email', 'password'],
          additionalProperties: false,
          properties: {
            email: { type: 'string', maxLength: 254 },
            password: { type: 'string', maxLength: 200 },
          },
        },
      },
    },
    async (req, reply) => {
      const { email, password } = req.body as { email: string; password: string };
      const user = await findUserByEmail(email);
      // Constant-ish response: same error whether user missing or password wrong.
      if (!user || !user.password_hash || !(await verifyPassword(user.password_hash, password))) {
        return reply.code(401).send({ error: 'invalid_credentials' });
      }
      return reply.send(await issueSession(req, user));
    },
  );

  // ── Google ─────────────────────────────────────────────────────────────────
  app.post(
    '/api/auth/google',
    {
      schema: {
        body: {
          type: 'object',
          required: ['idToken'],
          additionalProperties: false,
          properties: { idToken: { type: 'string', minLength: 10 } },
        },
      },
    },
    async (req, reply) => {
      if (!googleEnabled()) {
        return reply.code(501).send({ error: 'google_not_configured' });
      }
      const { idToken } = req.body as { idToken: string };
      let identity;
      try {
        identity = await verifyGoogleIdToken(idToken);
      } catch {
        return reply.code(401).send({ error: 'invalid_google_token' });
      }
      const user = await findOrCreateGoogleUser({
        providerUserId: identity.providerUserId,
        email: identity.email,
        emailVerified: identity.emailVerified,
        displayName: identity.name?.trim() || identity.email.split('@')[0],
        avatarUrl: identity.picture ?? null,
      });
      return reply.send(await issueSession(req, user));
    },
  );

  // ── Refresh ──────────────────────────────────────────────────────────────
  app.post(
    '/api/auth/refresh',
    {
      schema: {
        body: {
          type: 'object',
          required: ['refreshToken'],
          additionalProperties: false,
          properties: { refreshToken: { type: 'string' } },
        },
      },
    },
    async (req, reply) => {
      const { refreshToken } = req.body as { refreshToken: string };
      try {
        const { userId, next } = await rotateRefreshToken(refreshToken, reqMeta(req));
        const user = await findUserById(userId);
        const accessToken = signAccessToken({ sub: userId, email: user?.email ?? '' });
        return reply.send({
          accessToken,
          refreshToken: next.token,
          expiresIn: config.jwt.accessTtl,
        });
      } catch (err) {
        if (err instanceof AuthTokenError) {
          return reply.code(401).send({ error: 'invalid_refresh_token' });
        }
        throw err;
      }
    },
  );

  // ── Logout ─────────────────────────────────────────────────────────────────
  app.post(
    '/api/auth/logout',
    {
      schema: {
        body: {
          type: 'object',
          required: ['refreshToken'],
          additionalProperties: false,
          properties: { refreshToken: { type: 'string' } },
        },
      },
    },
    async (req, reply) => {
      const { refreshToken } = req.body as { refreshToken: string };
      await revokeRefreshToken(refreshToken);
      return reply.send({ ok: true });
    },
  );
}
