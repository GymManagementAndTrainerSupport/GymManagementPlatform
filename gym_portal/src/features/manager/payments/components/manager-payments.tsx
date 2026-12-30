import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { PortalErrorState } from '@/shared/layout/portal/portal-error-state';
import { portalGlassPanel } from '@/shared/layout/portal/portal-styles';
import {
  ManagerPaymentsUnavailableError,
  getManagerPaymentsData,
} from '../services/manager-payments.service';
import type { ManagerPaymentsData } from '../types/manager-payments.types';
import { ManagerPaymentsExplorer } from './manager-payments-explorer';

export async function ManagerPaymentsContent({ locale }: { locale: Locale }) {
  await connection();
  const session = await requirePortalSession(locale, 'manager');

  let data: ManagerPaymentsData;
  try {
    data = await getManagerPaymentsData({
      gymId: session.gym?.id,
      gymName: session.gym?.name,
    });
  } catch (error) {
    const message =
      error instanceof ManagerPaymentsUnavailableError
        ? error.message
        : 'Something went wrong while loading payment transactions. Please try again.';
    return (
      <div className="py-1 sm:py-2">
        <PortalErrorState title="Unable to load payments" message={message} />
      </div>
    );
  }

  return <ManagerPaymentsExplorer locale={locale} data={data} />;
}

export function ManagerPaymentsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading payments" className="space-y-6 py-1 sm:py-2">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className={`${portalGlassPanel} rounded p-5`}>
            <div className="h-3 w-28 animate-pulse bg-white/15" />
            <div className="mt-3 h-7 w-24 animate-pulse bg-white/20" />
          </div>
        ))}
      </div>
      <div className={`${portalGlassPanel} divide-y divide-white/10`}>
        {Array.from({ length: 6 }, (_, row) => (
          <div key={row} className="flex items-center gap-3 px-5 py-3.5">
            <div className="h-4 w-28 animate-pulse bg-white/15" />
            <div className="h-4 flex-1 animate-pulse bg-white/10" />
            <div className="hidden h-4 w-24 animate-pulse bg-white/10 md:block" />
          </div>
        ))}
      </div>
    </div>
  );
}
