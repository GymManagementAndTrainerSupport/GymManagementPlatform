import { Suspense } from 'react';
import { DeskAppointmentsContent, DeskAppointmentsSkeleton } from '@/features/desk/appointments';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ filter?: string; tab?: string }>;
}) {
  const { locale: raw } = await params;
  const { filter, tab } = await searchParams;
  const locale = isLocale(raw) ? raw : defaultLocale;

  return (
    <Suspense fallback={<DeskAppointmentsSkeleton />}>
      <DeskAppointmentsContent locale={locale} initialFilter={filter ?? tab} />
    </Suspense>
  );
}
