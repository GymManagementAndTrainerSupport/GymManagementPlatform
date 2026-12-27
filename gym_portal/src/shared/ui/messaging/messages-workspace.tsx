'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePortalFullBleed } from '@/shared/layout/portal/use-portal-full-bleed';
import { RefreshCwIcon } from '@/shared/ui/icons';
import {
  applyIncomingRealtimeEvent,
  mergeMessagesChronologically,
  sortSharedConversations,
  validateMessageBody,
} from '@/shared/utils/messages-rules';
import type {
  ChatMessage,
  MessageSenderRole,
  MessagesPageResult,
  RealtimeConnectionStatus,
  RealtimeMessageEvent,
  SharedConversationPeer,
  SharedConversationSummary,
} from '@/shared/utils/messaging.types';
import { SharedChatThread } from './chat-thread';
import { SharedConversationList } from './conversation-list';
import { useRealtimeMessages } from './use-realtime-messages';

type ThreadMeta = {
  hasMoreOlder: boolean;
  nextBeforeId: string | null;
  loaded: boolean;
};

type InboxState = {
  conversations: SharedConversationSummary[];
  messagesByConversation: Record<string, ChatMessage[]>;
};

export type LoadSharedMessagesActionResult =
  { ok: true; page: MessagesPageResult; readAt: string | null } | { ok: false; message: string };

export type SendSharedMessageActionResult =
  | { ok: true; message: ChatMessage; conversation: SharedConversationSummary }
  | {
      ok: false;
      reason: 'invalid' | 'not_found' | 'assignment_ended' | 'unavailable';
      error: string;
    };

function ConnectionStatusFooter({
  status,
  errorMessage,
  onReconnect,
}: {
  status: RealtimeConnectionStatus;
  errorMessage: string | null;
  onReconnect: () => void;
}) {
  if (status === 'mock_offline') {
    return null;
  }

  if (status === 'connected') {
    return (
      <div className="text-brand-300 flex shrink-0 items-center gap-2 border-t border-white/10 bg-black/35 px-4 py-2 text-[11px] font-medium">
        <span aria-hidden="true" className="bg-brand-400 size-1.5 rounded-full" />
        <span>Live connected</span>
      </div>
    );
  }

  if (status === 'connecting' || status === 'reconnecting') {
    return (
      <div className="flex shrink-0 items-center gap-2 border-t border-white/10 bg-black/35 px-4 py-2 text-[11px] text-amber-200">
        <span aria-hidden="true" className="size-1.5 animate-pulse rounded-full bg-amber-300" />
        <span>{status === 'reconnecting' ? 'Reconnecting…' : 'Connecting…'}</span>
      </div>
    );
  }

  return (
    <div className="flex shrink-0 items-center justify-between gap-2 border-t border-rose-300/20 bg-rose-500/10 px-4 py-2 text-[11px] text-rose-200">
      <span title={errorMessage ?? undefined} className="inline-flex min-w-0 items-center gap-2">
        <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-rose-400" />
        <span className="truncate">{errorMessage ?? 'Disconnected'}</span>
      </span>
      <button
        type="button"
        onClick={onReconnect}
        className="inline-flex shrink-0 items-center gap-1 font-semibold text-white hover:underline"
      >
        <RefreshCwIcon className="size-3" />
        Reconnect
      </button>
    </div>
  );
}

/**
 * Shared skeleton matching the full-bleed two-pane messaging layout across Trainer & Member portals.
 */
