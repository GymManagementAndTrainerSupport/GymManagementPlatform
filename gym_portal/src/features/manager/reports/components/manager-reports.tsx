import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { PortalErrorState } from '@/shared/layout/portal/portal-error-state';
import { portalGlassPanel } from '@/shared/layout/portal/portal-styles';
import {
  ManagerReportsUnavailableError,
  getManagerReportsDataset,
} from '../services/manager-reports.service';
import type { ManagerReportsDataset } from '../types/manager-reports.types';
import { ManagerReportsExplorer } from './manager-reports-explorer';

export async function ManagerReportsContent({
  locale,
  initialTab,
}: {
  locale: Locale;
  initialTab?: string;
}) {
  await connection();
  const session = await requirePortalSession(locale, 'manager');

  let dataset: ManagerReportsDataset;
  try {
    dataset = await getManagerReportsDataset({
      gymId: session.gym?.id,
      gymName: session.gym?.name,
    });
  } catch (error) {
    const message =
      error instanceof ManagerReportsUnavailableError
        ? error.message
        : 'Something went wrong while loading gym reports. Please try again.';
    return (
      <div className="py-1 sm:py-2">
        <PortalErrorState title="Unable to load reports" message={message} />
      </div>
    );
  }

  return <ManagerReportsExplorer locale={locale} dataset={dataset} initialTab={initialTab} />;
}

export function ManagerReportsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading reports" className="space-y-6 py-1 sm:py-2">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="h-5 w-44 animate-pulse bg-white/15" />
          <div className="h-3.5 w-64 animate-pulse bg-white/10" />
        </div>
        <div className="flex gap-2">
          <div className="h-10 w-36 animate-pulse bg-white/10" />
          <div className="h-10 w-36 animate-pulse bg-white/10" />
          <div className="h-10 w-28 animate-pulse bg-white/15" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className={`${portalGlassPanel} rounded p-5`}>
            <div className="h-3 w-28 animate-pulse bg-white/15" />
            <div className="mt-3 h-7 w-24 animate-pulse bg-white/20" />
          </div>
        ))}
      </div>
      <div className={`${portalGlassPanel} h-72 animate-pulse rounded bg-white/10`} />
    </div>
  );
}
