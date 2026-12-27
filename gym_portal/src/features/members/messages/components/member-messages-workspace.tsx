'use client';

import { useCallback } from 'react';
import { toSharedMemberConversation } from '@/features/trainers/messages/lib/messages-rules';
import type { MemberMessagesInboxData } from '@/features/trainers/messages/types/trainer-messages.types';
import type { Locale } from '@/shared/i18n/config';
import {
  SharedMessagesWorkspace,
  type LoadSharedMessagesActionResult,
  type SendSharedMessageActionResult,
} from '@/shared/ui/messaging/messages-workspace';
import { loadMemberConversationMessagesAction, sendMemberMessageAction } from '../actions';

/**
 * Member Portal private messaging workspace adapting `SharedMessagesWorkspace`
 * to conversations with assigned trainers (`viewerRole="MEMBER"`).
 */
export function MemberMessagesWorkspace({
  locale,
  initialData,
}: {
  locale: Locale;
  initialData: MemberMessagesInboxData;
}) {
  const sharedConversations = initialData.conversations.map(toSharedMemberConversation);

  const handleLoadThread = useCallback(
    async (args: {
      conversationId: string;
      beforeId?: string | null;
      markAsRead?: boolean;
    }): Promise<LoadSharedMessagesActionResult> =>
      loadMemberConversationMessagesAction({ locale, ...args }),
    [locale]
  );

  const handleSendMessage = useCallback(
    async (args: {
      conversationId: string;
      body: string;
      clientTempId?: string;
    }): Promise<SendSharedMessageActionResult> => {
      const res = await sendMemberMessageAction({ locale, ...args });
      if (!res.ok) return res;
      return {
        ok: true,
        message: res.message,
        conversation: toSharedMemberConversation(res.conversation),
      };
    },
    [locale]
  );

  const resolveHeaderLink = useCallback(
    () => ({
      href: `/${locale}/member/appointments`,
      label: 'Appointments',
    }),
    [locale]
  );

  return (
    <SharedMessagesWorkspace
      viewerId={initialData.memberId}
      viewerRole="MEMBER"
      gymId={initialData.gymId}
      conversations={sharedConversations}
      initialThread={initialData.initialThread}
      source={initialData.source}
      listAriaLabel="Trainer conversations"
      searchLabel="Search conversations by trainer name"
      searchPlaceholder="Search trainer name..."
      emptyInboxDescription="Conversations with your assigned trainers will appear here once active."
      emptySelectionDescription="Choose one of your assigned trainers from the list to view message history and send a message."
      headerLinkResolver={resolveHeaderLink}
      onLoadThread={handleLoadThread}
      onSendMessage={handleSendMessage}
    />
  );
}
