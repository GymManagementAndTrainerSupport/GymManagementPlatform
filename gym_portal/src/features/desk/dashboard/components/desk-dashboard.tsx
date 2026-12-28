import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { PortalErrorState } from '@/shared/layout/portal/portal-error-state';
import { PortalWelcomeHeader } from '@/shared/layout/portal/portal-welcome-header';
import {
  DeskDashboardUnavailableError,
  getDeskDashboardData,
} from '../services/desk-dashboard.service';
import type { DeskDashboardData } from '../types/desk-dashboard.types';
import { DeskOverviewCards } from './desk-overview-cards';

export function DeskDashboardView({ locale, data }: { locale: Locale; data: DeskDashboardData }) {
  return (
    <div className="py-1 sm:py-2">
      <PortalWelcomeHeader
        fullName={data.receptionist.fullName}
        referenceDateIso={data.generatedAt}
        subtitle={`${data.receptionist.gymName} · ${data.receptionist.branchName} daily overview.`}
        fallbackName="Receptionist"
      />
      <DeskOverviewCards locale={locale} stats={data.stats} />
    </div>
  );
}

export async function DeskDashboardContent({ locale }: { locale: Locale }) {
  await connection();
  const session = await requirePortalSession(locale, 'desk');

  let data: DeskDashboardData;
  try {
    data = await getDeskDashboardData({
      receptionistId: session.user.id,
      receptionistName: session.user.fullName,
      gymId: session.gym?.id,
      gymName: session.gym?.name,
    });
  } catch (error) {
    const message =
      error instanceof DeskDashboardUnavailableError
        ? error.message
        : 'Something went wrong while loading the front-desk summary. Please try again.';
    return <PortalErrorState title="Unable to load Receptionist Dashboard" message={message} />;
  }

  return <DeskDashboardView locale={locale} data={data} />;
}
