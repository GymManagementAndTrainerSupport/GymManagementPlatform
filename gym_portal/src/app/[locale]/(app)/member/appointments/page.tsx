import { Suspense } from 'react';
import {
  MemberAppointmentsContent,
  MemberAppointmentsSkeleton,
} from '@/features/members/appointments/components/member-appointments';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : defaultLocale;

  return (
    <Suspense fallback={<MemberAppointmentsSkeleton />}>
      <MemberAppointmentsContent locale={locale} />
    </Suspense>
  );
}
