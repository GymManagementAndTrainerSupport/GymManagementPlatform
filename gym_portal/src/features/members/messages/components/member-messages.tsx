import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import {
  getMemberMessagesInbox,
  MemberMessagesUnavailableError,
} from '@/features/trainers/messages/services/trainer-messages.service';
import type { Locale } from '@/shared/i18n/config';
import { PortalErrorState } from '@/shared/layout/portal/portal-error-state';
import { MessagesWorkspaceSkeleton } from '@/shared/ui/messaging/messages-workspace';
import { MemberMessagesWorkspace } from './member-messages-workspace';

export { MessagesWorkspaceSkeleton as MemberMessagesSkeleton };

/**
 * Private member-trainer messaging workspace strictly scoped to the signed-in member
 * and their assigned trainers within the active gym.
 */
export async function MemberMessagesContent({
  locale,
  conversationId,
  trainerId,
}: {
  locale: Locale;
  conversationId?: string | null;
  trainerId?: string | null;
}) {
  await connection();
  const session = await requirePortalSession(locale, 'member');
  const ctx = { memberId: session.user.id, gymId: session.gym?.id };

  let data;
  try {
    data = await getMemberMessagesInbox(ctx, {
      initialConversationId: conversationId,
      initialTrainerId: trainerId,
    });
  } catch (error) {
    return (
      <PortalErrorState
        title="Unable to load messages"
        message={
          error instanceof MemberMessagesUnavailableError
            ? error.message
            : 'Something went wrong while loading your messages. Please try again.'
        }
      />
    );
  }

  return <MemberMessagesWorkspace locale={locale} initialData={data} />;
}
