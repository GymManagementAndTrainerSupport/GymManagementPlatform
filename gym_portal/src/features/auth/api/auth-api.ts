import { ApiError, apiClient } from '@/shared/lib/api-client';
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import {
  isRole,
  type Account,
  type ContextResponse,
  type LoginFailure,
  type LoginResponse,
  type Relationship,
  type ResetTokenState,
  type TokenPair,
} from '../types';

// Authentication calls (server only: tokens never reach browser JavaScript; see lib/session.ts).
//
// TODO(api): PROPOSED CONTRACT. gym_services has no authentication yet (the auth, identity and
// tenancy modules are empty, there is no OpenAPI document, and `User` holds a single gymId and
// role, so one account can't hold several gym relationships as BR-ACC-01 / FR-ACC-13 require).
// Every endpoint below is what this frontend expects, to be confirmed by the backend team:
//
//   POST /auth/login                 { identifier, password }   identifier: email or phone
//        -> 200 LoginResponse (tokens + account; access token not yet scoped to a gym)
//        -> 401 { code: 'INVALID_CREDENTIALS' }  same answer for unknown accounts (no enumeration)
//        -> 403 { code: 'ACCOUNT_DEACTIVATED' }  only after the password was verified
//        -> 429 { code: 'TOO_MANY_ATTEMPTS' } + Retry-After: seconds  (per IP and per account,
//           Redis-backed: FR-ACC-11, NFR-16)
//   GET  /auth/me                    Authorization: Bearer
//        -> 200 Account; 401 when the token is invalid, expired or the account deactivated
//   POST /auth/context               { relationshipId }, Authorization: Bearer
//        -> 200 ContextResponse: an access token scoped to that gym and role (FR-ACC-14);
//           the backend checks the relationship belongs to the user and is active
//        -> 403 { code: 'RELATIONSHIP_UNAVAILABLE' }
//   POST /auth/refresh               { refreshToken }
//        -> 200 TokenPair & { relationship: Relationship | null } (rotated refresh token,
//           same gym and role as before: FR-ACC-02)
//        -> 401 { code: 'SESSION_EXPIRED' | 'ACCOUNT_DEACTIVATED' } (FR-ACC-15)
//   POST /auth/logout                { refreshToken }  -> 204, refresh token cancelled (FR-ACC-03)
//   POST /auth/password/forgot       { email }  -> 202 always, whether or not the account exists
//        (FR-ACC-04); 429 when rate limited. The emailed link opens
//        {platform}/{locale}/reset-password?token={token}; single-use, short-lived (Redis).
//   POST /auth/password/reset/check  { token }  -> 200 { state: 'valid' }
//        -> 410 { code: 'TOKEN_EXPIRED' }, 409 { code: 'TOKEN_USED' }, 400 { code: 'TOKEN_INVALID' }
//   POST /auth/password/reset        { token, password }  -> 204, all sessions cancelled
//        -> same token errors; 400 { code: 'VALIDATION', fieldErrors: { password } }
//   POST /auth/password/change       { currentPassword, newPassword }, Authorization: Bearer
//        -> 200 TokenPair with mustChangePassword cleared (first login with a temporary
//           password, FR-ACC-06); 400 { code: 'WRONG_PASSWORD' | 'VALIDATION' }
//
// Also missing: email invitation / activation (FR-ACC-05) and the permission matrix (FR-ACC-12).

const mock = () => import('./mock/mock-auth');
const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
const codeOf = (error: unknown) =>
  error instanceof ApiError ? (error.body as { code?: unknown } | null)?.code : undefined;

/** Retry-After in seconds (the header may also be an HTTP date). */
function retryAfter(error: ApiError): number | null {
  const value = error.headers.get('retry-after');
  if (!value) return null;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, Math.ceil(seconds));
  const date = Date.parse(value);
  return Number.isNaN(date) ? null : Math.max(0, Math.ceil((date - Date.now()) / 1000));
}

// Responses are checked before use: an incomplete one never counts as signed in.
const isString = (value: unknown): value is string => typeof value === 'string' && value !== '';
const isSeconds = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0;

function isRelationship(value: unknown): value is Relationship {
  const r = value as Relationship | null;
  if (!r || !isString(r.id) || !isRole(r.role)) return false;
  if (r.gym === null) return r.role === 'PLATFORM_ADMIN';
  return !!r.gym && isString(r.gym.id) && isString(r.gym.name) && isString(r.gym.subdomain);
}

