import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { PortalErrorState } from '@/shared/layout/portal/portal-error-state';
import { portalPageTitle } from '@/shared/layout/portal/portal-styles';
import { PortalTableSkeleton } from '@/shared/layout/portal/portal-table-parts';
import { DeskLockersUnavailableError, getDeskLockersData } from '../services/desk-lockers.service';
import type { DeskLockersPageData } from '../types/desk-lockers.types';
import { DeskLockersWorkspace } from './desk-lockers-workspace';

export async function DeskLockersContent({ locale }: { locale: Locale }) {
  await connection();
  const session = await requirePortalSession(locale, 'desk');

  let data: DeskLockersPageData;
  try {
    data = await getDeskLockersData({
      gymId: session.gym?.id,
      gymName: session.gym?.name,
      receptionistName: session.user.fullName,
    });
  } catch (error) {
    const message =
      error instanceof DeskLockersUnavailableError
        ? error.message
        : 'Something went wrong while loading branch lockers. Please try again.';
    return (
      <div className="py-1 sm:py-2">
        <h2 className={`${portalPageTitle} mb-6`}>Lockers</h2>
        <PortalErrorState title="Unable to load lockers" message={message} />
      </div>
    );
  }

  return <DeskLockersWorkspace locale={locale} initialData={data} />;
}

export function DeskLockersSkeleton() {
  return <PortalTableSkeleton ariaLabel="Loading branch lockers" />;
}
