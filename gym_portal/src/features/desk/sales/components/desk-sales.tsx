import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { PortalErrorState } from '@/shared/layout/portal/portal-error-state';
import { portalPageTitle } from '@/shared/layout/portal/portal-styles';
import { PortalTableSkeleton } from '@/shared/layout/portal/portal-table-parts';
import { DeskSalesUnavailableError, getDeskSalesData } from '../services/desk-sales.service';
import type { DeskSalesPageData } from '../types/desk-sales.types';
import { DeskSalesWorkspace } from './desk-sales-workspace';

export async function DeskSalesContent({
  locale,
  initialMode,
  initialMemberCode,
  initialStatus,
}: {
  locale: Locale;
  initialMode?: string;
  initialMemberCode?: string;
  initialStatus?: string;
}) {
  await connection();
  const session = await requirePortalSession(locale, 'desk');

  let data: DeskSalesPageData;
  try {
    data = await getDeskSalesData({
      gymId: session.gym?.id,
      gymName: session.gym?.name,
      receptionistName: session.user.fullName,
    });
  } catch (error) {
    const message =
      error instanceof DeskSalesUnavailableError
        ? error.message
        : 'Something went wrong while loading Sales. Please try again.';
    return (
      <div className="py-1 sm:py-2">
        <h2 className={`${portalPageTitle} mb-6`}>Sales</h2>
        <PortalErrorState title="Unable to load Sales" message={message} />
      </div>
    );
  }

  return (
    <DeskSalesWorkspace
      locale={locale}
      initialData={data}
      initialMode={initialMode}
      initialMemberCode={initialMemberCode}
      initialStatus={initialStatus}
    />
  );
}

export function DeskSalesSkeleton() {
  return <PortalTableSkeleton ariaLabel="Loading Receptionist Sales" />;
}
