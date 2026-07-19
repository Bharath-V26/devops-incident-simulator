import type { FastifyInstance } from 'fastify';
import {
  completeLevel,
  getFullProgress,
  syncLeaderboard,
  unlockAchievement,
  upsertFullProgress,
  type LevelEntry,
  type ProfilePayload,
} from '../services/progress.js';

const profileSchema = {
  type: 'object',
  required: [
    'level',
    'xp',
    'xpToNextLevel',
    'totalXp',
    'streak',
    'bestStreak',
    'incidentsResolved',
    'incidentsFailed',
  ],
  properties: {
    level: { type: 'integer', minimum: 1 },
    xp: { type: 'integer', minimum: 0 },
    xpToNextLevel: { type: 'integer', minimum: 1 },
    totalXp: { type: 'integer', minimum: 0 },
    streak: { type: 'integer', minimum: 0 },
    bestStreak: { type: 'integer', minimum: 0 },
    incidentsResolved: { type: 'integer', minimum: 0 },
    incidentsFailed: { type: 'integer', minimum: 0 },
    categoryStats: { type: 'object', additionalProperties: true },
    difficultyStats: { type: 'object', additionalProperties: true },
  },
} as const;

export default async function progressRoutes(app: FastifyInstance) {
  // Everything here requires auth.
  app.addHook('preHandler', app.authenticate);

  // Full state read.
  app.get('/api/progress', async (req, reply) => {
    return reply.send(await getFullProgress(req.userId));
  });

  // Bulk upsert (import from localStorage / debounced safety-net sync).
  app.put(
    '/api/progress',
    {
      schema: {
        body: {
          type: 'object',
          required: ['profile'],
          additionalProperties: false,
          properties: {
            profile: profileSchema,
            levels: {
              type: 'array',
              maxItems: 2000,
              items: {
                type: 'object',
                required: ['incidentId', 'completed', 'bestScore'],
                additionalProperties: false,
                properties: {
                  incidentId: { type: 'string', minLength: 1, maxLength: 200 },
                  completed: { type: 'boolean' },
                  bestScore: { type: 'integer', minimum: 0 },
                },
              },
            },
            achievements: {
              type: 'array',
              maxItems: 2000,
              items: { type: 'string', minLength: 1, maxLength: 200 },
            },
          },
        },
      },
    },
    async (req, reply) => {
      const body = req.body as {
        profile: ProfilePayload;
        levels?: LevelEntry[];
        achievements?: string[];
      };
      const full = await upsertFullProgress(req.userId, {
        profile: {
          ...body.profile,
          categoryStats: body.profile.categoryStats ?? {},
          difficultyStats: body.profile.difficultyStats ?? {},
        },
        levels: body.levels ?? [],
        achievements: body.achievements ?? [],
      });
      return reply.send(full);
    },
  );

  // Mark a single level complete.
  app.post(
    '/api/progress/level',
    {
      schema: {
        body: {
          type: 'object',
          required: ['incidentId'],
          additionalProperties: false,
          properties: {
            incidentId: { type: 'string', minLength: 1, maxLength: 200 },
            score: { type: 'integer', minimum: 0 },
          },
        },
      },
    },
    async (req, reply) => {
      const { incidentId, score } = req.body as { incidentId: string; score?: number };
      const entry = await completeLevel(req.userId, incidentId, score ?? 0);
      return reply.send(entry);
    },
  );

  // Unlock a single achievement.
  app.post(
    '/api/progress/achievement',
    {
      schema: {
        body: {
          type: 'object',
          required: ['achievementId'],
          additionalProperties: false,
          properties: {
            achievementId: { type: 'string', minLength: 1, maxLength: 200 },
          },
        },
      },
    },
    async (req, reply) => {
      const { achievementId } = req.body as { achievementId: string };
      const unlocked = await unlockAchievement(req.userId, achievementId);
      return reply.send({ unlocked });
    },
  );

  // Push the current total_xp to the leaderboard (called after XP changes).
  app.post('/api/progress/leaderboard-sync', async (req, reply) => {
    const full = await getFullProgress(req.userId);
    await syncLeaderboard(req.userId, full.displayName, full.profile.totalXp);
    return reply.send({ ok: true, totalXp: full.profile.totalXp });
  });
}
