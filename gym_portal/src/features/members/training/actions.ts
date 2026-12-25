'use server';

import { revalidatePath } from 'next/cache';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { submitWorkoutCompletionLog } from './services/member-training.service';
import type {
  CompleteWorkoutInput,
  CompleteWorkoutResult,
} from './types/member-training.types';

export async function completeWorkoutSessionAction({
  locale,
  scheduledSessionId,
  exercises,
  note,
}: CompleteWorkoutInput & { locale: Locale }): Promise<CompleteWorkoutResult> {
  const session = await requirePortalSession(locale, 'member');
  const gymId = session.gym?.id ?? 'mock-gym-a';

  const result = await submitWorkoutCompletionLog(
    {
      memberId: session.user.id,
      gymId,
    },
    {
      scheduledSessionId,
      exercises,
      note,
    }
  );

  if (result.ok) {
    revalidatePath(`/${locale}/member/training`);
    revalidatePath(`/${locale}/member/dashboard`);
  }

  return result;
}
