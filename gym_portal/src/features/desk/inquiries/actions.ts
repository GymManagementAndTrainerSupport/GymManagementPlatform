'use server';

import { revalidatePath } from 'next/cache';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import {
  addDeskInquiryNote,
  completeDeskFollowUp,
  convertDeskInquiryToMember,
  rescheduleDeskFollowUp,
  scheduleDeskFollowUp,
  updateDeskInquiryStatus,
} from './services/desk-inquiries.service';
import type {
  AddDeskInquiryNoteInput,
  CompleteDeskFollowUpInput,
  ConvertDeskInquiryInput,
  DeskInquiryMutationResult,
  RescheduleDeskFollowUpInput,
  ScheduleDeskFollowUpInput,
  UpdateDeskInquiryStatusInput,
} from './types/desk-inquiries.types';

function revalidateInquiriesPaths(locale: Locale) {
  revalidatePath(`/${locale}/desk/follow-ups`);
  revalidatePath(`/${locale}/desk/dashboard`);
}

export async function updateDeskInquiryStatusAction({
  locale,
  ...input
}: UpdateDeskInquiryStatusInput & { locale: Locale }): Promise<DeskInquiryMutationResult> {
  const session = await requirePortalSession(locale, 'desk');
  const res = await updateDeskInquiryStatus(
    {
      gymId: session.gym?.id,
      gymName: session.gym?.name,
      receptionistName: session.user.fullName,
    },
    input
  );
  if (res.ok) revalidateInquiriesPaths(locale);
  return res;
}

export async function addDeskInquiryNoteAction({
  locale,
  ...input
}: AddDeskInquiryNoteInput & { locale: Locale }): Promise<DeskInquiryMutationResult> {
  const session = await requirePortalSession(locale, 'desk');
  const res = await addDeskInquiryNote(
    {
      gymId: session.gym?.id,
      gymName: session.gym?.name,
      receptionistName: session.user.fullName,
    },
    input
  );
  if (res.ok) revalidateInquiriesPaths(locale);
  return res;
}

export async function scheduleDeskFollowUpAction({
  locale,
  ...input
}: ScheduleDeskFollowUpInput & { locale: Locale }): Promise<DeskInquiryMutationResult> {
  const session = await requirePortalSession(locale, 'desk');
  const res = await scheduleDeskFollowUp(
    {
      gymId: session.gym?.id,
      gymName: session.gym?.name,
      receptionistName: session.user.fullName,
    },
    input
  );
  if (res.ok) revalidateInquiriesPaths(locale);
  return res;
}

export async function rescheduleDeskFollowUpAction({
  locale,
  ...input
}: RescheduleDeskFollowUpInput & { locale: Locale }): Promise<DeskInquiryMutationResult> {
  const session = await requirePortalSession(locale, 'desk');
  const res = await rescheduleDeskFollowUp(
    {
      gymId: session.gym?.id,
      gymName: session.gym?.name,
      receptionistName: session.user.fullName,
    },
    input
  );
  if (res.ok) revalidateInquiriesPaths(locale);
  return res;
}

export async function completeDeskFollowUpAction({
  locale,
  ...input
}: CompleteDeskFollowUpInput & { locale: Locale }): Promise<DeskInquiryMutationResult> {
  const session = await requirePortalSession(locale, 'desk');
  const res = await completeDeskFollowUp(
    {
      gymId: session.gym?.id,
      gymName: session.gym?.name,
      receptionistName: session.user.fullName,
    },
    input
  );
  if (res.ok) revalidateInquiriesPaths(locale);
  return res;
}

export async function convertDeskInquiryToMemberAction({
  locale,
  ...input
}: ConvertDeskInquiryInput & { locale: Locale }): Promise<DeskInquiryMutationResult> {
  const session = await requirePortalSession(locale, 'desk');
  const res = await convertDeskInquiryToMember(
    {
      gymId: session.gym?.id,
      gymName: session.gym?.name,
      receptionistName: session.user.fullName,
    },
    input
  );
  if (res.ok) {
    revalidateInquiriesPaths(locale);
    revalidatePath(`/${locale}/desk/members`);
  }
  return res;
}
