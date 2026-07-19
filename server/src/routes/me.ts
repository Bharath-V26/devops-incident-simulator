import type { FastifyInstance } from 'fastify';
import { findUserById, toPublicUser } from '../services/users.js';

export default async function meRoutes(app: FastifyInstance) {
  app.get('/api/me', { preHandler: [app.authenticate] }, async (req, reply) => {
    const user = await findUserById(req.userId);
    if (!user) return reply.code(404).send({ error: 'not_found' });
    return reply.send({ user: toPublicUser(user) });
  });
}
