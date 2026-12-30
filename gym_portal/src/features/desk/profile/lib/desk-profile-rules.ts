import {
  SHARED_PROFILE_LIMITS,
  validateAvatarUrl,
  validateBasePersonalInfo,
  validatePasswordChangeInput,
} from '@/shared/utils/profile-rules';
import type {
  DeskPersonalInfoFieldErrors,
  DeskPersonalInfoInput,
} from '../types/desk-profile.types';

export const DESK_PROFILE_LIMITS = {
  ...SHARED_PROFILE_LIMITS,
} as const;

export { validateAvatarUrl, validatePasswordChangeInput };

export function validateDeskPersonalInfo(
  input: DeskPersonalInfoInput
): DeskPersonalInfoFieldErrors {
  return validateBasePersonalInfo(input);
}
