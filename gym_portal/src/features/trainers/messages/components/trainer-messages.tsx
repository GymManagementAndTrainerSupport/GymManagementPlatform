import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { PortalErrorState } from '@/shared/layout/portal/portal-error-state';
import { MessagesWorkspaceSkeleton } from '@/shared/ui/messaging/messages-workspace';
import {
  getTrainerMessagesInbox,
  TrainerMessagesUnavailableError,
} from '../services/trainer-messages.service';
import { MessagesWorkspace } from './messages-workspace';

export { MessagesWorkspaceSkeleton as TrainerMessagesSkeleton };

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
      <PortalErrorState
        title="Unable to load messages"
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
