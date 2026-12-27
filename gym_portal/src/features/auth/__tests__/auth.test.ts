import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/shared/lib/api-client';
import { isAccount, isTokenPair } from '../api/auth-api';
import {
  mockCheckReset,
  mockContext,
  mockLogin,
  mockMe,
  mockRefresh,
  mockReset,
} from '../api/mock/mock-auth';
import {
  areaOfPath,
  authPath,
  gymHint,
  isPortalPath,
  portalHome,
  safeNext,
} from '../lib/navigation';
import { decodeContext, encodeContext } from '../lib/session';
import {
  identifierKind,
  normalizeIdentifier,
  validateEmail,
  validateLogin,
  validateNewPassword,
} from '../lib/validation';

describe('sign-in form', () => {
  it('accepts an email or a phone number in one field', () => {
    expect(identifierKind(' owner@sample.example ')).toBe('email');
    expect(identifierKind('+251 911 000 101')).toBe('phone');
    expect(identifierKind('0911-000-101')).toBe('phone');
    expect(identifierKind('owner@')).toBeNull();
    expect(identifierKind('12345')).toBeNull();
    expect(normalizeIdentifier('+251 911 000 101')).toBe('0911000101');
    expect(normalizeIdentifier(' owner@sample.example ')).toBe('owner@sample.example');
  });

  it('requires both fields and never alters the password', () => {
    expect(validateLogin('', '')).toEqual({
      identifier: 'identifierRequired',
      password: 'passwordRequired',
    });
    expect(validateLogin('owner@sample.example', '  spaced  ')).toEqual({});
  });

  it('checks new passwords and their confirmation', () => {
    expect(validateNewPassword('Sample-pass-1', 'Sample-pass-1')).toEqual({});
    expect(validateNewPassword('short', 'other')).toEqual({
      password: 'passwordRule',
      confirmPassword: 'confirmMismatch',
    });
    expect(validateEmail('')).toBe('emailRequired');
    expect(validateEmail('nope')).toBe('emailFormat');
  });
});

describe('navigation after sign-in', () => {
  it('sends each role to its dedicated portal', () => {
    expect(portalHome('en', 'OWNER')).toBe('/en/owner/dashboard');
    expect(portalHome('en', 'MANAGER')).toBe('/en/manager/dashboard');
    expect(portalHome('am', 'TRAINER')).toBe('/am/trainer/dashboard');
    expect(portalHome('en', 'MEMBER')).toBe('/en/member/dashboard');
    expect(portalHome('en', 'RECEPTIONIST')).toBe('/en/desk/dashboard');
    expect(portalHome('en', 'PLATFORM_ADMIN')).toBe('/en/admin/dashboard');
  });

  it('returns only to same-site portal paths the role may open (no open redirect)', () => {
    expect(safeNext('/en/owner/payments', 'OWNER')).toBe('/en/owner/payments');
    expect(safeNext('/en/manager/memberships?tab=plans', 'MANAGER')).toBe(
      '/en/manager/memberships?tab=plans'
    );
    expect(safeNext('/en/owner/payments', 'MANAGER')).toBeNull();
    expect(safeNext('/en/desk/check-in', 'RECEPTIONIST')).toBe('/en/desk/check-in');
    expect(safeNext('/en/admin/gym-approvals', 'PLATFORM_ADMIN')).toBe('/en/admin/gym-approvals');
    for (const next of [
      '//evil.example/x',
      'https://evil.example',
      '/en/owner/../../evil',
      '/en/owner/./x',
      '/\\evil.example',
      '/en/owner/%2F%2Fevil',
      '/fr/owner/dashboard',
      '/en/pricing',
      'javascript:alert(1)',
    ])
      expect(safeNext(next, 'OWNER'), next).toBeNull();
    expect(safeNext('/en/owner/payments', 'MEMBER')).toBeNull();
    expect(isPortalPath('/en/member/progress')).toBe(true);
    expect(isPortalPath('/en/desk/check-in')).toBe(true);
    expect(isPortalPath('/en/manager/branches')).toBe(true);
    expect(isPortalPath('/en/admin/gyms')).toBe(true);
    expect(isPortalPath('/en/login')).toBe(false);
    expect(areaOfPath('/am/trainer/clients/1')).toEqual({ locale: 'am', area: 'trainer' });
    expect(areaOfPath('/en/desk')).toEqual({ locale: 'en', area: 'desk' });
  });

  it('keeps only real gym subdomains as the gym someone came from', () => {
    expect(gymHint('sample-gym-a')).toBe('sample-gym-a');
    expect(gymHint('evil.example')).toBeNull();
    expect(gymHint('www')).toBeNull();
    expect(authPath('en', 'continue', { next: '/en/member/dashboard', gym: null })).toBe(
      '/en/login/continue?next=%2Fen%2Fmember%2Fdashboard'
    );
  });

  it('stores the chosen gym and role in a form it can read back safely', () => {
    const value = encodeContext({ id: 'rel-1', role: 'TRAINER' });
    expect(decodeContext(value)).toEqual({ relationshipId: 'rel-1', role: 'TRAINER' });
    expect(decodeContext('SUPERUSER:rel-1')).toBeNull();
    expect(decodeContext('rel-1')).toBeNull();
    expect(decodeContext(undefined)).toBeNull();
  });
});

