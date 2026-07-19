import cors from '@fastify/cors';
import Fastify, { type FastifyInstance } from 'fastify';
import { config } from './config.js';
import authenticatePlugin from './plugins/authenticate.js';
import authRoutes from './routes/auth.js';
import healthRoutes from './routes/health.js';
import leaderboardRoutes from './routes/leaderboard.js';
import meRoutes from './routes/me.js';
import progressRoutes from './routes/progress.js';

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: {
      level: config.isProd ? 'info' : 'debug',
      // Never log auth material.
      redact: ['req.headers.authorization', 'req.headers.cookie'],
    },
    trustProxy: true,
  });

  await app.register(cors, {
    origin: config.clientOrigins,
    credentials: true,
  });

  await app.register(authenticatePlugin);

  await app.register(healthRoutes);
  await app.register(authRoutes);
  await app.register(meRoutes);
  await app.register(progressRoutes);
  await app.register(leaderboardRoutes);

  return app;
}
