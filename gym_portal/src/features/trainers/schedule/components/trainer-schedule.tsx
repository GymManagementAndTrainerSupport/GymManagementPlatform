import dynamic from 'next/dynamic';
import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { AlertCircleIcon } from '@/shared/ui/icons';
import { DashboardRetryButton } from '../../dashboard/components/dashboard-retry-button';
import { glassPanel, pageTitle } from '../../members/components/styles';
import {
  getTrainerScheduleData,
  ScheduleUnavailableError,
} from '../services/trainer-schedule.service';
import type { ScheduleTab } from '../types/trainer-schedule.types';

const ScheduleExplorer = dynamic(
  () => import('./schedule-explorer').then((mod) => mod.ScheduleExplorer),
  { loading: () => <TrainerScheduleSkeleton /> }
);

function resolveTab(raw: string | null | undefined): ScheduleTab {
  if (raw === 'availability') return 'availability';
  if (raw === 'appointments') return 'appointments';
  return 'schedule';
}

function ScheduleError({ message }: { message: string }) {
  return (
    <div className="py-1 text-white sm:py-2">
      <h2 className={`${pageTitle} mb-6`}>Schedule &amp; Appointments</h2>
      <section role="alert" className={`${glassPanel} border-rose-300/40 p-6 text-center sm:p-10`}>
        <span className="mx-auto grid size-11 place-items-center border border-rose-300/40 bg-rose-500/20 text-rose-200">
          <AlertCircleIcon className="size-5" />
        </span>
        <h3 className="mt-4 text-base font-semibold">Unable to load your schedule</h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-white/80">{message}</p>
        <div className="mt-5 flex justify-center">
          <DashboardRetryButton />
        </div>
      </section>
    </div>
  );
}

/**
 * Trainer Schedule & Appointments page: calendar overview (day/week), appointment management,
 * and weekly coaching availability management scoped strictly to the signed-in trainer.
 */
export async function TrainerScheduleContent({
  locale,
  tab,
  appointmentId,
}: {
  locale: Locale;
  tab?: string | null;
  appointmentId?: string | null;
}) {
  await connection();
  const session = await requirePortalSession(locale, 'trainer');
  const ctx = { trainerId: session.user.id, gymId: session.gym?.id };

  let data;
  try {
    data = await getTrainerScheduleData(ctx);
  } catch (error) {
    return (
      <ScheduleError
        message={
          error instanceof ScheduleUnavailableError
            ? error.message
            : 'Something went wrong while loading your schedule. Please try again.'
        }
      />
    );
  }

  return (
    <ScheduleExplorer
      locale={locale}
      initialData={data}
      initialTab={resolveTab(tab)}
      initialAppointmentId={appointmentId ?? null}
    />
  );
}

export function TrainerScheduleSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading schedule and appointments"
      className="py-1 text-white sm:py-2"
    >
      <div className="mb-5 space-y-2">
        <div className="h-9 w-72 animate-pulse bg-white/20" />
        <div className="h-4 w-96 animate-pulse bg-white/10" />
      </div>
      <div className="mb-5 h-10 w-80 animate-pulse border border-white/10 bg-white/5" />
      <div className="space-y-3">
        {[1, 2, 3, 4].map((row) => (
          <div key={row} className="h-20 animate-pulse border border-white/10 bg-white/5" />
        ))}
      </div>
    </div>
  );
}
