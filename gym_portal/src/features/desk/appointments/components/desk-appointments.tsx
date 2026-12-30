import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { PortalErrorState } from '@/shared/layout/portal/portal-error-state';
import { portalPageTitle } from '@/shared/layout/portal/portal-styles';
import { PortalTableSkeleton } from '@/shared/layout/portal/portal-table-parts';
import {
  DeskAppointmentsUnavailableError,
  getDeskAppointmentsData,
} from '../services/desk-appointments.service';
import type { DeskAppointmentsPageData } from '../types/desk-appointments.types';
import { DeskAppointmentsWorkspace } from './desk-appointments-workspace';

export async function DeskAppointmentsContent({
  locale,
  initialFilter,
}: {
  locale: Locale;
  initialFilter?: string;
}) {
  await connection();
  const session = await requirePortalSession(locale, 'desk');

  let data: DeskAppointmentsPageData;
  try {
    data = await getDeskAppointmentsData({
      gymId: session.gym?.id,
      gymName: session.gym?.name,
      receptionistName: session.user.fullName,
    });
  } catch (error) {
    const message =
      error instanceof DeskAppointmentsUnavailableError
        ? error.message
        : 'Something went wrong while loading appointments. Please try again.';
    return (
      <div className="py-1 sm:py-2">
        <h2 className={`${portalPageTitle} mb-6`}>Appointments</h2>
        <PortalErrorState title="Unable to load appointments" message={message} />
      </div>
    );
  }

  return (
    <DeskAppointmentsWorkspace locale={locale} initialData={data} initialFilter={initialFilter} />
  );
}

export function DeskAppointmentsSkeleton() {
  return <PortalTableSkeleton ariaLabel="Loading gym appointments" />;
}
