import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { PortalErrorState } from '@/shared/layout/portal/portal-error-state';
import { portalPageTitle } from '@/shared/layout/portal/portal-styles';
import { PortalTableSkeleton } from '@/shared/layout/portal/portal-table-parts';
import { DeskMembersUnavailableError, getDeskMembers } from '../services/desk-members.service';
import type { DeskMembersData } from '../types/desk-members.types';
import { DeskMembersExplorer } from './desk-members-explorer';

export async function DeskMembersContent({ locale }: { locale: Locale }) {
  await connection();
  const session = await requirePortalSession(locale, 'desk');

  let data: DeskMembersData;
  try {
    data = await getDeskMembers({
      gymId: session.gym?.id,
      gymName: session.gym?.name,
    });
  } catch (error) {
    const message =
      error instanceof DeskMembersUnavailableError
        ? error.message
        : 'Something went wrong while loading the gym members list. Please try again.';
    return (
      <div className="py-1 sm:py-2">
        <h2 className={`${portalPageTitle} mb-6`}>Members</h2>
        <PortalErrorState title="Unable to load members" message={message} />
      </div>
    );
  }

  return <DeskMembersExplorer locale={locale} data={data} />;
}

export function DeskMembersSkeleton() {
  return <PortalTableSkeleton ariaLabel="Loading gym members" />;
}
