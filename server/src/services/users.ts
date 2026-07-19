import type pg from 'pg';
import { pool, withTransaction } from '../db/pool.js';

export interface UserRow {
  id: string;
  email: string;
  email_verified: boolean;
  password_hash: string | null;
  display_name: string;
  avatar_url: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface PublicUser {
  id: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
  avatarUrl: string | null;
}

export function toPublicUser(u: UserRow): PublicUser {
  return {
    id: u.id,
    email: u.email,
    emailVerified: u.email_verified,
    displayName: u.display_name,
    avatarUrl: u.avatar_url,
  };
}

export async function findUserByEmail(email: string): Promise<UserRow | null> {
  const { rows } = await pool.query<UserRow>('SELECT * FROM users WHERE email = $1', [email]);
  return rows[0] ?? null;
}

export async function findUserById(id: string): Promise<UserRow | null> {
  const { rows } = await pool.query<UserRow>('SELECT * FROM users WHERE id = $1', [id]);
  return rows[0] ?? null;
}

/** Case-insensitive check for whether a display name is already taken. */
export async function isDisplayNameTaken(displayName: string): Promise<boolean> {
  const { rows } = await pool.query(
    'SELECT 1 FROM users WHERE lower(display_name) = lower($1) LIMIT 1',
    [displayName],
  );
  return rows.length > 0;
}

/**
 * Generate a display name that isn't taken (for social sign-in, where the user
 * doesn't get to pick). Appends -2, -3, … then a random suffix if needed.
 */
async function uniqueDisplayName(client: pg.PoolClient, base: string): Promise<string> {
  const clean = (base || 'Engineer').trim().slice(0, 36) || 'Engineer';
  const taken = async (name: string) => {
    const { rows } = await client.query(
      'SELECT 1 FROM users WHERE lower(display_name) = lower($1) LIMIT 1',
      [name],
    );
    return rows.length > 0;
  };
  if (!(await taken(clean))) return clean;
  for (let i = 2; i <= 50; i++) {
    const candidate = `${clean}-${i}`;
    if (!(await taken(candidate))) return candidate;
  }
  return `${clean}-${Math.floor(Math.random() * 100000)}`;
}

interface CreateUserInput {
  email: string;
  displayName: string;
  passwordHash?: string | null;
  emailVerified?: boolean;
  avatarUrl?: string | null;
}

/** Create a user and its empty game_profile in one transaction. */
export async function createUser(input: CreateUserInput): Promise<UserRow> {
  return withTransaction(async (client) => {
    const { rows } = await client.query<UserRow>(
      `INSERT INTO users (email, display_name, password_hash, email_verified, avatar_url)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.email,
        input.displayName,
        input.passwordHash ?? null,
        input.emailVerified ?? false,
        input.avatarUrl ?? null,
      ],
    );
    const user = rows[0];
    await client.query('INSERT INTO game_profiles (user_id) VALUES ($1)', [user.id]);
    return user;
  });
}

/**
 * Find or create a user for a verified Google identity. Links the Google
 * identity to an existing account matched by email, otherwise creates one.
 */
export async function findOrCreateGoogleUser(input: {
  providerUserId: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
  avatarUrl?: string | null;
}): Promise<UserRow> {
  return withTransaction(async (client: pg.PoolClient) => {
    const linked = await client.query<UserRow>(
      `SELECT u.* FROM users u
       JOIN auth_identities ai ON ai.user_id = u.id
       WHERE ai.provider = 'google' AND ai.provider_user_id = $1`,
      [input.providerUserId],
    );
    if (linked.rows[0]) return linked.rows[0];

    const existing = await client.query<UserRow>('SELECT * FROM users WHERE email = $1', [
      input.email,
    ]);

    let user: UserRow;
    if (existing.rows[0]) {
      user = existing.rows[0];
    } else {
      const displayName = await uniqueDisplayName(client, input.displayName);
      const created = await client.query<UserRow>(
        `INSERT INTO users (email, display_name, email_verified, avatar_url)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [input.email, displayName, input.emailVerified, input.avatarUrl ?? null],
      );
      user = created.rows[0];
      await client.query('INSERT INTO game_profiles (user_id) VALUES ($1)', [user.id]);
    }

    await client.query(
      `INSERT INTO auth_identities (user_id, provider, provider_user_id)
       VALUES ($1, 'google', $2)
       ON CONFLICT (provider, provider_user_id) DO NOTHING`,
      [user.id, input.providerUserId],
    );
    return user;
  });
}
