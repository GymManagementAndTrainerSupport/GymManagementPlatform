import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { hasGymSettingsErrors, validateGymSettings } from '../lib/manager-settings-rules';
import {
  createMockManagerGymSettingsData,
  saveMockManagerGymSettings,
} from '../mocks/manager-settings.mock';
import type {
  ManagerGymSettings,
  ManagerGymSettingsData,
  SaveGymSettingsResult,
} from '../types/manager-settings.types';

// Manager Gym Settings data-access layer.
// Replace the mock branches below with authenticated gym-scoped backend requests
// once live settings endpoints are available.

export class ManagerGymSettingsUnavailableError extends Error {
  constructor(message = 'Gym settings are not connected to a live backend API yet.') {
    super(message);
    this.name = 'ManagerGymSettingsUnavailableError';
  }
}

export async function getManagerGymSettingsData(context: {
  gymId?: string;
  gymName?: string;
  referenceDate?: Date;
}): Promise<ManagerGymSettingsData> {
  if (!isMockDataEnabled()) {
    throw new ManagerGymSettingsUnavailableError();
  }

  return createMockManagerGymSettingsData(context);
}

export async function saveManagerGymSettings(
  context: {
    gymId?: string;
    gymName?: string;
    referenceDate?: Date;
  },
  input: ManagerGymSettings
): Promise<SaveGymSettingsResult> {
  if (!isMockDataEnabled()) {
    throw new ManagerGymSettingsUnavailableError(
      'Saving gym settings is not connected to a live backend API yet.'
    );
  }

  const fieldErrors = validateGymSettings(input);
  if (hasGymSettingsErrors(fieldErrors)) {
    return {
      ok: false,
      message: 'Please fix the highlighted settings before saving.',
      fieldErrors,
    };
  }

  const nowIso = (context.referenceDate ?? new Date()).toISOString();
  const gymId = context.gymId ?? 'mock-gym-a';
  const normalized: ManagerGymSettings = {
    general: {
      ...input.general,
      internalName: input.general.internalName.trim(),
      internalPhone: input.general.internalPhone.trim(),
      internalEmail: input.general.internalEmail.trim(),
    },
    membership: { ...input.membership },
    attendance: { ...input.attendance },
    notifications: { ...input.notifications },
  };

  const saved = saveMockManagerGymSettings(gymId, normalized, nowIso);

  return {
    ok: true,
    settings: saved,
    updatedAt: nowIso,
    source: 'mock',
  };
}
