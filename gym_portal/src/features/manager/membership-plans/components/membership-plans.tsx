import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { PortalErrorState } from '@/shared/layout/portal/portal-error-state';
import { PortalTableSkeleton } from '@/shared/layout/portal/portal-table-parts';
import {
  MembershipPlansUnavailableError,
  getManagerMembershipPlansData,
} from '../services/membership-plans.service';
import type { ManagerMembershipPlansData } from '../types/membership-plans.types';
import { MembershipPlansExplorer } from './membership-plans-explorer';

export async function ManagerMembershipPlansContent({
  locale,
  initialTab,
}: {
  locale: Locale;
  initialTab?: string;
}) {
  await connection();
  const session = await requirePortalSession(locale, 'manager');

  let data: ManagerMembershipPlansData;
  try {
    data = await getManagerMembershipPlansData({
      gymId: session.gym?.id,
      gymName: session.gym?.name,
    });
  } catch (error) {
    const message =
      error instanceof MembershipPlansUnavailableError
        ? error.message
        : 'Something went wrong while loading membership plans. Please try again.';
    return (
      <div className="py-1 sm:py-2">
        <PortalErrorState title="Unable to load membership plans" message={message} />
      </div>
    );
  }

  return <MembershipPlansExplorer locale={locale} data={data} initialTab={initialTab} />;
}

export function ManagerMembershipPlansSkeleton() {
  return <PortalTableSkeleton ariaLabel="Loading membership plans" />;
}
