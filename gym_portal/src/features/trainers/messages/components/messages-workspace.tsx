'use client';

import { useCallback } from 'react';
import type { Locale } from '@/shared/i18n/config';
import {
  SharedMessagesWorkspace,
  type LoadSharedMessagesActionResult,
  type SendSharedMessageActionResult,
} from '@/shared/ui/messaging/messages-workspace';
import type { SharedConversationPeer } from '@/shared/utils/messaging.types';
import { loadConversationMessagesAction, sendTrainerMessageAction } from '../actions';
import { toSharedTrainerConversation } from '../lib/messages-rules';
import type { MessagesInboxData } from '../types/trainer-messages.types';

/**
 * Trainer Portal private messaging workspace adapting `SharedMessagesWorkspace`
 * to assigned members with member-code search and `View Progress` quick navigation.
 */
export function MessagesWorkspace({
  locale,
  initialData,
}: {
  locale: Locale;
  initialData: MessagesInboxData;
}) {
  const sharedConversations = initialData.conversations.map(toSharedTrainerConversation);

  const handleLoadThread = useCallback(
    async (args: {
      conversationId: string;
      beforeId?: string | null;
      markAsRead?: boolean;
    }): Promise<LoadSharedMessagesActionResult> =>
      loadConversationMessagesAction({ locale, ...args }),
    [locale]
  );

  const handleSendMessage = useCallback(
    async (args: {
      conversationId: string;
      body: string;
      clientTempId?: string;
    }): Promise<SendSharedMessageActionResult> => {
      const res = await sendTrainerMessageAction({ locale, ...args });
      if (!res.ok) return res;
      return {
        ok: true,
        message: res.message,
        conversation: toSharedTrainerConversation(res.conversation),
      };
    },
    [locale]
  );

  const resolveHeaderLink = useCallback(
    (peer: SharedConversationPeer) => ({
      href: `/${locale}/trainer/progress?memberId=${encodeURIComponent(peer.id)}`,
      label: 'View Progress',
    }),
    [locale]
  );

  return (
    <SharedMessagesWorkspace
      viewerId={initialData.trainerId}
      viewerRole="TRAINER"
      gymId={initialData.gymId}
      conversations={sharedConversations}
      initialThread={initialData.initialThread}
      source={initialData.source}
      listAriaLabel="Member conversations"
      searchLabel="Search conversations by member name"
      searchPlaceholder="Search member name or code..."
      emptyInboxDescription="Conversations appear here for members assigned to you."
      emptySelectionDescription="Choose an assigned member from the list to view message history and send messages."
      headerLinkResolver={resolveHeaderLink}
      onLoadThread={handleLoadThread}
      onSendMessage={handleSendMessage}
    />
  );
}
