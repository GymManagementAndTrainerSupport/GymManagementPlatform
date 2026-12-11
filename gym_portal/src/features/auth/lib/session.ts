import { cookies } from 'next/headers';
import { isRole, type Relationship, type Role, type TokenPair } from '../types';

// The signed-in session lives in HttpOnly cookies on the platform's own host (no Domain
// attribute, so gym websites on subdomains never receive them). Browser JavaScript can't read
// the tokens; server actions, server components and the proxy can. The backend stays the only
// authority: these cookies just carry what it issued.

export const ACCESS_COOKIE = 'gp_access';
export const REFRESH_COOKIE = 'gp_refresh';
/** Which gym relationship and role the access token is scoped to, for navigation only. */
export const CONTEXT_COOKIE = 'gp_context';

const base = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
};

export type SessionContext = { relationshipId: string; role: Role };

export const encodeContext = (relationship: Pick<Relationship, 'id' | 'role'>) =>
  `${relationship.role}:${relationship.id}`;

export function decodeContext(value: string | undefined): SessionContext | null {
  if (!value) return null;
  const index = value.indexOf(':');
  const role = value.slice(0, index);
  const relationshipId = value.slice(index + 1);
  return index > 0 && isRole(role) && relationshipId ? { role, relationshipId } : null;
}

type CookieWriter = {
  set: (name: string, value: string, options: typeof base & { maxAge: number }) => unknown;
  delete: (name: string) => unknown;
};

/** Stores tokens (and the chosen gym and role, when there is one) on a cookie store. */
export function writeSession(
  store: CookieWriter,
  tokens: Pick<TokenPair, 'accessToken' | 'accessTokenExpiresIn'> &
    Partial<Pick<TokenPair, 'refreshToken' | 'refreshTokenExpiresIn'>>,
  relationship: Pick<Relationship, 'id' | 'role'> | null | undefined
) {
  store.set(ACCESS_COOKIE, tokens.accessToken, { ...base, maxAge: tokens.accessTokenExpiresIn });
  if (tokens.refreshToken && tokens.refreshTokenExpiresIn)
    store.set(REFRESH_COOKIE, tokens.refreshToken, {
      ...base,
      maxAge: tokens.refreshTokenExpiresIn,
    });
  if (relationship)
    store.set(CONTEXT_COOKIE, encodeContext(relationship), {
      ...base,
      maxAge: tokens.refreshTokenExpiresIn ?? 7 * 24 * 60 * 60,
    });
  else if (relationship === null) store.delete(CONTEXT_COOKIE);
}

export function clearSessionOn(store: Pick<CookieWriter, 'delete'>) {
  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE, CONTEXT_COOKIE]) store.delete(name);
}

type SessionTokens = Parameters<typeof writeSession>[1];

/** For server actions and route handlers (the only places cookies can be written). */
export async function saveSession(
  tokens: SessionTokens,
  relationship: Pick<Relationship, 'id' | 'role'> | null | undefined
) {
  writeSession(await cookies(), tokens, relationship);
}

export async function clearSession() {
  clearSessionOn(await cookies());
}

export async function readSession() {
  const store = await cookies();
  return {
    accessToken: store.get(ACCESS_COOKIE)?.value ?? null,
    refreshToken: store.get(REFRESH_COOKIE)?.value ?? null,
    context: decodeContext(store.get(CONTEXT_COOKIE)?.value),
  };
}
