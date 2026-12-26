'use server';

import { revalidatePath } from 'next/cache';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import {
  bookMemberAppointment,
  cancelMemberAppointment,
  rescheduleMemberAppointment,
} from './services/member-appointments.service';
import type {
  BookAppointmentInput,
  CancelAppointmentInput,
  MemberAppointmentMutationResult,
  RescheduleAppointmentInput,
} from './types/member-appointments.types';

export async function bookMemberAppointmentAction({
  locale,
  ...input
}: BookAppointmentInput & { locale: Locale }): Promise<MemberAppointmentMutationResult> {
  const session = await requirePortalSession(locale, 'member');
  const gymId = session.gym?.id ?? 'mock-gym-a';

  const result = await bookMemberAppointment(
    { memberId: session.user.id, gymId, hasActiveMembership: true },
    input
  );

  if (result.ok) {
    revalidatePath(`/${locale}/member/appointments`);
    revalidatePath(`/${locale}/member/dashboard`);
  }

  return result;
}

export async function rescheduleMemberAppointmentAction({
  locale,
  ...input
}: RescheduleAppointmentInput & { locale: Locale }): Promise<MemberAppointmentMutationResult> {
  const session = await requirePortalSession(locale, 'member');
  const gymId = session.gym?.id ?? 'mock-gym-a';

  const result = await rescheduleMemberAppointment(
    { memberId: session.user.id, gymId, hasActiveMembership: true },
    input
  );

  if (result.ok) {
    revalidatePath(`/${locale}/member/appointments`);
    revalidatePath(`/${locale}/member/dashboard`);
  }

  return result;
}

export async function cancelMemberAppointmentAction({
  locale,
  ...input
}: CancelAppointmentInput & { locale: Locale }): Promise<MemberAppointmentMutationResult> {
  const session = await requirePortalSession(locale, 'member');
  const gymId = session.gym?.id ?? 'mock-gym-a';

  const result = await cancelMemberAppointment(
    { memberId: session.user.id, gymId },
    input
  );

  if (result.ok) {
    revalidatePath(`/${locale}/member/appointments`);
    revalidatePath(`/${locale}/member/dashboard`);
  }

  return result;
}
