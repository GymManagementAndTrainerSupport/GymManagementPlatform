import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { PortalErrorState } from '@/shared/layout/portal/portal-error-state';
import { PortalWelcomeHeader } from '@/shared/layout/portal/portal-welcome-header';
import {
  ManagerDashboardUnavailableError,
  getManagerDashboardData,
} from '../services/manager-dashboard.service';
import type { ManagerDashboardData } from '../types/manager-dashboard.types';
import { ManagerOverviewCards } from './manager-overview-cards';

export function ManagerDashboardView({
  locale,
  data,
}: {
  locale: Locale;
  data: ManagerDashboardData;
}) {
  return (
    <div className="py-1 sm:py-2">
      <PortalWelcomeHeader
        fullName={data.manager.fullName}
        referenceDateIso={data.generatedAt}
        subtitle={`${data.manager.gymName} operational overview.`}
        fallbackName="Manager"
      />
      <ManagerOverviewCards locale={locale} stats={data.stats} />
    </div>
  );
}

export async function ManagerDashboardContent({ locale }: { locale: Locale }) {
  await connection();
  const session = await requirePortalSession(locale, 'manager');

  let data: ManagerDashboardData;
  try {
    data = await getManagerDashboardData({
      managerId: session.user.id,
      managerName: session.user.fullName,
      gymId: session.gym?.id,
      gymName: session.gym?.name,
    });
  } catch (error) {
    const message =
      error instanceof ManagerDashboardUnavailableError
        ? error.message
        : 'Something went wrong while loading the gym overview. Please try again.';
    return <PortalErrorState title="Unable to load Manager Dashboard" message={message} />;
  }

  return <ManagerDashboardView locale={locale} data={data} />;
}
