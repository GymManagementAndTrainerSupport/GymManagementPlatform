'use server';

import { revalidatePath } from 'next/cache';
import { requirePortalSession } from '@/features/auth';
import { verifyCurrentPassword } from '@/features/auth/api/auth-api';
import { readSession } from '@/features/auth/lib/session';
import type { Locale } from '@/shared/i18n/config';
import { collectDeskPayment, initiateDeskSale } from './services/desk-sales.service';
import type {
  CollectDeskPaymentOutcome,
  CollectDeskPaymentResult,
  DeskSalesPaymentMethod,
  InitiateDeskSaleInput,
  InitiateDeskSaleResult,
} from './types/desk-sales.types';

export async function initiateDeskSaleAction({
  locale,
  ...input
}: InitiateDeskSaleInput & { locale: Locale }): Promise<InitiateDeskSaleResult> {
  const session = await requirePortalSession(locale, 'desk');
  const result = await initiateDeskSale(
    {
      gymId: session.gym?.id,
      gymName: session.gym?.name,
      receptionistName: session.user.fullName,
    },
    input
  );

  if (result.ok) {
    revalidatePath(`/${locale}/desk/sales`);
    revalidatePath(`/${locale}/desk/members`);
    revalidatePath(`/${locale}/desk/dashboard`);
  }

  return result;
}

export async function collectDeskPaymentAction({
  locale,
  transactionId,
  paymentMethod,
  outcome,
  idempotencyKey,
  receptionistPassword,
}: {
  locale: Locale;
  transactionId: string;
  paymentMethod: DeskSalesPaymentMethod;
  outcome: CollectDeskPaymentOutcome;
  idempotencyKey?: string;
  receptionistPassword?: string;
}): Promise<CollectDeskPaymentResult> {
  const session = await requirePortalSession(locale, 'desk');
  const { accessToken } = await readSession();
  const result = await collectDeskPayment(
    {
      gymId: session.gym?.id,
      gymName: session.gym?.name,
      receptionistName: session.user.fullName,
    },
    {
      transactionId,
      paymentMethod,
      outcome,
      idempotencyKey,
      receptionistPassword,
      verifyReceptionistPassword: async (password) =>
        accessToken ? verifyCurrentPassword(accessToken, password) : false,
    }
  );

  if (result.ok) {
    revalidatePath(`/${locale}/desk/sales`);
    revalidatePath(`/${locale}/desk/members`);
    revalidatePath(`/${locale}/desk/check-in`);
    revalidatePath(`/${locale}/desk/dashboard`);
  }

  return result;
}
