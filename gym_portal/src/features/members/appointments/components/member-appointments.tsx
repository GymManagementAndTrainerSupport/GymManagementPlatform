import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { PortalErrorState } from '@/shared/layout/portal/portal-error-state';
import {
  getMemberAppointmentsPageData,
  MemberAppointmentsUnavailableError,
} from '../services/member-appointments.service';
import { MemberAppointmentsWorkspace } from './member-appointments-workspace';

export function MemberAppointmentsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading appointments" className="space-y-4 py-1 sm:py-2">
      <div className="flex justify-between gap-3">
        <div className="h-9 w-48 animate-pulse rounded border border-white/15 bg-white/10" />
        <div className="h-9 w-36 animate-pulse rounded border border-white/15 bg-white/10" />
      </div>
      {[1, 2, 3].map((row) => (
        <div
          key={row}
          className="h-20 animate-pulse rounded border border-white/15 bg-white/10 backdrop-blur-md"
        />
      ))}
    </div>
  );
}

export async function MemberAppointmentsContent({ locale }: { locale: Locale }) {
  await connection();
  const session = await requirePortalSession(locale, 'member');

  let data;
  try {
    data = await getMemberAppointmentsPageData({
      memberId: session.user.id,
      memberName: session.user.fullName,
      gymId: session.gym?.id,
      gymName: session.gym?.name,
      hasActiveMembership: true,
    });
  } catch (error) {
    const message =
      error instanceof MemberAppointmentsUnavailableError
        ? error.message
        : 'Something went wrong while loading your appointments. Please try again.';
    return <PortalErrorState title="Unable to load Appointments" message={message} />;
  }

  return <MemberAppointmentsWorkspace locale={locale} initialData={data} />;
}
