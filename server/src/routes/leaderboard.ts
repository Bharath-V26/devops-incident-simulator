import type { FastifyInstance } from 'fastify';
import { getLeaderboard } from '../services/progress.js';

export default async function leaderboardRoutes(app: FastifyInstance) {
  app.get(
    '/api/leaderboard',
    {
      schema: {
        querystring: {
          type: 'object',
          additionalProperties: false,
          properties: {
            scope: { type: 'string', enum: ['global'], default: 'global' },
            limit: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
          },
        },
      },
    },
    async (req, reply) => {
      const { limit } = req.query as { scope?: string; limit?: number };
      const entries = await getLeaderboard(limit ?? 20);
      return reply.send({ scope: 'global', entries });
    },
  );
}
