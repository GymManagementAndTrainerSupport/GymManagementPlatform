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
  MemberProfileUnavailableError,
  updateMemberFitnessProfile,
  updateMemberPersonalInfo,
  updateMemberProfileImage,
} from './services/member-profile.service';
import type {
  FitnessExperienceLevel,
  MemberFitnessProfileFieldErrors,
  MemberGender,
  MemberPersonalInfoFieldErrors,
  MemberProfileRecord,
} from './types/member-profile.types';

export type MemberPersonalSaveActionResult =
  | { ok: true; profile: MemberProfileRecord }
  | { ok: false; errors?: MemberPersonalInfoFieldErrors; message: string };

export type MemberFitnessSaveActionResult =
  | { ok: true; profile: MemberProfileRecord }
  | { ok: false; errors?: MemberFitnessProfileFieldErrors; message: string };

export type MemberProfileImageActionResult =
  | { ok: true; profile: MemberProfileRecord }
  | { ok: false; errors?: ProfileImageFieldErrors; message: string };

export type MemberPasswordChangeActionResult =
  | { ok: true; message: string }
  | { ok: false; errors?: PasswordChangeFieldErrors; message: string };

const str = (value: unknown, max = 1000) => (typeof value === 'string' ? value.slice(0, max) : '');
const strArray = (value: unknown, maxItems = 20): string[] =>
  Array.isArray(value)
    ? value
        .filter((item): item is string => typeof item === 'string')
        .slice(0, maxItems)
        .map((item) => item.slice(0, 80))
    : [];

function parseGender(value: unknown): MemberGender {
  if (value === 'FEMALE' || value === 'MALE' || value === 'NOT_SPECIFIED') return value;
  return 'NOT_SPECIFIED';
}

function parseExperience(value: unknown): FitnessExperienceLevel {
  if (value === 'BEGINNER' || value === 'INTERMEDIATE' || value === 'ADVANCED') return value;
  return 'BEGINNER';
}

async function memberProfileContext(rawLocale: unknown) {
  const locale = typeof rawLocale === 'string' && isLocale(rawLocale) ? rawLocale : defaultLocale;
  const session = await requirePortalSession(locale, 'member');
  return {
    memberId: session.user.id,
    gymId: session.gym?.id,
    gymName: session.gym?.name ?? null,
    sessionFullName: session.user.fullName,
    sessionAvatarUrl: session.user.avatarUrl,
  };
}

export async function saveMemberPersonalInfoAction(args: {
  locale: string;
  input: unknown;
}): Promise<MemberPersonalSaveActionResult> {
  try {
    const ctx = await memberProfileContext(args.locale);
    const raw = (args.input ?? {}) as Record<string, unknown>;
    const res = await updateMemberPersonalInfo(ctx, {
      fullName: str(raw.fullName, 120),
      email: str(raw.email, 160),
      phone: str(raw.phone, 40),
      dateOfBirth: str(raw.dateOfBirth, 20),
      gender: parseGender(raw.gender),
      address: str(raw.address, 200),
    });
    if (!res.ok) return { ok: false, errors: res.errors, message: res.message };
    return { ok: true, profile: res.profile };
  } catch (error) {
    if (error instanceof MemberProfileUnavailableError) {
      return { ok: false, message: error.message };
    }
    throw error;
  }
}

export async function saveMemberFitnessProfileAction(args: {
  locale: string;
  input: unknown;
}): Promise<MemberFitnessSaveActionResult> {
  try {
    const ctx = await memberProfileContext(args.locale);
    const raw = (args.input ?? {}) as Record<string, unknown>;
    const res = await updateMemberFitnessProfile(ctx, {
      fitnessGoal: str(raw.fitnessGoal, 200),
      experienceLevel: parseExperience(raw.experienceLevel),
      availableDaysPerWeek: str(raw.availableDaysPerWeek, 6),
      foodPreferences: strArray(raw.foodPreferences),
      healthAndInjuryNotes: str(raw.healthAndInjuryNotes, 500),
    });
    if (!res.ok) return { ok: false, errors: res.errors, message: res.message };
    return { ok: true, profile: res.profile };
  } catch (error) {
    if (error instanceof MemberProfileUnavailableError) {
      return { ok: false, message: error.message };
    }
    throw error;
  }
}

export async function saveMemberProfileImageAction(args: {
  locale: string;
  avatarUrl: string;
}): Promise<MemberProfileImageActionResult> {
  try {
    const ctx = await memberProfileContext(args.locale);
    const res = await updateMemberProfileImage(ctx, str(args.avatarUrl, 450_000));
    if (!res.ok) return { ok: false, errors: res.errors, message: res.message };
    return { ok: true, profile: res.profile };
  } catch (error) {
    if (error instanceof MemberProfileUnavailableError) {
      return { ok: false, message: error.message };
    }
    throw error;
  }
}

export async function changeMemberPasswordAction(args: {
  locale: string;
  input: unknown;
}): Promise<MemberPasswordChangeActionResult> {
  const locale =
    typeof args.locale === 'string' && isLocale(args.locale) ? args.locale : defaultLocale;
  await requirePortalSession(locale, 'member');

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
    : account?.relationships.find((rel) => rel.role === 'MEMBER');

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
