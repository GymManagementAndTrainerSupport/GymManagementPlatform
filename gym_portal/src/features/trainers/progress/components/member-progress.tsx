import dynamic from 'next/dynamic';
import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { AlertCircleIcon } from '@/shared/ui/icons';
import { DashboardRetryButton } from '../../dashboard/components/dashboard-retry-button';
import { glassPanel, pageTitle } from '../../members/components/styles';
import {
  getAssignedProgressMembers,
  getMemberProgressDetail,
  MemberProgressUnavailableError,
} from '../services/member-progress.service';
import type { ProgressTimeRange } from '../types/member-progress.types';

const MemberProgressExplorer = dynamic(
  () => import('./member-progress-explorer').then((mod) => mod.MemberProgressExplorer),
  { loading: () => <MemberProgressSkeleton /> }
);

const RANGES: ProgressTimeRange[] = ['30d', '90d', 'all'];

function ProgressError({ message }: { message: string }) {
  return (
    <div className="py-1 text-white sm:py-2">
      <h2 className={`${pageTitle} mb-6`}>Member Progress</h2>
      <section role="alert" className={`${glassPanel} border-rose-300/40 p-6 text-center sm:p-10`}>
        <span className="mx-auto grid size-11 place-items-center border border-rose-300/40 bg-rose-500/20 text-rose-200">
          <AlertCircleIcon className="size-5" />
        </span>
        <h3 className="mt-4 text-base font-semibold">Unable to load member progress</h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-white/80">{message}</p>
        <div className="mt-5 flex justify-center">
          <DashboardRetryButton />
        </div>
      </section>
    </div>
  );
}

/** Assigned-member progress overview, body measurements, workout logs, and insights. */
export async function MemberProgressContent({
  locale,
  memberId,
  range,
}: {
  locale: Locale;
  memberId?: string | null;
  range?: string | null;
}) {
  await connection();
  const session = await requirePortalSession(locale, 'trainer');
  const ctx = { trainerId: session.user.id, gymId: session.gym?.id };
  const initialRange: ProgressTimeRange =
    range && RANGES.includes(range as ProgressTimeRange) ? (range as ProgressTimeRange) : '30d';

  let membersResult;
  try {
    membersResult = await getAssignedProgressMembers(ctx);
  } catch (error) {
    return (
      <ProgressError
        message={
          error instanceof MemberProgressUnavailableError
            ? error.message
            : 'Something went wrong while loading your assigned members. Please try again.'
        }
      />
    );
  }

  const initialMemberId =
    memberId && membersResult.members.some((m) => m.id === memberId) ? memberId : null;

  let initialDetail = null;
  let initialError: string | null = null;

  if (initialMemberId) {
    try {
      initialDetail = await getMemberProgressDetail(ctx, initialMemberId, initialRange);
    } catch (error) {
      initialError =
        error instanceof MemberProgressUnavailableError
          ? error.message
          : 'Unable to load this member’s progress right now.';
    }
  }

  return (
    <MemberProgressExplorer
      key={initialMemberId ?? 'list'}
      locale={locale}
      initialData={{
        members: membersResult.members,
        initialMemberId,
        initialRange,
        initialDetail,
        initialError,
        source: membersResult.source,
      }}
    />
  );
}

export function MemberProgressSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading member progress" className="py-1 text-white sm:py-2">
      <div className="mb-5 space-y-2">
        <div className="h-9 w-56 animate-pulse bg-white/20" />
        <div className="h-4 w-80 animate-pulse bg-white/10" />
      </div>
      <div className="mb-5 h-24 animate-pulse border border-white/10 bg-white/5" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((card) => (
          <div key={card} className="h-24 animate-pulse border border-white/10 bg-white/5" />
        ))}
      </div>
    </div>
  );
}
