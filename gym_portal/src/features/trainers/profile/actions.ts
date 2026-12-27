'use server';

import { requirePortalSession } from '@/features/auth';
import { changePassword, getAccount, selectContext } from '@/features/auth/api/auth-api';
import { readSession, saveSession } from '@/features/auth/lib/session';
import { defaultLocale, isLocale } from '@/shared/i18n/config';
import {
  deleteAvailabilitySlot,
  ScheduleUnavailableError,
  upsertAvailabilitySlot,
} from '../schedule/services/trainer-schedule.service';
import type {
  AvailabilityFieldErrors,
  AvailabilitySlot,
  DayOfWeek,
} from '../schedule/types/trainer-schedule.types';
import { validatePasswordChangeInput } from './lib/profile-rules';
import {
  TrainerProfileUnavailableError,
  updateTrainerPersonalInfo,
  updateTrainerProfessionalInfo,
  updateTrainerProfileImage,
} from './services/trainer-profile.service';
import type {
  PasswordChangeFieldErrors,
  PersonalInfoFieldErrors,
  ProfessionalInfoFieldErrors,
  ProfileImageFieldErrors,
  TrainerProfileRecord,
} from './types/trainer-profile.types';

export type PersonalSaveActionResult =
  | { ok: true; profile: TrainerProfileRecord }
  | { ok: false; errors?: PersonalInfoFieldErrors; message: string };

export type ProfessionalSaveActionResult =
  | { ok: true; profile: TrainerProfileRecord }
  | { ok: false; errors?: ProfessionalInfoFieldErrors; message: string };

export type ProfileImageActionResult =
  | { ok: true; profile: TrainerProfileRecord }
  | { ok: false; errors?: ProfileImageFieldErrors; message: string };

export type ProfileAvailabilitySaveResult =
  | { ok: true; slot: AvailabilitySlot }
  | { ok: false; errors?: AvailabilityFieldErrors; message: string };

export type PasswordChangeActionResult =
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

async function profileContext(rawLocale: unknown) {
  const locale = typeof rawLocale === 'string' && isLocale(rawLocale) ? rawLocale : defaultLocale;
  const session = await requirePortalSession(locale, 'trainer');
  return {
    trainerId: session.user.id,
    gymId: session.gym?.id,
    gymName: session.gym?.name ?? null,
    sessionFullName: session.user.fullName,
    sessionAvatarUrl: session.user.avatarUrl,
  };
}

export async function savePersonalInfoAction(args: {
  locale: string;
  input: unknown;
}): Promise<PersonalSaveActionResult> {
  try {
    const ctx = await profileContext(args.locale);
    const raw = (args.input ?? {}) as Record<string, unknown>;
    const res = await updateTrainerPersonalInfo(ctx, {
      fullName: str(raw.fullName, 120),
      email: str(raw.email, 160),
      phone: str(raw.phone, 40),
    });
    if (!res.ok) return { ok: false, errors: res.errors, message: res.message };
    return { ok: true, profile: res.profile };
  } catch (error) {
    if (error instanceof TrainerProfileUnavailableError) {
      return { ok: false, message: error.message };
    }
    throw error;
  }
}

export async function saveProfessionalInfoAction(args: {
  locale: string;
  input: unknown;
}): Promise<ProfessionalSaveActionResult> {
  try {
    const ctx = await profileContext(args.locale);
    const raw = (args.input ?? {}) as Record<string, unknown>;
    const res = await updateTrainerProfessionalInfo(ctx, {
      professionalTitle: str(raw.professionalTitle, 120),
      bio: str(raw.bio, 800),
      specialties: strArray(raw.specialties),
      certifications: strArray(raw.certifications),
      yearsOfExperience: str(raw.yearsOfExperience, 12),
      languages: strArray(raw.languages),
    });
    if (!res.ok) return { ok: false, errors: res.errors, message: res.message };
    return { ok: true, profile: res.profile };
  } catch (error) {
    if (error instanceof TrainerProfileUnavailableError) {
      return { ok: false, message: error.message };
    }
    throw error;
  }
}

export async function saveProfileImageAction(args: {
  locale: string;
  avatarUrl: string;
}): Promise<ProfileImageActionResult> {
  try {
    const ctx = await profileContext(args.locale);
    const res = await updateTrainerProfileImage(ctx, str(args.avatarUrl, 450_000));
    if (!res.ok) return { ok: false, errors: res.errors, message: res.message };
    return { ok: true, profile: res.profile };
  } catch (error) {
    if (error instanceof TrainerProfileUnavailableError) {
      return { ok: false, message: error.message };
    }
    throw error;
  }
}

export async function saveProfileAvailabilityAction(args: {
  locale: string;
  slotId?: string | null;
  input: unknown;
}): Promise<ProfileAvailabilitySaveResult> {
  try {
    const ctx = await profileContext(args.locale);
    const raw = (args.input ?? {}) as Record<string, unknown>;
    const dayRaw = Number(raw.dayOfWeek);
    const dayOfWeek = (
      Number.isInteger(dayRaw) && dayRaw >= 0 && dayRaw <= 6 ? dayRaw : 1
    ) as DayOfWeek;
    const res = await upsertAvailabilitySlot(
      { trainerId: ctx.trainerId, gymId: ctx.gymId },
      typeof args.slotId === 'string' && args.slotId ? args.slotId : null,
      {
        dayOfWeek,
        startTime: str(raw.startTime, 10),
        endTime: str(raw.endTime, 10),
        branchName: str(raw.branchName, 120),
        isAvailable: typeof raw.isAvailable === 'boolean' ? raw.isAvailable : true,
        label: str(raw.label, 80),
      }
    );
    if (!res.ok) {
      return {
        ok: false,
        errors: res.reason === 'invalid' ? res.errors : undefined,
        message: 'Check availability times and overlaps.',
      };
    }
    return { ok: true, slot: res.slot };
  } catch (error) {
    if (error instanceof ScheduleUnavailableError) {
      return { ok: false, message: error.message };
    }
    throw error;
  }
}

export async function removeProfileAvailabilityAction(args: {
  locale: string;
  slotId: string;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    const ctx = await profileContext(args.locale);
    const res = await deleteAvailabilitySlot(
      { trainerId: ctx.trainerId, gymId: ctx.gymId },
      str(args.slotId, 64)
    );
    if (!res.ok) return { ok: false, message: 'Availability slot not found.' };
    return { ok: true };
  } catch (error) {
    if (error instanceof ScheduleUnavailableError) {
      return { ok: false, message: error.message };
    }
    throw error;
  }
}

export async function changeTrainerPasswordAction(args: {
  locale: string;
  input: unknown;
}): Promise<PasswordChangeActionResult> {
  const locale =
    typeof args.locale === 'string' && isLocale(args.locale) ? args.locale : defaultLocale;
  await requirePortalSession(locale, 'trainer');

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

  // Keep the trainer scoped cleanly to their active gym/role relationship after token rotation.
  const account = await getAccount(result.tokens.accessToken).catch(() => null);
  const matched = context
    ? account?.relationships.find(
        (rel) => rel.id === context.relationshipId && rel.role === context.role
      )
    : account?.relationships.find((rel) => rel.role === 'TRAINER');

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
