'use server';

import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import {
  ManagerMembersUnavailableError,
  cancelManagerMembership,
} from './services/manager-members.service';
import type {
  CancelManagerMembershipInput,
  CancelManagerMembershipResult,
} from './types/manager-members.types';

export async function cancelManagerMembershipAction(
  locale: Locale,
  input: CancelManagerMembershipInput
): Promise<CancelManagerMembershipResult> {
  const session = await requirePortalSession(locale, 'manager');
  try {
    return await cancelManagerMembership(
      {
        gymId: session.gym?.id,
        gymName: session.gym?.name,
        actorName: session.user.fullName,
      },
      input
    );
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof ManagerMembersUnavailableError
          ? error.message
          : 'Unable to cancel this membership right now. Please try again.',
    };
  }
}
