import { Suspense } from 'react';
import { DeskAppointmentsContent, DeskAppointmentsSkeleton } from '@/features/desk/appointments';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

type DeskAppointmentsPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ filter?: string; tab?: string }>;
};

export default function Page({ params, searchParams }: DeskAppointmentsPageProps) {
  return (
    <Suspense fallback={<DeskAppointmentsSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: DeskAppointmentsPageProps) {
  const { locale: raw } = await params;
  const { filter, tab } = await searchParams;
  const locale = isLocale(raw) ? raw : defaultLocale;

  return <DeskAppointmentsContent locale={locale} initialFilter={filter ?? tab} />;
}
