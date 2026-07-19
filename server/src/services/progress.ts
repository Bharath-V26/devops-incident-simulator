import { pool, withTransaction } from '../db/pool.js';
import { redis, rk } from '../redis.js';

/** Shape returned to and accepted from the client (mirrors GameState). */
export interface ProfilePayload {
  level: number;
  xp: number;
  xpToNextLevel: number;
  totalXp: number;
  streak: number;
  bestStreak: number;
  incidentsResolved: number;
  incidentsFailed: number;
  categoryStats: Record<string, unknown>;
  difficultyStats: Record<string, unknown>;
}

export interface LevelEntry {
  incidentId: string;
  completed: boolean;
  bestScore: number;
}

export interface FullProgress {
  displayName: string;
  profile: ProfilePayload;
  levels: LevelEntry[];
  achievements: string[];
}

interface ProfileRow {
  level: number;
  xp: number;
  xp_to_next_level: number;
  total_xp: number;
  streak: number;
  best_streak: number;
  incidents_resolved: number;
  incidents_failed: number;
  category_stats: Record<string, unknown>;
  difficulty_stats: Record<string, unknown>;
}

function rowToProfile(r: ProfileRow): ProfilePayload {
  return {
    level: r.level,
    xp: r.xp,
    xpToNextLevel: r.xp_to_next_level,
    totalXp: r.total_xp,
    streak: r.streak,
    bestStreak: r.best_streak,
    incidentsResolved: r.incidents_resolved,
    incidentsFailed: r.incidents_failed,
    categoryStats: r.category_stats ?? {},
    difficultyStats: r.difficulty_stats ?? {},
  };
}

export async function getFullProgress(userId: string): Promise<FullProgress> {
  const [profile, levels, achievements, user] = await Promise.all([
    pool.query<ProfileRow>('SELECT * FROM game_profiles WHERE user_id = $1', [userId]),
    pool.query<{ incident_id: string; completed: boolean; best_score: number }>(
      'SELECT incident_id, completed, best_score FROM level_progress WHERE user_id = $1',
      [userId],
    ),
    pool.query<{ achievement_id: string }>(
      'SELECT achievement_id FROM achievements_unlocked WHERE user_id = $1',
      [userId],
    ),
    pool.query<{ display_name: string }>('SELECT display_name FROM users WHERE id = $1', [userId]),
  ]);

  return {
    displayName: user.rows[0]?.display_name ?? '',
    profile: rowToProfile(profile.rows[0]),
    levels: levels.rows.map((r) => ({
      incidentId: r.incident_id,
      completed: r.completed,
      bestScore: r.best_score,
    })),
    achievements: achievements.rows.map((r) => r.achievement_id),
  };
}

/**
 * Bulk upsert of full state (import/safety-net sync). Uses field-wise "max wins"
 * for numeric progress; levels merge by completed=OR, best_score=MAX;
 * achievements union. See docs/architecture.md §7.
 */
