import { EMAIL, normalizePhone, passwordOk, phoneOk } from './field-rules';

export const SHARED_PROFILE_LIMITS = {
  fullNameMax: 80,
  tagMax: 50,
  maxItemsPerList: 12,
  avatarUrlMax: 500,
  avatarDataUrlMax: 450_000,
} as const;

export type BasePersonalInfoInput = {
  fullName: string;
  email: string;
  phone: string;
};

export type BasePersonalInfoFieldErrors = Partial<Record<keyof BasePersonalInfoInput, string>>;

export type ProfileImageFieldErrors = {
  avatarUrl?: string;
};

export type PasswordChangeFieldErrors = Partial<
  Record<'currentPassword' | 'newPassword' | 'confirmPassword', string>
>;

export function validateBasePersonalInfo(
  input: BasePersonalInfoInput
): BasePersonalInfoFieldErrors {
  const errors: BasePersonalInfoFieldErrors = {};
  const name = input.fullName.trim();
  const email = input.email.trim();
  const phone = normalizePhone(input.phone);

  if (name.length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.';
  } else if (name.length > SHARED_PROFILE_LIMITS.fullNameMax) {
    errors.fullName = `Full name must be ${SHARED_PROFILE_LIMITS.fullNameMax} characters or fewer.`;
  }

  if (email.length > 0 && !EMAIL.test(email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!phone || !phoneOk(phone)) {
    errors.phone = 'Enter a valid 10–12 digit phone number.';
  }

  return errors;
}

export function cleanTagList(
  values: string[],
  maxTagLength = SHARED_PROFILE_LIMITS.tagMax,
  maxItems = SHARED_PROFILE_LIMITS.maxItemsPerList
): string[] {
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const raw of values) {
    const trimmed = raw.trim().slice(0, maxTagLength);
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    cleaned.push(trimmed);
    if (cleaned.length >= maxItems) break;
  }
  return cleaned;
}

const SAFE_IMAGE_DATA_URI = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

export function validateAvatarUrl(raw: string): ProfileImageFieldErrors {
  const trimmed = raw.trim();
  if (!trimmed) return {};
  if (trimmed.startsWith('data:')) {
    if (!SAFE_IMAGE_DATA_URI.test(trimmed)) {
      return { avatarUrl: 'Choose a valid PNG, JPG, WebP, or GIF image.' };
    }
    if (trimmed.length > SHARED_PROFILE_LIMITS.avatarDataUrlMax) {
      return { avatarUrl: 'Selected image is too large. Please choose a smaller image.' };
    }
    return {};
  }
  if (trimmed.length > SHARED_PROFILE_LIMITS.avatarUrlMax) {
    return {
      avatarUrl: `Image URL must be ${SHARED_PROFILE_LIMITS.avatarUrlMax} characters or fewer.`,
    };
  }
  if (trimmed.startsWith('/')) return {};
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { avatarUrl: 'Enter an http://, https://, or relative /images/... URL.' };
    }
    return {};
  } catch {
    return { avatarUrl: 'Enter a valid image URL.' };
  }
}

export function validatePasswordChangeInput(input: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): PasswordChangeFieldErrors {
  const errors: PasswordChangeFieldErrors = {};
  if (!input.currentPassword) {
    errors.currentPassword = 'Enter your current password.';
  }
  if (!passwordOk(input.newPassword)) {
    errors.newPassword =
      'New password must be 8–128 characters with at least one letter and one digit.';
  } else if (input.newPassword === input.currentPassword) {
    errors.newPassword = 'Choose a new password different from your current password.';
  }
  if (input.confirmPassword !== input.newPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  return errors;
}
