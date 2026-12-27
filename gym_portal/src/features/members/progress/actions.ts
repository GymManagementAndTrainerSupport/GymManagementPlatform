'use server';

import { revalidatePath } from 'next/cache';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { recordMemberMeasurement } from './services/member-progress.service';
import type {
  RecordMeasurementInput,
  RecordMeasurementResult,
} from './types/member-progress.types';

export async function recordMemberMeasurementAction({
  locale,
  ...input
}: RecordMeasurementInput & { locale: Locale }): Promise<RecordMeasurementResult> {
  const session = await requirePortalSession(locale, 'member');
  const gymId = session.gym?.id ?? 'mock-gym-a';

  const result = await recordMemberMeasurement(
    {
      memberId: session.user.id,
      memberName: session.user.fullName,
      gymId,
    },
    input
  );

  if (result.ok) {
    revalidatePath(`/${locale}/member/progress`);
    revalidatePath(`/${locale}/member/dashboard`);
  }

  return result;
}