describe('backend responses', () => {
  it('treats incomplete sign-in responses as failures', () => {
    const tokens = {
      accessToken: 'a',
      accessTokenExpiresIn: 900,
      refreshToken: 'r',
      refreshTokenExpiresIn: 3600,
    };
    const account = {
      user: { id: 'u', fullName: 'Name' },
      mustChangePassword: false,
      relationships: [{ id: 'x', role: 'MEMBER', gym: { id: 'g', name: 'G', subdomain: 'g' } }],
      activeRelationshipId: null,
    };
    expect(isTokenPair(tokens) && isAccount(account)).toBe(true);
    expect(isTokenPair({ ...tokens, refreshToken: '' })).toBe(false);
    expect(isAccount({ ...account, relationships: [{ id: 'x', role: 'GOD', gym: null }] })).toBe(
      false
    );
    expect(isAccount({ ...account, mustChangePassword: undefined })).toBe(false);
  });
});

describe('sample backend (development data)', () => {
  afterEach(() => vi.restoreAllMocks());

  it('answers wrong passwords and unknown accounts the same way, then rate limits', async () => {
    const unknown = await mockLogin('ghost@sample.example', 'x').catch((e) => e);
    expect(unknown).toBeInstanceOf(ApiError);
    expect((unknown as ApiError).body).toEqual({ code: 'INVALID_CREDENTIALS' });
    let last: unknown;
    for (let i = 0; i < 5; i++)
      last = await mockLogin('desk@sample.example', 'wrong').catch((e) => e);
    expect((last as ApiError).status).toBe(429);
    expect(Number((last as ApiError).headers.get('retry-after'))).toBeGreaterThan(0);
  }, 10_000);

  it('rotates refresh tokens and keeps the chosen gym and role', async () => {
    const login = await mockLogin('multi@sample.example', 'Sample-pass-1');
    expect(login.activeRelationshipId).toBeNull();
    await expect(mockContext(login.accessToken, 'rel-1-owner-a')).rejects.toMatchObject({
      status: 403,
    });
    const scoped = await mockContext(login.accessToken, 'rel-2-trainer-a');
    expect((await mockMe(scoped.accessToken)).activeRelationshipId).toBe('rel-2-trainer-a');
    const renewed = await mockRefresh(login.refreshToken);
    expect(renewed.relationship?.id).toBe('rel-2-trainer-a');
    await expect(mockRefresh(login.refreshToken)).rejects.toMatchObject({ status: 401 });
  });

  it('tells invalid, expired and used reset links apart', async () => {
    await expect(mockCheckReset('nonsense')).rejects.toMatchObject({ status: 400 });
    await expect(mockCheckReset('sample-reset-expired')).rejects.toMatchObject({ status: 410 });
    await expect(mockCheckReset('sample-reset-used')).rejects.toMatchObject({ status: 409 });
    await expect(mockReset('sample-reset-valid', 'weak')).rejects.toMatchObject({ status: 400 });
  });

  it('authenticates all six development demo accounts with their expected roles', async () => {
    const cases = [
      ['admin@gmail.com', 'PLATFORM_ADMIN'],
      ['owner@gmail.com', 'OWNER'],
      ['manager@gmail.com', 'MANAGER'],
      ['receptionist@gmail.com', 'RECEPTIONIST'],
      ['trainer@gmail.com', 'TRAINER'],
      ['member@gmail.com', 'MEMBER'],
    ] as const;

    for (const [email, expectedRole] of cases) {
      const res = await mockLogin(email, '12345678');
      expect(res.activeRelationshipId).toBeTruthy();
      expect(res.relationships[0]?.role).toBe(expectedRole);
    }

    const wrong = await mockLogin('member@gmail.com', 'wrongpass').catch((e) => e);
    expect(wrong).toBeInstanceOf(ApiError);
    expect((wrong as ApiError).body).toEqual({ code: 'INVALID_CREDENTIALS' });
  }, 15_000);
});
