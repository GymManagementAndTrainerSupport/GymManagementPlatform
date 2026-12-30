import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { PortalErrorState } from '@/shared/layout/portal/portal-error-state';
import { PortalTableSkeleton } from '@/shared/layout/portal/portal-table-parts';
import {
  TrainerMembersUnavailableError,
  getTrainerMembers,
} from '../services/trainer-members.service';
import type { TrainerMembersData } from '../types/trainer-members.types';
import { MembersExplorer } from './members-explorer';
import { pageTitle } from './styles';

function MembersError({ message }: { message: string }) {
  return (
    <div className="py-1 sm:py-2">
      <h2 className={`${pageTitle} mb-6`}>My Members</h2>
      <PortalErrorState title="Unable to load your members" message={message} />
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
  return <PortalTableSkeleton ariaLabel="Loading your members" />;
}
