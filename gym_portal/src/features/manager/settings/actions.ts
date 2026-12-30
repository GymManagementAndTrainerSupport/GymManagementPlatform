'use server';

import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import {
  ManagerGymSettingsUnavailableError,
  saveManagerGymSettings,
} from './services/manager-settings.service';
import type { ManagerGymSettings, SaveGymSettingsResult } from './types/manager-settings.types';

export async function saveManagerGymSettingsAction(
  locale: Locale,
  input: ManagerGymSettings
): Promise<SaveGymSettingsResult> {
  const session = await requirePortalSession(locale, 'manager');
  try {
    return await saveManagerGymSettings(
      {
        gymId: session.gym?.id,
        gymName: session.gym?.name,
      },
      input
    );
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof ManagerGymSettingsUnavailableError
          ? error.message
          : 'Unable to save gym settings right now. Please try again.',
    };
  }
}