export function MessagesWorkspaceSkeleton() {
  const fullBleedRef = usePortalFullBleed<HTMLDivElement>();

  return (
    <div
      ref={fullBleedRef}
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

/**
 * Shared two-pane private messaging workspace reused across Trainer Portal and Member Portal.
 */
export function SharedMessagesWorkspace({
  viewerId,
  viewerRole,
  gymId,
  conversations: initialConversations,
  initialThread,
  source,
  listAriaLabel,
  searchLabel,
  searchPlaceholder,
  emptyInboxDescription,
  emptySelectionDescription,
  headerLinkResolver,
  onLoadThread,
  onSendMessage,
}: {
  viewerId: string;
  viewerRole: MessageSenderRole;
  gymId: string;
  conversations: SharedConversationSummary[];
  initialThread: MessagesPageResult | null;
  source: 'mock' | 'api';
  listAriaLabel?: string;
  searchLabel?: string;
  searchPlaceholder?: string;
  emptyInboxDescription?: string;
  emptySelectionDescription?: string;
  headerLinkResolver?: (peer: SharedConversationPeer) => { href: string; label: string } | null;
  onLoadThread: (args: {
    conversationId: string;
    beforeId?: string | null;
    markAsRead?: boolean;
  }) => Promise<LoadSharedMessagesActionResult>;
  onSendMessage: (args: {
    conversationId: string;
    body: string;
    clientTempId?: string;
  }) => Promise<SendSharedMessageActionResult>;
}) {
  const fullBleedRef = usePortalFullBleed<HTMLDivElement>();
  const [inbox, setInbox] = useState<InboxState>(() => ({
    conversations: initialConversations,
    messagesByConversation: initialThread
      ? { [initialThread.conversationId]: initialThread.messages }
      : {},
  }));
  const [selectedId, setSelectedId] = useState<string | null>(
    initialThread?.conversationId ?? null
  );
  const [threadMetaByConversation, setThreadMetaByConversation] = useState<
    Record<string, ThreadMeta>
  >(() =>
    initialThread
      ? {
          [initialThread.conversationId]: {
            hasMoreOlder: initialThread.hasMoreOlder,
            nextBeforeId: initialThread.nextBeforeId,
            loaded: true,
          },
        }
      : {}
  );
  const [draftByConversation, setDraftByConversation] = useState<Record<string, string>>({});
  const [loadingThreadId, setLoadingThreadId] = useState<string | null>(null);
  const [loadingOlderId, setLoadingOlderId] = useState<string | null>(null);
  const [loadErrorByConversation, setLoadErrorByConversation] = useState<
    Record<string, string | null>
  >({});
  const [sendErrorByConversation, setSendErrorByConversation] = useState<
    Record<string, string | null>
  >({});
  const [search, setSearch] = useState('');

  const selectedIdRef = useRef<string | null>(selectedId);
  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);
  const loadRequestSeqRef = useRef(0);

  const handleRealtimeEvent = useCallback(
    (event: RealtimeMessageEvent) => {
      setInbox((prev) =>
        applyIncomingRealtimeEvent(
          prev,
          event,
          selectedIdRef.current,
          viewerRole,
          sortSharedConversations
        )
      );
    },
    [viewerRole]
  );

  const realtime = useRealtimeMessages({
    source,
    viewerId,
    viewerRole,
    gymId,
    onEvent: handleRealtimeEvent,
  });

  const loadThread = useCallback(
    async (
      conversationId: string,
      options: { beforeId?: string | null; markAsRead?: boolean } = {}
    ) => {
      const requestSeq = ++loadRequestSeqRef.current;
      const isPagination = Boolean(options.beforeId);

      if (isPagination) {
        setLoadingOlderId(conversationId);
      } else {
        setLoadingThreadId(conversationId);
        setLoadErrorByConversation((prev) => ({ ...prev, [conversationId]: null }));
      }

      try {
        const res = await onLoadThread({
          conversationId,
          beforeId: options.beforeId,
          markAsRead: options.markAsRead,
        });

        if (!isPagination && loadRequestSeqRef.current !== requestSeq) {
          return;
        }

        if (!res.ok) {
          if (!isPagination) {
            setLoadErrorByConversation((prev) => ({ ...prev, [conversationId]: res.message }));
          }
          return;
        }

        setInbox((prev) => {
          const merged = mergeMessagesChronologically(
            prev.messagesByConversation[conversationId] ?? [],
            res.page.messages
          );

          if (!options.markAsRead) {
            return {
              ...prev,
              messagesByConversation: {
                ...prev.messagesByConversation,
                [conversationId]: merged,
              },
            };
          }

          const readAt = res.readAt ?? new Date().toISOString();
          return {
            conversations: prev.conversations.map((c) =>
              c.id === conversationId ? { ...c, unreadCount: 0 } : c
            ),
            messagesByConversation: {
              ...prev.messagesByConversation,
              [conversationId]: merged.map((msg) =>
                msg.senderRole !== viewerRole && !msg.readAt
                  ? { ...msg, deliveryStatus: 'READ', readAt }
                  : msg
              ),
            },
          };
        });

        setThreadMetaByConversation((prev) => ({
          ...prev,
          [conversationId]: {
            hasMoreOlder: res.page.hasMoreOlder,
            nextBeforeId: res.page.nextBeforeId,
            loaded: true,
          },
        }));
      } catch {
        if (!isPagination && loadRequestSeqRef.current === requestSeq) {
          setLoadErrorByConversation((prev) => ({
            ...prev,
            [conversationId]: 'Network error while loading this conversation. Please retry.',
          }));
        }
      } finally {
        if (isPagination) {
          setLoadingOlderId((cur) => (cur === conversationId ? null : cur));
        } else {
          setLoadingThreadId((cur) => (cur === conversationId ? null : cur));
        }
      }
    },
    [onLoadThread, viewerRole]
  );

  const handleSelectConversation = (conversationId: string) => {
    setSelectedId(conversationId);
    selectedIdRef.current = conversationId;
    const conv = inbox.conversations.find((c) => c.id === conversationId);
    const meta = threadMetaByConversation[conversationId];
    const needsFetch = !meta?.loaded || (conv && conv.unreadCount > 0);
    if (needsFetch) {
      void loadThread(conversationId, { markAsRead: true });
    }
  };

  const dispatchMessage = async (
    conversationId: string,
    rawBody: string,
    existingTempId?: string
  ) => {
    const validation = validateMessageBody(rawBody);
    if (!validation.ok) {
      setSendErrorByConversation((prev) => ({ ...prev, [conversationId]: validation.error }));
      return;
    }

    setSendErrorByConversation((prev) => ({ ...prev, [conversationId]: null }));
    const clientTempId =
      existingTempId ?? `temp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const optimistic: ChatMessage = {
      id: clientTempId,
      clientTempId,
      conversationId,
      senderId: viewerId,
      senderRole: viewerRole,
      body: validation.body,
      sentAt: new Date().toISOString(),
      readAt: null,
      deliveryStatus: 'SENDING',
      failureReason: null,
    };

    if (!existingTempId) {
      setDraftByConversation((prev) => ({ ...prev, [conversationId]: '' }));
    }

    setInbox((prev) => ({
      ...prev,
      messagesByConversation: {
        ...prev.messagesByConversation,
        [conversationId]: mergeMessagesChronologically(
          prev.messagesByConversation[conversationId] ?? [],
          [optimistic]
        ),
      },
    }));

    try {
      const result = await onSendMessage({
        conversationId,
        body: validation.body,
        clientTempId,
      });

      if (!result.ok) {
        setInbox((prev) => ({
          ...prev,
          messagesByConversation: {
            ...prev.messagesByConversation,
            [conversationId]: (prev.messagesByConversation[conversationId] ?? []).map((msg) =>
              msg.clientTempId === clientTempId || msg.id === clientTempId
                ? { ...msg, deliveryStatus: 'FAILED', failureReason: result.error }
                : msg
            ),
          },
        }));
        return;
      }

      setInbox((prev) => ({
        conversations: sortSharedConversations(
          prev.conversations.map((conv) =>
            conv.id === conversationId ? result.conversation : conv
          )
        ),
        messagesByConversation: {
          ...prev.messagesByConversation,
          [conversationId]: mergeMessagesChronologically(
            prev.messagesByConversation[conversationId] ?? [],
            [result.message]
          ),
        },
      }));
    } catch {
      setInbox((prev) => ({
        ...prev,
        messagesByConversation: {
          ...prev.messagesByConversation,
          [conversationId]: (prev.messagesByConversation[conversationId] ?? []).map((msg) =>
            msg.clientTempId === clientTempId || msg.id === clientTempId
              ? {
                  ...msg,
                  deliveryStatus: 'FAILED',
                  failureReason: 'Connection interrupted. Retry to send.',
                }
              : msg
          ),
        },
      }));
    }
  };

  const selectedConversation = inbox.conversations.find((c) => c.id === selectedId) ?? null;
  const activeMessages = selectedId ? (inbox.messagesByConversation[selectedId] ?? []) : [];
  const activeMeta = selectedId ? threadMetaByConversation[selectedId] : undefined;
  const activeDraft = selectedId ? (draftByConversation[selectedId] ?? '') : '';

  return (
    <div
      ref={fullBleedRef}
      data-portal-full-bleed=""
      className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)] overflow-hidden text-white md:grid-cols-[20rem_minmax(0,1fr)] lg:grid-cols-[22rem_minmax(0,1fr)]"
    >
      <div
        className={`${selectedId ? 'hidden md:flex' : 'flex'} min-h-0 flex-col overflow-hidden bg-zinc-950/55 backdrop-blur-md md:border-r md:border-white/10`}
      >
        <div className="min-h-0 flex-1 overflow-hidden">
          <SharedConversationList
            conversations={inbox.conversations}
            selectedId={selectedId}
            viewerRole={viewerRole}
            search={search}
            onSearchChange={setSearch}
            onSelect={handleSelectConversation}
            ariaLabel={listAriaLabel}
            searchLabel={searchLabel}
            searchPlaceholder={searchPlaceholder}
            emptyDescription={emptyInboxDescription}
          />
        </div>
        <ConnectionStatusFooter
          status={realtime.status}
          errorMessage={realtime.errorMessage}
          onReconnect={realtime.reconnect}
        />
      </div>

      <div
        className={`${selectedId ? 'flex' : 'hidden md:flex'} min-h-0 flex-col overflow-hidden bg-zinc-950/25 backdrop-blur-[2px]`}
      >
        <SharedChatThread
          viewerRole={viewerRole}
          conversation={selectedConversation}
          messages={activeMessages}
          draft={activeDraft}
          loadingInitial={
            Boolean(selectedId) && loadingThreadId === selectedId && activeMessages.length === 0
          }
          loadingOlder={Boolean(selectedId) && loadingOlderId === selectedId}
          hasMoreOlder={Boolean(activeMeta?.hasMoreOlder)}
          loadError={selectedId ? (loadErrorByConversation[selectedId] ?? null) : null}
          sendError={selectedId ? (sendErrorByConversation[selectedId] ?? null) : null}
          emptySelectionDescription={emptySelectionDescription}
          headerLinkResolver={headerLinkResolver}
          onBackToList={() => {
            setSelectedId(null);
            selectedIdRef.current = null;
          }}
          onLoadOlder={async () => {
            if (!selectedId || !activeMeta?.nextBeforeId) return;
            await loadThread(selectedId, { beforeId: activeMeta.nextBeforeId });
          }}
          onRetryLoad={() => {
            if (selectedId) void loadThread(selectedId, { markAsRead: true });
          }}
          onDraftChange={(value) => {
            if (!selectedId) return;
            setDraftByConversation((prev) => ({ ...prev, [selectedId]: value }));
          }}
          onSend={() => {
            if (!selectedId) return;
            void dispatchMessage(selectedId, activeDraft);
          }}
          onRetryFailed={(failedMsg) => {
            if (!selectedId) return;
            void dispatchMessage(
              selectedId,
              failedMsg.body,
              failedMsg.clientTempId ?? failedMsg.id
            );
          }}
          onDismissFailed={(failedMsgId) => {
            if (!selectedId) return;
            setInbox((prev) => ({
              ...prev,
              messagesByConversation: {
                ...prev.messagesByConversation,
                [selectedId]: (prev.messagesByConversation[selectedId] ?? []).filter(
                  (m) => m.id !== failedMsgId
                ),
              },
            }));
          }}
        />
      </div>
    </div>
  );
}
