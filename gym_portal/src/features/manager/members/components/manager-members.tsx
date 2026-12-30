import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { PortalErrorState } from '@/shared/layout/portal/portal-error-state';
import { PortalTableSkeleton } from '@/shared/layout/portal/portal-table-parts';
import {
  ManagerMembersUnavailableError,
  getManagerMembers,
} from '../services/manager-members.service';
import type { ManagerMembersData } from '../types/manager-members.types';
import { ManagerMembersExplorer } from './manager-members-explorer';

export async function ManagerMembersContent({
  locale,
  initialTab,
}: {
  locale: Locale;
  initialTab?: string;
}) {
  await connection();
  const session = await requirePortalSession(locale, 'manager');

  let data: ManagerMembersData;
  try {
    data = await getManagerMembers({
      gymId: session.gym?.id,
      gymName: session.gym?.name,
    });
  } catch (error) {
    const message =
      error instanceof ManagerMembersUnavailableError
        ? error.message
        : 'Something went wrong while loading the gym members list. Please try again.';
    return (
      <div className="py-1 sm:py-2">
        <PortalErrorState title="Unable to load members" message={message} />
      </div>
    );
  }

  return <ManagerMembersExplorer locale={locale} data={data} initialTab={initialTab} />;
}

export function ManagerMembersSkeleton() {
  return <PortalTableSkeleton ariaLabel="Loading gym members" />;
}
