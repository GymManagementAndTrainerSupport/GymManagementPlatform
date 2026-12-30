'use server';

import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import {
  ManagerPaymentsUnavailableError,
  voidManagerPayment,
} from './services/manager-payments.service';
import type { VoidPaymentResult } from './types/manager-payments.types';

export async function voidManagerPaymentAction(
  locale: Locale,
  paymentId: string,
  reason: string
): Promise<VoidPaymentResult> {
  const session = await requirePortalSession(locale, 'manager');
  try {
    return await voidManagerPayment(
      {
        gymId: session.gym?.id,
        gymName: session.gym?.name,
        actorName: session.user.fullName,
      },
      paymentId,
      reason
    );
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof ManagerPaymentsUnavailableError
          ? error.message
          : 'Unable to void this payment right now. Please try again.',
    };
  }
}
