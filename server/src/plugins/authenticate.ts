import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import fp from 'fastify-plugin';
import { verifyAccessToken } from '../auth/tokens.js';

declare module 'fastify' {
  interface FastifyRequest {
    userId: string;
    userEmail: string;
  }
  interface FastifyInstance {
    authenticate: (req: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

/**
 * Decorates the instance with an `authenticate` preHandler that verifies the
 * `Authorization: Bearer <jwt>` access token and populates `req.userId`.
 */
export default fp(async function authenticatePlugin(app: FastifyInstance) {
  app.decorateRequest('userId', '');
  app.decorateRequest('userEmail', '');

  app.decorate('authenticate', async (req: FastifyRequest, reply: FastifyReply) => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      return reply.code(401).send({ error: 'missing_token' });
    }
    try {
      const claims = verifyAccessToken(header.slice(7));
      req.userId = claims.sub;
      req.userEmail = claims.email;
    } catch {
      return reply.code(401).send({ error: 'invalid_token' });
    }
  });
});
