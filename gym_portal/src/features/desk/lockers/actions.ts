'use server';

import { revalidatePath } from 'next/cache';
import { requirePortalSession } from '@/features/auth';
import { verifyCurrentPassword } from '@/features/auth/api/auth-api';
import { readSession } from '@/features/auth/lib/session';
import type { Locale } from '@/shared/i18n/config';
import {
  addDeskLocker,
  assignDeskLocker,
  changeDeskLocker,
  completeReservedLocker,
  releaseDeskLocker,
  renewDeskLocker,
  updateDeskLocker,
} from './services/desk-lockers.service';
import type {
  AddDeskLockerInput,
  AssignDeskLockerInput,
  ChangeDeskLockerInput,
  CompleteReservedLockerInput,
  DeskLockerActionResult,
  ReleaseDeskLockerInput,
  RenewDeskLockerInput,
  UpdateDeskLockerInput,
} from './types/desk-lockers.types';

async function getDeskContext(locale: Locale) {
  const session = await requirePortalSession(locale, 'desk');
  const { accessToken } = await readSession();
  return {
    gymId: session.gym?.id,
    gymName: session.gym?.name,
    receptionistName: session.user.fullName,
    verifyReceptionistPassword: async (password: string) =>
      accessToken ? verifyCurrentPassword(accessToken, password) : false,
  };
}

export async function addDeskLockerAction({
  locale,
  ...input
}: AddDeskLockerInput & { locale: Locale }): Promise<DeskLockerActionResult> {
  const ctx = await getDeskContext(locale);
  const res = await addDeskLocker(ctx, input);
  if (res.ok) revalidatePath(`/${locale}/desk/lockers`);
  return res;
}

export async function updateDeskLockerAction({
  locale,
  ...input
}: UpdateDeskLockerInput & { locale: Locale }): Promise<DeskLockerActionResult> {
  const ctx = await getDeskContext(locale);
  const res = await updateDeskLocker(ctx, input);
  if (res.ok) revalidatePath(`/${locale}/desk/lockers`);
  return res;
}

export async function assignDeskLockerAction({
  locale,
  ...input
}: AssignDeskLockerInput & { locale: Locale }): Promise<DeskLockerActionResult> {
  const ctx = await getDeskContext(locale);
  const res = await assignDeskLocker(ctx, {
    ...input,
    verifyReceptionistPassword: ctx.verifyReceptionistPassword,
  });
  if (res.ok) revalidatePath(`/${locale}/desk/lockers`);
  return res;
}

export async function completeReservedLockerAction({
  locale,
  ...input
}: CompleteReservedLockerInput & { locale: Locale }): Promise<DeskLockerActionResult> {
  const ctx = await getDeskContext(locale);
  const res = await completeReservedLocker(ctx, {
    ...input,
    verifyReceptionistPassword: ctx.verifyReceptionistPassword,
  });
  if (res.ok) revalidatePath(`/${locale}/desk/lockers`);
  return res;
}

export async function changeDeskLockerAction({
  locale,
  ...input
}: ChangeDeskLockerInput & { locale: Locale }): Promise<DeskLockerActionResult> {
  const ctx = await getDeskContext(locale);
  const res = await changeDeskLocker(ctx, {
    ...input,
    verifyReceptionistPassword: ctx.verifyReceptionistPassword,
  });
  if (res.ok) revalidatePath(`/${locale}/desk/lockers`);
  return res;
}

export async function renewDeskLockerAction({
  locale,
  ...input
}: RenewDeskLockerInput & { locale: Locale }): Promise<DeskLockerActionResult> {
  const ctx = await getDeskContext(locale);
  const res = await renewDeskLocker(ctx, {
    ...input,
    verifyReceptionistPassword: ctx.verifyReceptionistPassword,
  });
  if (res.ok) revalidatePath(`/${locale}/desk/lockers`);
  return res;
}

export async function releaseDeskLockerAction({
  locale,
  ...input
}: ReleaseDeskLockerInput & { locale: Locale }): Promise<DeskLockerActionResult> {
  const ctx = await getDeskContext(locale);
  const res = await releaseDeskLocker(ctx, input);
  if (res.ok) revalidatePath(`/${locale}/desk/lockers`);
  return res;
}
