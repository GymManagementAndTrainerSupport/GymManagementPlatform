import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { AlertCircleIcon } from '@/shared/ui/icons';
import {
  getTrainerDashboardData,
  TrainerDashboardUnavailableError,
} from '../services/trainer-dashboard.service';
import type { TrainerDashboardData } from '../types/trainer-dashboard.types';
import { DashboardRetryButton } from './dashboard-retry-button';
import { OverviewCards } from './overview-cards';
import { WelcomeHeader } from './welcome-header';

function TrainerDashboardError({ message }: { message: string }) {
  return (
    <section
      role="alert"
      className="rounded border border-rose-300/40 bg-white/15 p-6 text-center text-white backdrop-blur-md sm:p-10"
    >
      <div className="mx-auto grid size-11 place-items-center rounded border border-rose-300/40 bg-rose-500/20 text-rose-200">
        <AlertCircleIcon className="size-5" />
      </div>
      <h2 className="mt-4 text-base font-semibold text-white">Unable to load Trainer Dashboard</h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-white/80">{message}</p>
      <div className="mt-5 flex justify-center">
        <DashboardRetryButton />
      </div>
    </section>
  );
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
