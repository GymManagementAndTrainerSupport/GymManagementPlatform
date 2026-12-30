'use server';

import { requirePortalSession } from '@/features/auth';
import { changePassword, getAccount, selectContext } from '@/features/auth/api/auth-api';
import { readSession, saveSession } from '@/features/auth/lib/session';
import { defaultLocale, isLocale } from '@/shared/i18n/config';
import {
  type PasswordChangeFieldErrors,
  type ProfileImageFieldErrors,
  validatePasswordChangeInput,
} from '@/shared/utils/profile-rules';
import {
  DeskProfileUnavailableError,
  updateDeskPersonalInfo,
  updateDeskProfileImage,
} from './services/desk-profile.service';
import type { DeskPersonalInfoFieldErrors, DeskProfileRecord } from './types/desk-profile.types';

export type DeskPersonalSaveActionResult =
  | { ok: true; profile: DeskProfileRecord }
  | { ok: false; errors?: DeskPersonalInfoFieldErrors; message: string };

export type DeskProfileImageActionResult =
  | { ok: true; profile: DeskProfileRecord }
  | { ok: false; errors?: ProfileImageFieldErrors; message: string };

export type DeskPasswordChangeActionResult =
  | { ok: true; message: string }
  | { ok: false; errors?: PasswordChangeFieldErrors; message: string };

const str = (value: unknown, max = 1000) => (typeof value === 'string' ? value.slice(0, max) : '');

async function deskProfileContext(rawLocale: unknown) {
  const locale = typeof rawLocale === 'string' && isLocale(rawLocale) ? rawLocale : defaultLocale;
  const session = await requirePortalSession(locale, 'desk');
  return {
    receptionistId: session.user.id,
    gymId: session.gym?.id,
    gymName: session.gym?.name ?? null,
    sessionFullName: session.user.fullName,
    sessionAvatarUrl: session.user.avatarUrl,
  };
}

export async function saveDeskPersonalInfoAction(args: {
  locale: string;
  input: unknown;
}): Promise<DeskPersonalSaveActionResult> {
  try {
    const ctx = await deskProfileContext(args.locale);
    const raw = (args.input ?? {}) as Record<string, unknown>;
    const res = await updateDeskPersonalInfo(ctx, {
      fullName: str(raw.fullName, 120),
      email: str(raw.email, 160),
      phone: str(raw.phone, 40),
    });
    if (!res.ok) return { ok: false, errors: res.errors, message: res.message };
    return { ok: true, profile: res.profile };
  } catch (error) {
    if (error instanceof DeskProfileUnavailableError) {
      return { ok: false, message: error.message };
    }
    throw error;
  }
}

export async function saveDeskProfileImageAction(args: {
  locale: string;
  avatarUrl: string;
}): Promise<DeskProfileImageActionResult> {
  try {
    const ctx = await deskProfileContext(args.locale);
    const res = await updateDeskProfileImage(ctx, str(args.avatarUrl, 450_000));
    if (!res.ok) return { ok: false, errors: res.errors, message: res.message };
    return { ok: true, profile: res.profile };
  } catch (error) {
    if (error instanceof DeskProfileUnavailableError) {
      return { ok: false, message: error.message };
    }
    throw error;
  }
}

export async function changeDeskPasswordAction(args: {
  locale: string;
  input: unknown;
}): Promise<DeskPasswordChangeActionResult> {
  const locale =
    typeof args.locale === 'string' && isLocale(args.locale) ? args.locale : defaultLocale;
  await requirePortalSession(locale, 'desk');

  const raw = (args.input ?? {}) as Record<string, unknown>;
  const currentPassword = str(raw.currentPassword, 160);
  const newPassword = str(raw.newPassword, 160);
  const confirmPassword = str(raw.confirmPassword, 160);

  const errors = validatePasswordChangeInput({ currentPassword, newPassword, confirmPassword });
  if (Object.keys(errors).length > 0) {
    return { ok: false, errors, message: 'Check the highlighted password fields.' };
  }

  const { accessToken, context } = await readSession();
  if (!accessToken) {
    return { ok: false, message: 'Your session expired. Please sign in again.' };
  }

  const result = await changePassword(accessToken, currentPassword, newPassword);
  if (!result.ok) {
    if (result.reason === 'wrong_password') {
      return {
        ok: false,
        errors: { currentPassword: 'Current password is incorrect.' },
        message: 'Current password is incorrect.',
      };
    }
    if (result.reason === 'weak_password') {
      return {
        ok: false,
        errors: {
          newPassword:
            'New password must be 8–128 characters with at least one letter and one digit.',
        },
        message: 'Choose a stronger password different from your current one.',
      };
    }
    if (result.reason === 'signed_out') {
      return { ok: false, message: 'Your session expired. Please sign in again.' };
    }
    return { ok: false, message: 'Unable to update password right now.' };
  }

  const account = await getAccount(result.tokens.accessToken).catch(() => null);
  const matched = context
    ? account?.relationships.find(
        (rel) => rel.id === context.relationshipId && rel.role === context.role
      )
    : account?.relationships.find((rel) => rel.role === 'RECEPTIONIST');

  if (matched && account && account.activeRelationshipId !== matched.id) {
    const scoped = await selectContext(result.tokens.accessToken, matched.id);
    if (scoped.ok) {
      await saveSession(
        {
          accessToken: scoped.response.accessToken,
          accessTokenExpiresIn: scoped.response.accessTokenExpiresIn,
          refreshToken: result.tokens.refreshToken,
          refreshTokenExpiresIn: result.tokens.refreshTokenExpiresIn,
        },
        scoped.response.relationship
      );
      return { ok: true, message: 'Password updated successfully.' };
    }
  }

  await saveSession(result.tokens, matched ?? undefined);
  return { ok: true, message: 'Password updated successfully.' };
}
