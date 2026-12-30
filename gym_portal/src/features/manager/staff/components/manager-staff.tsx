import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { PortalErrorState } from '@/shared/layout/portal/portal-error-state';
import { PortalTableSkeleton } from '@/shared/layout/portal/portal-table-parts';
import { ManagerStaffUnavailableError, getManagerStaff } from '../services/manager-staff.service';
import type { ManagerStaffData } from '../types/manager-staff.types';
import { ManagerStaffExplorer } from './manager-staff-explorer';

export async function ManagerStaffContent({
  locale,
  initialTab,
}: {
  locale: Locale;
  initialTab?: string;
}) {
  await connection();
  const session = await requirePortalSession(locale, 'manager');

  let data: ManagerStaffData;
  try {
    data = await getManagerStaff({
      gymId: session.gym?.id,
      gymName: session.gym?.name,
    });
  } catch (error) {
    const message =
      error instanceof ManagerStaffUnavailableError
        ? error.message
        : 'Something went wrong while loading staff accounts. Please try again.';
    return (
      <div className="py-1 sm:py-2">
        <PortalErrorState title="Unable to load staff accounts" message={message} />
      </div>
    );
  }

  return <ManagerStaffExplorer locale={locale} data={data} initialTab={initialTab} />;
}

export function ManagerStaffSkeleton() {
  return <PortalTableSkeleton ariaLabel="Loading staff and trainers" />;
}
