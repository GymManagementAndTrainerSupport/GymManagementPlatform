// ⚠️ DEVELOPMENT SAMPLE DATA — not authentication. Loaded only when mock data is enabled (see
// shared/lib/mock-data.ts; never in production builds) and only through api/auth-api.ts, so the
// sign-in screens can be built and tested before gym_services has an auth module. Accounts,
// tokens and reset links below are samples kept in memory; nothing here protects anything.
// Delete this folder once the backend implements the contract in api/auth-api.ts.
//
// Sample accounts (password Sample-pass-1 unless noted; email or phone both work):
//   owner@sample.example     0911000101   Owner of Sample Gym A (one relationship)
//   multi@sample.example     0911000102   Member + Trainer at Sample Gym A, Member at Sample Gym B
//   (phone only)             0911000103   Member at Sample Gym B; temporary password Temp-pass-1,
//                                         must be changed at first login
//   desk@sample.example      0911000104   Receptionist at Sample Gym A (no portal yet)
//   admin@sample.example     0911000105   Platform administrator (no portal yet)
//   none@sample.example      0911000106   No active gym relationship
//   deactivated@sample.example            Deactivated account
// Five wrong passwords for one account: 429 with Retry-After 60.
// Reset links: /reset-password?token=sample-reset-valid (owner@, re-armed by requesting a link
// for owner@sample.example), sample-reset-expired, sample-reset-used, anything else is invalid.
import { randomBytes } from 'node:crypto';
import { ApiError } from '@/shared/lib/api-client';
import { normalizePhone, passwordOk } from '@/shared/utils/field-rules';
import type { Account, ContextResponse, LoginResponse, Relationship, TokenPair } from '../../types';
import { DEMO_ACCOUNTS } from './demo-accounts';

const ACCESS_SECONDS = 15 * 60;
const REFRESH_SECONDS = 7 * 24 * 60 * 60;
const MAX_FAILURES = 5;
const LOCK_SECONDS = 60;

type SampleUser = {
  id: string;
  fullName: string;
  avatarUrl?: string | null;
  email: string | null;
  phone: string;
  password: string;
  mustChangePassword: boolean;
  active: boolean;
  relationships: Relationship[];
};

const gymA = { id: 'mock-gym-a', name: 'Sample Gym A', subdomain: 'sample-gym-a' };
const gymB = { id: 'mock-gym-b', name: 'Sample Gym B', subdomain: 'sample-gym-b' };
const PASSWORD = 'Sample-pass-1';

function sampleUsers(): SampleUser[] {
  const user = (
    n: number,
    fullName: string,
    email: string | null,
    relationships: Relationship[],
    extra: Partial<SampleUser> = {}
  ): SampleUser => ({
    id: `sample-user-${n}`,
    fullName,
    email,
    phone: `091100010${n}`,
    password: PASSWORD,
    mustChangePassword: false,
    active: true,
    relationships,
    ...extra,
  });
  return [
    ...DEMO_ACCOUNTS.map((demo) => ({
      id: demo.id,
      fullName: demo.fullName,
      avatarUrl: demo.avatarUrl ?? null,
      email: demo.email,
      phone: demo.phone,
      password: demo.password,
      mustChangePassword: false,
      active: true,
      relationships: demo.relationships,
    })),
    user(1, 'Sample Owner', 'owner@sample.example', [
      { id: 'rel-1-owner-a', role: 'OWNER', gym: gymA },
    ]),
    user(2, 'Sample Multi', 'multi@sample.example', [
      { id: 'rel-2-member-a', role: 'MEMBER', gym: gymA },
      { id: 'rel-2-trainer-a', role: 'TRAINER', gym: gymA },
      { id: 'rel-2-member-b', role: 'MEMBER', gym: gymB },
    ]),
    user(3, 'Sample Phone Member', null, [{ id: 'rel-3-member-b', role: 'MEMBER', gym: gymB }], {
      password: 'Temp-pass-1',
      mustChangePassword: true,
    }),
    user(4, 'Sample Receptionist', 'desk@sample.example', [
      { id: 'rel-4-desk-a', role: 'RECEPTIONIST', gym: gymA },
    ]),
    user(5, 'Sample Admin', 'admin@sample.example', [
      { id: 'rel-5-admin', role: 'PLATFORM_ADMIN', gym: null },
    ]),
    user(6, 'Sample Without Gym', 'none@sample.example', []),
    user(
      7,
      'Sample Deactivated',
      'deactivated@sample.example',
      [{ id: 'rel-7-member-a', role: 'MEMBER', gym: gymA }],
      { active: false }
    ),
  ];
}

