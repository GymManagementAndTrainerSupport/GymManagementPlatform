'use server';

import { revalidatePath } from 'next/cache';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { registerDeskMember } from './services/desk-members.service';
import type { RegisterDeskMemberInput, RegisterDeskMemberResult } from './types/desk-members.types';

export async function registerDeskMemberAction({
  locale,
  ...input
}: RegisterDeskMemberInput & { locale: Locale }): Promise<RegisterDeskMemberResult> {
  const session = await requirePortalSession(locale, 'desk');

  const result = await registerDeskMember(
    {
      gymId: session.gym?.id,
      gymName: session.gym?.name,
    },
    input
  );

  if (result.ok) {
    revalidatePath(`/${locale}/desk/members`);
    revalidatePath(`/${locale}/desk/dashboard`);
  }

  return result;
}
