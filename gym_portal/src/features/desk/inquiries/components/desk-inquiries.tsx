import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { PortalErrorState } from '@/shared/layout/portal/portal-error-state';
import { portalPageTitle } from '@/shared/layout/portal/portal-styles';
import { PortalTableSkeleton } from '@/shared/layout/portal/portal-table-parts';
import {
  DeskInquiriesUnavailableError,
  getDeskInquiriesData,
} from '../services/desk-inquiries.service';
import type { DeskInquiriesPageData } from '../types/desk-inquiries.types';
import { DeskInquiriesWorkspace } from './desk-inquiries-workspace';

export async function DeskInquiriesContent({
  locale,
  initialTab,
}: {
  locale: Locale;
  initialTab?: string;
}) {
  await connection();
  const session = await requirePortalSession(locale, 'desk');

  let data: DeskInquiriesPageData;
  try {
    data = await getDeskInquiriesData({
      gymId: session.gym?.id,
      gymName: session.gym?.name,
      receptionistName: session.user.fullName,
    });
  } catch (error) {
    const message =
      error instanceof DeskInquiriesUnavailableError
        ? error.message
        : 'Something went wrong while loading inquiries. Please try again.';
    return (
      <div className="py-1 sm:py-2">
        <h2 className={`${portalPageTitle} mb-6`}>Inquiries</h2>
        <PortalErrorState title="Unable to load inquiries" message={message} />
      </div>
    );
  }

  return <DeskInquiriesWorkspace locale={locale} initialData={data} initialTab={initialTab} />;
}

export function DeskInquiriesSkeleton() {
  return <PortalTableSkeleton ariaLabel="Loading gym inquiries" />;
}
