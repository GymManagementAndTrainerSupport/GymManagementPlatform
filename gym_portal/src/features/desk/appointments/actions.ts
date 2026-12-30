'use server';

import { revalidatePath } from 'next/cache';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { bookDeskAppointment } from './services/desk-appointments.service';
import type {
  BookDeskAppointmentInput,
  DeskAppointmentMutationResult,
} from './types/desk-appointments.types';

export async function bookDeskAppointmentAction({
  locale,
  ...input
}: BookDeskAppointmentInput & { locale: Locale }): Promise<DeskAppointmentMutationResult> {
  const session = await requirePortalSession(locale, 'desk');
  const result = await bookDeskAppointment(
    {
      gymId: session.gym?.id,
      gymName: session.gym?.name,
      receptionistName: session.user.fullName,
    },
    input
  );
  if (result.ok) {
    revalidatePath(`/${locale}/desk/appointments`);
    revalidatePath(`/${locale}/desk/dashboard`);
  }
  return result;
}
