'use server';

import { redirect } from 'next/navigation';
import { defaultLocale, isLocale, type Locale } from '@/shared/i18n/config';
import {
  changePassword,
  getAccount,
  login,
  logout,
  requestPasswordReset,
  resetPassword,
  selectContext,
} from './api/auth-api';
import { authPath, gymHint, isPortalPath, portalHome, safeNext } from './lib/navigation';
import { clearSession, readSession, saveSession } from './lib/session';
import {
  normalizeIdentifier,
  validateEmail,
  validateLogin,
  validateNewPassword,
  type EmailError,
  type LoginErrors,
  type NewPasswordErrors,
} from './lib/validation';
import type { Account, LoginFailure, TokenPair } from './types';

// Sign-in and password recovery (server actions). Tokens are only ever handled here and stored
// in HttpOnly cookies (lib/session.ts). Passwords are never logged or echoed back.

const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === 'string' ? value : '';
};
const localeOf = (form: FormData): Locale => {
  const value = text(form, 'locale');
  return isLocale(value) ? value : defaultLocale;
};
/** `next` and `gym` are carried along, but only in their validated forms. */
const carried = (form: FormData) => ({
  next: isPortalPath(text(form, 'next')) ? text(form, 'next') : null,
  gym: gymHint(text(form, 'gym')),
});

/**
 * After the backend accepted the person: keep the tokens, then scope them to the gym and role
 * when there is only one (or the backend already did). A temporary password comes first.
 */
async function establish(
  locale: Locale,
  tokens: TokenPair,
  account: Account,
  carry: ReturnType<typeof carried>
): Promise<never> {
  // A temporary password opens nothing until it is replaced: no gym or role is kept for it.
  if (account.mustChangePassword) {
    await saveSession(tokens, null);
    redirect(authPath(locale, 'changePassword', carry));
  }
  let active = account.relationships.find((r) => r.id === account.activeRelationshipId) ?? null;
  await saveSession(tokens, active);
  if (!active && account.relationships.length === 1) {
    const scoped = await selectContext(tokens.accessToken, account.relationships[0].id);
    if (scoped.ok) {
      await saveSession(scoped.response, scoped.response.relationship);
      active = scoped.response.relationship;
    }
  }
  if (active) {
    const home = portalHome(locale, active.role);
    if (home) redirect(safeNext(carry.next, active.role) ?? home);
  }
  // Choosing among several or no active relationship: decided on the continue page.
  redirect(authPath(locale, 'continue', carry));
}

export type LoginState = {
  identifier: string;
  errors?: LoginErrors;
  failure?: LoginFailure['code'];
  retryAt?: number | null;
} | null;

export async function signIn(_previous: LoginState, form: FormData): Promise<LoginState> {
  const locale = localeOf(form);
  const identifier = text(form, 'identifier');
  const password = text(form, 'password');
  const errors = validateLogin(identifier, password);
  if (Object.keys(errors).length > 0) return { identifier, errors };

  const result = await login(normalizeIdentifier(identifier), password);
  if (!result.ok) {
    return {
      identifier,
      failure: result.failure.code,
      // When the backend says how long to wait: the moment sign-in opens again.
      retryAt:
        result.failure.code === 'TOO_MANY_ATTEMPTS' && result.failure.retryAfterSeconds
          ? Date.now() + result.failure.retryAfterSeconds * 1000
          : null,
    };
  }
  return establish(locale, result.response, result.response, carried(form));
}

/** The chosen gym and role. The backend checks the relationship and scopes the token to it. */
export async function chooseRelationship(form: FormData): Promise<void> {
  const locale = localeOf(form);
  const { next, gym } = carried(form);
  const { accessToken } = await readSession();
  if (!accessToken) redirect(authPath(locale, 'endSession', { reason: 'expired', next }));
  const result = await selectContext(accessToken, text(form, 'relationshipId'));
  if (!result.ok) {
    if (result.reason === 'signed_out')
      redirect(authPath(locale, 'endSession', { reason: 'expired', next }));
    redirect(
      authPath(locale, 'continue', {
        next,
        gym,
        error: result.reason === 'unavailable_relationship' ? 'unavailable' : 'error',
      })
    );
  }
  const { relationship } = result.response;
  await saveSession(result.response, relationship);
  const home = portalHome(locale, relationship.role);
  redirect(
    home ? (safeNext(next, relationship.role) ?? home) : authPath(locale, 'continue', { gym })
  );
}

/** Cancels the refresh token with the backend, then forgets the session here (FR-ACC-03). */
export async function signOut(form: FormData): Promise<void> {
  const locale = localeOf(form);
  const { refreshToken } = await readSession();
  if (refreshToken) await logout(refreshToken);
  await clearSession();
  redirect(authPath(locale, 'login', { reason: 'signedOut' }));
}

export type ForgotState = {
  email: string;
  error?: EmailError;
  outcome?: 'sent' | 'rate_limited' | 'unavailable';
} | null;

/** Always the same confirmation, whether or not the address has an account. */
export async function sendResetLink(_previous: ForgotState, form: FormData): Promise<ForgotState> {
  const email = text(form, 'email');
  const error = validateEmail(email);
  if (error) return { email, error };
  return { email, outcome: await requestPasswordReset(email.trim()) };
}

export type ResetState = {
  errors?: NewPasswordErrors;
  outcome?: 'invalid' | 'expired' | 'used' | 'weak_password' | 'error';
} | null;

/** Success redirects to the login page; nothing claims success before the backend confirms. */
export async function completeReset(_previous: ResetState, form: FormData): Promise<ResetState> {
  const locale = localeOf(form);
  const token = text(form, 'token');
  const password = text(form, 'password');
  const errors = validateNewPassword(password, text(form, 'confirmPassword'));
  if (Object.keys(errors).length > 0) return { errors };
  if (!token) return { outcome: 'invalid' };
  const result = await resetPassword(token, password);
  if (!result.ok) return { outcome: result.reason };
  // The backend cancels every session of the account; this browser's one goes too.
  await clearSession();
  redirect(authPath(locale, 'resetPassword', { done: '1' }));
}

export type ChangeState = {
  errors?: NewPasswordErrors;
  wrongPassword?: boolean;
  outcome?: 'weak_password' | 'error';
} | null;

/** First login with a temporary password (FR-ACC-06): nothing else is reachable before this. */
export async function replaceTemporaryPassword(
  _previous: ChangeState,
  form: FormData
): Promise<ChangeState> {
  const locale = localeOf(form);
  const { next, gym } = carried(form);
  const current = text(form, 'currentPassword');
  const password = text(form, 'password');
  const errors = validateNewPassword(password, text(form, 'confirmPassword'));
  if (!current) return { errors, wrongPassword: true };
  if (Object.keys(errors).length > 0) return { errors };
  const { accessToken } = await readSession();
  if (!accessToken) redirect(authPath(locale, 'endSession', { reason: 'expired' }));
  const result = await changePassword(accessToken, current, password);
  if (!result.ok) {
    if (result.reason === 'signed_out')
      redirect(authPath(locale, 'endSession', { reason: 'expired' }));
    if (result.reason === 'wrong_password') return { wrongPassword: true };
    return { outcome: result.reason };
  }
  // New tokens: continue exactly as after signing in.
  const account = await getAccount(result.tokens.accessToken).catch(() => null);
  if (!account) redirect(authPath(locale, 'endSession', { reason: 'expired' }));
  return establish(locale, result.tokens, account, { next, gym });
}