export function isTokenPair(value: unknown): value is TokenPair {
  const t = value as TokenPair | null;
  return (
    !!t &&
    isString(t.accessToken) &&
    isSeconds(t.accessTokenExpiresIn) &&
    isString(t.refreshToken) &&
    isSeconds(t.refreshTokenExpiresIn)
  );
}

export function isAccount(value: unknown): value is Account {
  const a = value as Account | null;
  return (
    !!a &&
    !!a.user &&
    isString(a.user.id) &&
    typeof a.user.fullName === 'string' &&
    (a.user.avatarUrl === undefined ||
      a.user.avatarUrl === null ||
      typeof a.user.avatarUrl === 'string') &&
    typeof a.mustChangePassword === 'boolean' &&
    Array.isArray(a.relationships) &&
    a.relationships.every(isRelationship) &&
    (a.activeRelationshipId === null || isString(a.activeRelationshipId))
  );
}

export type LoginResult =
  { ok: true; response: LoginResponse } | { ok: false; failure: LoginFailure };

/** Never logs: the request carries the password. */
export async function login(identifier: string, password: string): Promise<LoginResult> {
  try {
    const response: unknown = isMockDataEnabled()
      ? await (await mock()).mockLogin(identifier, password)
      : await apiClient.post<LoginResponse>('/auth/login', { identifier, password });
    if (!isTokenPair(response) || !isAccount(response)) {
      console.error('Login: unexpected response shape from the backend');
      return { ok: false, failure: { code: 'UNAVAILABLE' } };
    }
    return { ok: true, response };
  } catch (error) {
    if (!(error instanceof ApiError)) return { ok: false, failure: { code: 'UNAVAILABLE' } };
    if (error.status === 429)
      return {
        ok: false,
        failure: { code: 'TOO_MANY_ATTEMPTS', retryAfterSeconds: retryAfter(error) },
      };
    const code = codeOf(error);
    if (error.status === 401) return { ok: false, failure: { code: 'INVALID_CREDENTIALS' } };
    if (error.status === 403 && code === 'ACCOUNT_DEACTIVATED')
      return { ok: false, failure: { code: 'ACCOUNT_DEACTIVATED' } };
    if (error.status === 400) return { ok: false, failure: { code: 'VALIDATION' } };
    return { ok: false, failure: { code: 'UNAVAILABLE' } };
  }
}

/** The signed-in account, or null when the access token is no longer accepted. */
export async function getAccount(accessToken: string): Promise<Account | null> {
  try {
    const account: unknown = isMockDataEnabled()
      ? await (await mock()).mockMe(accessToken)
      : await apiClient.get<Account>('/auth/me', {
          headers: bearer(accessToken),
          cache: 'no-store',
        });
    if (!isAccount(account)) throw new Error('Unexpected /auth/me response');
    return account;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) return null;
    throw error;
  }
}

export type ContextResult =
  | { ok: true; response: ContextResponse }
  | { ok: false; reason: 'unavailable_relationship' | 'signed_out' | 'error' };

export async function selectContext(
  accessToken: string,
  relationshipId: string
): Promise<ContextResult> {
  try {
    const response = (
      isMockDataEnabled()
        ? await (await mock()).mockContext(accessToken, relationshipId)
        : await apiClient.post<ContextResponse>(
            '/auth/context',
            { relationshipId },
            bearer(accessToken)
          )
    ) as ContextResponse | null;
    if (
      !response ||
      !isString(response.accessToken) ||
      !isSeconds(response.accessTokenExpiresIn) ||
      !isRelationship(response.relationship) ||
      response.relationship.id !== relationshipId
    ) {
      console.error('Context: unexpected response shape from the backend');
      return { ok: false, reason: 'error' };
    }
    return { ok: true, response };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401)
      return { ok: false, reason: 'signed_out' };
    if (error instanceof ApiError && error.status === 403)
      return { ok: false, reason: 'unavailable_relationship' };
    return { ok: false, reason: 'error' };
  }
}

export type RefreshResult =
  | { ok: true; tokens: TokenPair; relationship: Relationship | null }
  | { ok: false; reason: 'expired' | 'deactivated' | 'error' };

/** Rotates the refresh token (FR-ACC-02). The old one stops working. */
export async function refresh(refreshToken: string): Promise<RefreshResult> {
  try {
    const response = (
      isMockDataEnabled()
        ? await (await mock()).mockRefresh(refreshToken)
        : await apiClient.post<TokenPair & { relationship: Relationship | null }>('/auth/refresh', {
            refreshToken,
          })
    ) as (TokenPair & { relationship: Relationship | null }) | null;
    if (
      !isTokenPair(response) ||
      !(response.relationship === null || isRelationship(response.relationship))
    )
      return { ok: false, reason: 'error' };
    const { relationship, ...tokens } = response;
    return { ok: true, tokens, relationship };
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403))
      return {
        ok: false,
        reason: codeOf(error) === 'ACCOUNT_DEACTIVATED' ? 'deactivated' : 'expired',
      };
    return { ok: false, reason: 'error' };
  }
}

