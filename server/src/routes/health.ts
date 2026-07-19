import type { FastifyInstance } from 'fastify';
import { pool } from '../db/pool.js';
import { redis } from '../redis.js';

export default async function healthRoutes(app: FastifyInstance) {
  // Liveness — process is up.
  app.get('/api/health', async () => ({ status: 'ok' }));

  // Readiness — dependencies reachable.
  app.get('/api/ready', async (_req, reply) => {
    try {
      await pool.query('SELECT 1');
      await redis.ping();
      return { status: 'ready' };
    } catch (err) {
      return reply.code(503).send({ status: 'unavailable', error: (err as Error).message });
    }
  });
}
