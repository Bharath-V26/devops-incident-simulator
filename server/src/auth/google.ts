import { OAuth2Client } from 'google-auth-library';
import { config } from '../config.js';

/**
 * Verifies a Google ID token against Google's public keys and returns the
 * essential identity fields. Google sign-in is disabled if GOOGLE_CLIENT_ID
 * is unset.
 */

const client = config.google.clientId ? new OAuth2Client(config.google.clientId) : null;

export interface GoogleIdentity {
  providerUserId: string; // Google 'sub'
  email: string;
  emailVerified: boolean;
  name?: string;
  picture?: string;
}

export function googleEnabled(): boolean {
  return client !== null;
}

export async function verifyGoogleIdToken(idToken: string): Promise<GoogleIdentity> {
  if (!client) throw new Error('Google sign-in is not configured');

  const ticket = await client.verifyIdToken({
    idToken,
    audience: config.google.clientId,
  });
  const payload = ticket.getPayload();
  if (!payload || !payload.sub || !payload.email) {
    throw new Error('invalid Google ID token');
  }

  return {
    providerUserId: payload.sub,
    email: payload.email,
    emailVerified: Boolean(payload.email_verified),
    name: payload.name,
    picture: payload.picture,
  };
}
