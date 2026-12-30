import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { PortalErrorState } from '@/shared/layout/portal/portal-error-state';
import { PortalTableSkeleton } from '@/shared/layout/portal/portal-table-parts';
import {
  ManagerBranchesUnavailableError,
  getManagerBranchesData,
} from '../services/manager-branches.service';
import type { ManagerBranchesData } from '../types/manager-branches.types';
import { ManagerBranchesExplorer } from './manager-branches-explorer';

export async function ManagerBranchesContent({ locale }: { locale: Locale }) {
  await connection();
  const session = await requirePortalSession(locale, 'manager');

  let data: ManagerBranchesData;
  try {
    data = await getManagerBranchesData({
      gymId: session.gym?.id,
      gymName: session.gym?.name,
    });
  } catch (error) {
    const message =
      error instanceof ManagerBranchesUnavailableError
        ? error.message
        : 'Something went wrong while loading branches and facilities. Please try again.';
    return (
      <div className="py-1 sm:py-2">
        <PortalErrorState title="Unable to load branches" message={message} />
      </div>
    );
  }

  return <ManagerBranchesExplorer locale={locale} data={data} />;
}

export function ManagerBranchesSkeleton() {
  return <PortalTableSkeleton ariaLabel="Loading branches and facilities" />;
}
