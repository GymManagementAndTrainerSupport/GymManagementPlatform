import { Suspense } from 'react';
import { TrainerScheduleContent, TrainerScheduleSkeleton } from '@/features/trainers/schedule/components/trainer-schedule';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default function Page({
  params,
  searchParams,
}: PageProps<'/[locale]/trainer/schedule'>) {
  return (
    <Suspense fallback={<TrainerScheduleSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({
  params,
  searchParams,
}: PageProps<'/[locale]/trainer/schedule'>) {
  const { locale: raw } = await params;
  const { tab, appointmentId } = await searchParams;
  return (
    <TrainerScheduleContent
      locale={isLocale(raw) ? raw : defaultLocale}
      tab={typeof tab === 'string' ? tab : null}
      appointmentId={typeof appointmentId === 'string' ? appointmentId : null}
    />
  );
}
