import dynamic from 'next/dynamic';
import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { AlertCircleIcon } from '@/shared/ui/icons';
import { DashboardRetryButton } from '../../dashboard/components/dashboard-retry-button';
import {
  TrainerMembersUnavailableError,
  getTrainerMembers,
} from '../services/trainer-members.service';
import type { TrainerMembersData } from '../types/trainer-members.types';
import { glassPanel, pageTitle } from './styles';

const MembersExplorer = dynamic(
  () => import('./members-explorer').then((mod) => mod.MembersExplorer),
  { loading: () => <TrainerMembersSkeleton /> }
);

function MembersError({ message }: { message: string }) {
  return (
    <div className="py-1 sm:py-2">
      <h2 className={`${pageTitle} mb-6`}>My Members</h2>
      <section role="alert" className={`${glassPanel} border-rose-300/40 p-6 text-center sm:p-10`}>
        <span className="mx-auto grid size-11 place-items-center border border-rose-300/40 bg-rose-500/20 text-rose-200">
          <AlertCircleIcon className="size-5" />
        </span>
        <h3 className="mt-4 text-base font-semibold">Unable to load your members</h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-white/80">{message}</p>
        <div className="mt-5 flex justify-center">
          <DashboardRetryButton />
        </div>
      </section>
    </div>
  );
}

/** The trainer's assigned members, loaded for the signed-in trainer and active gym. */
export async function TrainerMembersContent({ locale }: { locale: Locale }) {
  await connection();
  const session = await requirePortalSession(locale, 'trainer');

  let data: TrainerMembersData;
  try {
    data = await getTrainerMembers({ trainerId: session.user.id, gymId: session.gym?.id });
  } catch (error) {
    return (
      <MembersError
        message={
          error instanceof TrainerMembersUnavailableError
            ? error.message
            : 'Something went wrong while loading your members. Please try again.'
        }
      />
    );
  }
  return <MembersExplorer locale={locale} data={data} />;
}

export function TrainerMembersSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading your members" className="py-1 sm:py-2">
      <div className="mb-6 space-y-2">
        <div className="h-9 w-52 animate-pulse bg-white/20" />
        <div className="h-4 w-72 animate-pulse bg-white/10" />
      </div>
      <div className="mb-3 h-5 w-36 animate-pulse bg-white/15" />
      <div className={`${glassPanel} divide-y divide-white/10`}>
        {[1, 2, 3, 4, 5, 6].map((row) => (
          <div key={row} className="flex items-center gap-3 px-5 py-3.5">
            <div className="size-9 animate-pulse rounded-full bg-white/15" />
            <div className="h-4 flex-1 animate-pulse bg-white/10" />
            <div className="hidden h-4 w-24 animate-pulse bg-white/10 md:block" />
            <div className="hidden h-4 w-28 animate-pulse bg-white/10 md:block" />
          </div>
        ))}
      </div>
    </div>
  );
}
