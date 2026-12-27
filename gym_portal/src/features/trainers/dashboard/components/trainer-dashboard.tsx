import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import { PortalErrorState } from '@/shared/layout/portal/portal-error-state';
import type { Locale } from '@/shared/i18n/config';
import {
  getTrainerDashboardData,
  TrainerDashboardUnavailableError,
} from '../services/trainer-dashboard.service';
import type { TrainerDashboardData } from '../types/trainer-dashboard.types';
import { OverviewCards } from './overview-cards';
import { WelcomeHeader } from './welcome-header';

function TrainerDashboardError({ message }: { message: string }) {
  return <PortalErrorState title="Unable to load Trainer Dashboard" message={message} />;
}

export function TrainerDashboardView({
  locale,
  data,
}: {
  locale: Locale;
  data: TrainerDashboardData;
}) {
  return (
    <div className="py-1 sm:py-2">
      <WelcomeHeader trainer={data.trainer} referenceDateIso={data.generatedAt} />
      <OverviewCards locale={locale} stats={data.stats} />
    </div>
  );
}

export async function TrainerDashboardContent({ locale }: { locale: Locale }) {
  await connection();
  const session = await requirePortalSession(locale, 'trainer');

  let data: TrainerDashboardData;
  try {
    data = await getTrainerDashboardData({
      trainerId: session.user.id,
      trainerName: session.user.fullName,
      gymId: session.gym?.id,
      gymName: session.gym?.name,
    });
  } catch (error) {
    const message =
      error instanceof TrainerDashboardUnavailableError
        ? error.message
        : 'Something went wrong while loading your training overview. Please try again.';
    return <TrainerDashboardError message={message} />;
  }

  return <TrainerDashboardView locale={locale} data={data} />;
}