type Session = { userId: string; relationshipId: string | null; expiresAt: number };
type Store = {
  users: SampleUser[];
  access: Map<string, Session>;
  refresh: Map<string, Session>;
  failures: Map<string, { count: number; lockedUntil: number }>;
  resets: Map<string, { userId: string; expiresAt: number; used: boolean }>;
};

// On globalThis so server actions, the proxy and hot reloads share one store.
const store: Store = ((globalThis as { __mockAuthStoreV4?: Store }).__mockAuthStoreV4 ??= {
  users: sampleUsers(),
  access: new Map(),
  refresh: new Map(),
  failures: new Map(),
  resets: new Map([
    ['sample-reset-valid', { userId: 'sample-user-1', expiresAt: Infinity, used: false }],
    ['sample-reset-expired', { userId: 'sample-user-1', expiresAt: 0, used: false }],
    ['sample-reset-used', { userId: 'sample-user-1', expiresAt: Infinity, used: true }],
  ]),
});

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function fail(status: number, code: string, headers?: Record<string, string>): never {
  throw new ApiError(status, '/auth/…', { code }, new Headers(headers));
}

const token = () => randomBytes(24).toString('base64url');

function findUser(identifier: string): SampleUser | undefined {
  const value = identifier.trim();
  if (value.includes('@')) return store.users.find((u) => u.email === value.toLowerCase());
  const phone = normalizePhone(value);
  return store.users.find((u) => u.phone === phone);
}

function issue(user: SampleUser, relationshipId: string | null): TokenPair {
  const accessToken = token();
  const refreshToken = token();
  store.access.set(accessToken, {
    userId: user.id,
    relationshipId,
    expiresAt: Date.now() + ACCESS_SECONDS * 1000,
  });
  store.refresh.set(refreshToken, {
    userId: user.id,
    relationshipId,
    expiresAt: Date.now() + REFRESH_SECONDS * 1000,
  });
  return {
    accessToken,
    accessTokenExpiresIn: ACCESS_SECONDS,
    refreshToken,
    refreshTokenExpiresIn: REFRESH_SECONDS,
  };
}

const account = (user: SampleUser, relationshipId: string | null): Account => ({
  user: {
    id: user.id,
    fullName: user.fullName,
    ...(user.avatarUrl ? { avatarUrl: user.avatarUrl } : {}),
  },
  mustChangePassword: user.mustChangePassword,
  relationships: user.relationships,
  activeRelationshipId: relationshipId,
});

function sessionUser(accessToken: string): { user: SampleUser; session: Session } {
  const session = store.access.get(accessToken);
  if (!session || session.expiresAt < Date.now()) fail(401, 'SESSION_EXPIRED');
  const user = store.users.find((u) => u.id === session.userId);
  if (!user || !user.active) fail(401, 'ACCOUNT_DEACTIVATED');
  return { user, session };
}

/** Cancels every session of a user (password reset, deactivation). */
function revokeAll(userId: string) {
  for (const map of [store.access, store.refresh])
    for (const [key, value] of map) if (value.userId === userId) map.delete(key);
}

export async function mockLogin(identifier: string, password: string): Promise<LoginResponse> {
  await wait(500);
  const key = identifier.trim().toLowerCase();
  const failures = store.failures.get(key);
  if (failures && failures.lockedUntil > Date.now())
    fail(429, 'TOO_MANY_ATTEMPTS', {
      'retry-after': String(Math.ceil((failures.lockedUntil - Date.now()) / 1000)),
    });
  const user = findUser(identifier);
  if (!user || user.password !== password) {
    const count =
      (failures?.lockedUntil && failures.lockedUntil <= Date.now() ? 0 : (failures?.count ?? 0)) +
      1;
    const locked = count >= MAX_FAILURES;
    store.failures.set(key, {
      count: locked ? 0 : count,
      lockedUntil: locked ? Date.now() + LOCK_SECONDS * 1000 : 0,
    });
    if (locked) fail(429, 'TOO_MANY_ATTEMPTS', { 'retry-after': String(LOCK_SECONDS) });
    fail(401, 'INVALID_CREDENTIALS');
  }
  store.failures.delete(key);
  if (!user.active) fail(403, 'ACCOUNT_DEACTIVATED');
  // One relationship: the token is scoped to it straight away (not while a temporary password
  // still has to be replaced).
  const only =
    user.relationships.length === 1 && !user.mustChangePassword ? user.relationships[0].id : null;
  return { ...issue(user, only), ...account(user, only) };
}

