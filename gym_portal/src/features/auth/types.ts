// Signing in and recovering a password. The backend (gym_services) has no authentication yet:
// these are the shapes of the PROPOSED contract in api/auth-api.ts, not an existing one.

/** Roles a person can hold through a relationship with a gym (or with the platform). */
export const ROLES = [
  'PLATFORM_ADMIN',
  'OWNER',
  'MANAGER',
  'RECEPTIONIST',
  'TRAINER',
  'MEMBER',
] as const;
export type Role = (typeof ROLES)[number];
export const isRole = (value: unknown): value is Role =>
  typeof value === 'string' && (ROLES as readonly string[]).includes(value);

/**
 * One relationship between the signed-in person and a gym, with the role it gives
 * (FR-ACC-13). Platform administrators have one without a gym.
 */
export type Relationship = {
  id: string;
  role: Role;
  gym: { id: string; name: string; subdomain: string } | null;
};

/** Tokens issued by the backend. Kept in HttpOnly cookies only; never sent to the browser's JS. */
export type TokenPair = {
  accessToken: string;
  /** Seconds until the access token expires. */
  accessTokenExpiresIn: number;
  refreshToken: string;
  refreshTokenExpiresIn: number;
};

/** Who is signed in and what they may continue as. */
export type Account = {
  user: { id: string; fullName: string; avatarUrl?: string | null };
  /** A temporary password must be replaced before anything else (FR-ACC-06). */
  mustChangePassword: boolean;
  /** Only active relationships with active gyms. */
  relationships: Relationship[];
  /** The gym and role the current access token is scoped to, if one was chosen. */
  activeRelationshipId: string | null;
};

export type LoginResponse = TokenPair & Account;

/** The access token rescoped to one relationship (FR-ACC-14). */
export type ContextResponse = Pick<TokenPair, 'accessToken' | 'accessTokenExpiresIn'> & {
  relationship: Relationship;
};

export type LoginFailure =
  | { code: 'INVALID_CREDENTIALS' }
  | { code: 'ACCOUNT_DEACTIVATED' }
  /** Seconds to wait, when the backend says. */
  | { code: 'TOO_MANY_ATTEMPTS'; retryAfterSeconds: number | null }
  | { code: 'VALIDATION' }
  | { code: 'UNAVAILABLE' };

export type ResetTokenState = 'valid' | 'invalid' | 'expired' | 'used';
