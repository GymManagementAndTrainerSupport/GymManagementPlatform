import dynamic from 'next/dynamic';
import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { AlertCircleIcon } from '@/shared/ui/icons';
import { DashboardRetryButton } from '../../dashboard/components/dashboard-retry-button';
import { glassPanel, pageTitle } from '../../members/components/styles';
import {
  getTrainerMessagesInbox,
  TrainerMessagesUnavailableError,
} from '../services/trainer-messages.service';

const MessagesWorkspace = dynamic(
  () => import('./messages-workspace').then((mod) => mod.MessagesWorkspace),
  { loading: () => <TrainerMessagesSkeleton /> }
);

function TrainerMessagesError({ message }: { message: string }) {
  return (
    <div className="py-1 text-white sm:py-2">
      <h2 className={`${pageTitle} mb-6`}>Messages</h2>
      <section role="alert" className={`${glassPanel} border-rose-300/40 p-6 text-center sm:p-10`}>
        <span className="mx-auto grid size-11 place-items-center border border-rose-300/40 bg-rose-500/20 text-rose-200">
          <AlertCircleIcon className="size-5" />
        </span>
        <h3 className="mt-4 text-base font-semibold">Unable to load messages</h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-white/80">{message}</p>
        <div className="mt-5 flex justify-center">
          <DashboardRetryButton />
        </div>
      </section>
    </div>
  );
}

/**
 * Private trainer-member messaging workspace strictly scoped to the signed-in trainer's
 * assigned members within the active gym.
 */
export async function TrainerMessagesContent({
  locale,
  conversationId,
  memberId,
}: {
  locale: Locale;
  conversationId?: string | null;
  memberId?: string | null;
}) {
  await connection();
  const session = await requirePortalSession(locale, 'trainer');
  const ctx = { trainerId: session.user.id, gymId: session.gym?.id };

  let data;
  try {
    data = await getTrainerMessagesInbox(ctx, {
      initialConversationId: conversationId,
      initialMemberId: memberId,
    });
  } catch (error) {
    return (
      <TrainerMessagesError
        message={
          error instanceof TrainerMessagesUnavailableError
            ? error.message
            : 'Something went wrong while loading your messages. Please try again.'
        }
      />
    );
  }

  return <MessagesWorkspace locale={locale} initialData={data} />;
}

export function TrainerMessagesSkeleton() {
  return (
    <div
      data-portal-full-bleed=""
      aria-busy="true"
      aria-label="Loading messages"
      className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)] overflow-hidden md:grid-cols-[20rem_minmax(0,1fr)] lg:grid-cols-[22rem_minmax(0,1fr)]"
    >
      <div className="space-y-3 bg-zinc-950/55 p-4 md:border-r md:border-white/10">
        <div className="h-9 animate-pulse bg-white/10" />
        <div className="h-16 animate-pulse bg-white/10" />
        <div className="h-16 animate-pulse bg-white/10" />
        <div className="h-16 animate-pulse bg-white/10" />
      </div>
      <div className="hidden space-y-4 bg-zinc-950/25 p-6 md:block">
        <div className="h-12 animate-pulse bg-white/10" />
        <div className="h-14 w-2/3 animate-pulse bg-white/10" />
        <div className="ml-auto h-14 w-1/2 animate-pulse bg-white/10" />
      </div>
    </div>
  );
}