/** Cancels the refresh token (FR-ACC-03). Signing out locally happens either way. */
export async function logout(refreshToken: string): Promise<void> {
  try {
    if (isMockDataEnabled()) await (await mock()).mockLogout(refreshToken);
    else await apiClient.post<void>('/auth/logout', { refreshToken });
  } catch (error) {
    console.error(
      'Logout: the backend did not confirm',
      error instanceof ApiError ? error.status : ''
    );
  }
}

/** The same answer whether or not the address has an account. */
export async function requestPasswordReset(
  email: string
): Promise<'sent' | 'rate_limited' | 'unavailable'> {
  try {
    if (isMockDataEnabled()) await (await mock()).mockForgot(email);
    else await apiClient.post<void>('/auth/password/forgot', { email });
    return 'sent';
  } catch (error) {
    if (error instanceof ApiError && error.status === 429) return 'rate_limited';
    // A 4xx about the address itself must not reveal anything: still "sent".
    if (error instanceof ApiError && error.status >= 400 && error.status < 500) return 'sent';
    return 'unavailable';
  }
}

function tokenState(error: unknown): ResetTokenState | null {
  if (!(error instanceof ApiError)) return null;
  const code = codeOf(error);
  if (code === 'TOKEN_EXPIRED' || error.status === 410) return 'expired';
  if (code === 'TOKEN_USED') return 'used';
  if (code === 'TOKEN_INVALID' || error.status === 404) return 'invalid';
  return null;
}

/** Whether a reset link can still be used. Throws when the backend can't be reached. */
export async function checkResetToken(token: string): Promise<ResetTokenState> {
  try {
    if (isMockDataEnabled()) await (await mock()).mockCheckReset(token);
    else await apiClient.post<{ state: 'valid' }>('/auth/password/reset/check', { token });
    return 'valid';
  } catch (error) {
    const state = tokenState(error);
    if (state) return state;
    throw error;
  }
}

export type ResetResult =
  | { ok: true }
  | { ok: false; reason: Exclude<ResetTokenState, 'valid'> | 'weak_password' | 'error' };

/** Never logs: the request carries the new password. */
export async function resetPassword(token: string, password: string): Promise<ResetResult> {
  try {
    if (isMockDataEnabled()) await (await mock()).mockReset(token, password);
    else await apiClient.post<void>('/auth/password/reset', { token, password });
    return { ok: true };
  } catch (error) {
    const state = tokenState(error);
    if (state && state !== 'valid') return { ok: false, reason: state };
    if (error instanceof ApiError && codeOf(error) === 'VALIDATION')
      return { ok: false, reason: 'weak_password' };
    return { ok: false, reason: 'error' };
  }
}

export async function verifyCurrentPassword(
  accessToken: string,
  password: string
): Promise<boolean> {
  if (!isMockDataEnabled()) return false;
  try {
    return await (await mock()).mockVerifyPassword(accessToken, password);
  } catch {
    return false;
  }
}

export type ChangeResult =
  | { ok: true; tokens: TokenPair }
  | { ok: false; reason: 'wrong_password' | 'weak_password' | 'signed_out' | 'error' };

/** Replaces a temporary password (FR-ACC-06). Never logs: the request carries both passwords. */
export async function changePassword(
  accessToken: string,
  currentPassword: string,
  newPassword: string
): Promise<ChangeResult> {
  try {
    const tokens: unknown = isMockDataEnabled()
      ? await (await mock()).mockChangePassword(accessToken, currentPassword, newPassword)
      : await apiClient.post<TokenPair>(
          '/auth/password/change',
          { currentPassword, newPassword },
          bearer(accessToken)
        );
    if (!isTokenPair(tokens)) return { ok: false, reason: 'error' };
    return { ok: true, tokens };
  } catch (error) {
    const code = codeOf(error);
    if (code === 'WRONG_PASSWORD') return { ok: false, reason: 'wrong_password' };
    if (code === 'VALIDATION') return { ok: false, reason: 'weak_password' };
    if (error instanceof ApiError && error.status === 401)
      return { ok: false, reason: 'signed_out' };
    return { ok: false, reason: 'error' };
  }
}