export async function upsertFullProgress(
  userId: string,
  incoming: { profile: ProfilePayload; levels: LevelEntry[]; achievements: string[] },
): Promise<FullProgress> {
  await withTransaction(async (client) => {
    const p = incoming.profile;
    await client.query(
      `UPDATE game_profiles SET
         level              = GREATEST(level, $2),
         xp                 = GREATEST(xp, $3),
         xp_to_next_level   = $4,
         total_xp           = GREATEST(total_xp, $5),
         streak             = GREATEST(streak, $6),
         best_streak        = GREATEST(best_streak, $7),
         incidents_resolved = GREATEST(incidents_resolved, $8),
         incidents_failed   = GREATEST(incidents_failed, $9),
         category_stats     = $10::jsonb,
         difficulty_stats   = $11::jsonb,
         updated_at         = now()
       WHERE user_id = $1`,
      [
        userId,
        p.level,
        p.xp,
        p.xpToNextLevel,
        p.totalXp,
        p.streak,
        p.bestStreak,
        p.incidentsResolved,
        p.incidentsFailed,
        JSON.stringify(p.categoryStats ?? {}),
        JSON.stringify(p.difficultyStats ?? {}),
      ],
    );

    for (const lvl of incoming.levels) {
      await client.query(
        `INSERT INTO level_progress (user_id, incident_id, completed, best_score, completed_at)
         VALUES ($1, $2, $3, $4, CASE WHEN $3 THEN now() ELSE NULL END)
         ON CONFLICT (user_id, incident_id) DO UPDATE SET
           completed  = level_progress.completed OR EXCLUDED.completed,
           best_score = GREATEST(level_progress.best_score, EXCLUDED.best_score),
           completed_at = COALESCE(level_progress.completed_at, EXCLUDED.completed_at)`,
        [userId, lvl.incidentId, lvl.completed, lvl.bestScore],
      );
    }

    for (const achId of incoming.achievements) {
      await client.query(
        `INSERT INTO achievements_unlocked (user_id, achievement_id)
         VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [userId, achId],
      );
    }
  });

  const full = await getFullProgress(userId);
  await syncLeaderboard(userId, full.displayName, full.profile.totalXp);
  return full;
}

export async function completeLevel(
  userId: string,
  incidentId: string,
  score: number,
): Promise<LevelEntry> {
  const { rows } = await pool.query<{ incident_id: string; completed: boolean; best_score: number }>(
    `INSERT INTO level_progress (user_id, incident_id, completed, best_score, completed_at)
     VALUES ($1, $2, true, $3, now())
     ON CONFLICT (user_id, incident_id) DO UPDATE SET
       completed = true,
       best_score = GREATEST(level_progress.best_score, EXCLUDED.best_score),
       completed_at = COALESCE(level_progress.completed_at, now())
     RETURNING incident_id, completed, best_score`,
    [userId, incidentId, score],
  );
  const r = rows[0];
  return { incidentId: r.incident_id, completed: r.completed, bestScore: r.best_score };
}

export async function unlockAchievement(userId: string, achievementId: string): Promise<boolean> {
  const { rowCount } = await pool.query(
    `INSERT INTO achievements_unlocked (user_id, achievement_id)
     VALUES ($1, $2) ON CONFLICT DO NOTHING`,
    [userId, achievementId],
  );
  return (rowCount ?? 0) > 0;
}

/** Mirror a user's total_xp into the Redis leaderboard sorted set. */
export async function syncLeaderboard(
  userId: string,
  displayName: string,
  totalXp: number,
): Promise<void> {
  await redis.zadd(rk.leaderboard('global'), totalXp, userId);
  // Cache display name for cheap read-side rendering.
  await redis.hset('lb:names', userId, displayName);
}

export interface LeaderboardEntry {
  userId: string;
  displayName: string;
  totalXp: number;
  rank: number;
}

export async function getLeaderboard(limit: number): Promise<LeaderboardEntry[]> {
  const raw = await redis.zrevrange(rk.leaderboard('global'), 0, limit - 1, 'WITHSCORES');
  if (raw.length === 0) return rebuildLeaderboardFromDb(limit);

  const userIds: string[] = [];
  const scores: number[] = [];
  for (let i = 0; i < raw.length; i += 2) {
    userIds.push(raw[i]);
    scores.push(Number(raw[i + 1]));
  }
  const names = userIds.length ? await redis.hmget('lb:names', ...userIds) : [];
  return userIds.map((userId, i) => ({
    userId,
    displayName: names[i] ?? 'Engineer',
    totalXp: scores[i],
    rank: i + 1,
  }));
}

/** Fallback when the Redis zset is cold (e.g. after a flush): read from Postgres. */
async function rebuildLeaderboardFromDb(limit: number): Promise<LeaderboardEntry[]> {
  const { rows } = await pool.query<{ user_id: string; display_name: string; total_xp: number }>(
    `SELECT gp.user_id, u.display_name, gp.total_xp
     FROM game_profiles gp JOIN users u ON u.id = gp.user_id
     ORDER BY gp.total_xp DESC LIMIT $1`,
    [limit],
  );
  if (rows.length) {
    const pipeline = redis.pipeline();
    for (const r of rows) {
      pipeline.zadd(rk.leaderboard('global'), r.total_xp, r.user_id);
      pipeline.hset('lb:names', r.user_id, r.display_name);
    }
    await pipeline.exec();
  }
  return rows.map((r, i) => ({
    userId: r.user_id,
    displayName: r.display_name,
    totalXp: r.total_xp,
    rank: i + 1,
  }));
}