export async function mockMe(accessToken: string): Promise<Account> {
  await wait(150);
  const { user, session } = sessionUser(accessToken);
  return account(user, session.relationshipId);
}

export async function mockContext(
  accessToken: string,
  relationshipId: string
): Promise<ContextResponse> {
  await wait(250);
  const { user, session } = sessionUser(accessToken);
  if (user.mustChangePassword) fail(403, 'PASSWORD_CHANGE_REQUIRED');
  const relationship = user.relationships.find((r) => r.id === relationshipId);
  if (!relationship) fail(403, 'RELATIONSHIP_UNAVAILABLE');
  const accessToken2 = token();
  store.access.set(accessToken2, {
    userId: user.id,
    relationshipId,
    expiresAt: Date.now() + ACCESS_SECONDS * 1000,
  });
  // The refresh tokens of this session now carry the chosen context too.
  for (const value of store.refresh.values())
    if (value.userId === session.userId) value.relationshipId = relationshipId;
  return { accessToken: accessToken2, accessTokenExpiresIn: ACCESS_SECONDS, relationship };
}

export async function mockRefresh(
  refreshToken: string
): Promise<TokenPair & { relationship: Relationship | null }> {
  await wait(150);
  const session = store.refresh.get(refreshToken);
  if (!session || session.expiresAt < Date.now()) fail(401, 'SESSION_EXPIRED');
  store.refresh.delete(refreshToken); // rotation: the old refresh token is spent
  const user = store.users.find((u) => u.id === session.userId);
  if (!user || !user.active) fail(401, 'ACCOUNT_DEACTIVATED');
  const relationship = user.relationships.find((r) => r.id === session.relationshipId) ?? null;
  return { ...issue(user, relationship?.id ?? null), relationship };
}

export async function mockLogout(refreshToken: string): Promise<void> {
  store.refresh.delete(refreshToken);
}

export async function mockForgot(email: string): Promise<void> {
  await wait(500);
  const user = findUser(email);
  // Lets the sample valid link be tried again. No email is sent: there is no mail service.
  if (user?.id === 'sample-user-1')
    store.resets.set('sample-reset-valid', { userId: user.id, expiresAt: Infinity, used: false });
}

function resetFor(resetToken: string) {
  const reset = store.resets.get(resetToken);
  if (!reset) fail(400, 'TOKEN_INVALID');
  if (reset.used) fail(409, 'TOKEN_USED');
  if (reset.expiresAt < Date.now()) fail(410, 'TOKEN_EXPIRED');
  return reset;
}

export async function mockCheckReset(resetToken: string): Promise<{ state: 'valid' }> {
  await wait(200);
  resetFor(resetToken);
  return { state: 'valid' };
}

export async function mockReset(resetToken: string, password: string): Promise<void> {
  await wait(500);
  const reset = resetFor(resetToken);
  if (!passwordOk(password)) fail(400, 'VALIDATION');
  const user = store.users.find((u) => u.id === reset.userId);
  if (!user) fail(400, 'TOKEN_INVALID');
  user.password = password;
  user.mustChangePassword = false;
  reset.used = true;
  revokeAll(user.id);
}

export async function mockVerifyPassword(accessToken: string, password: string): Promise<boolean> {
  await wait(150);
  const { user } = sessionUser(accessToken);
  return Boolean(password) && user.password === password;
}

export async function mockChangePassword(
  accessToken: string,
  currentPassword: string,
  newPassword: string
): Promise<TokenPair> {
  await wait(500);
  const { user } = sessionUser(accessToken);
  if (user.password !== currentPassword) fail(400, 'WRONG_PASSWORD');
  if (!passwordOk(newPassword) || newPassword === currentPassword) fail(400, 'VALIDATION');
  user.password = newPassword;
  user.mustChangePassword = false;
  revokeAll(user.id);
  const only = user.relationships.length === 1 ? user.relationships[0].id : null;
  return issue(user, only);
}
