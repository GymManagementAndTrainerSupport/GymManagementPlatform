'use client';

import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { PortalAvatar } from '@/shared/layout/portal/portal-avatar';
import {
  AlertCircleIcon,
  CheckCheckIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  LockIcon,
  MessageIcon,
  RefreshCwIcon,
  SendIcon,
} from '@/shared/ui/icons';
import {
  canSendInConversation,
  formatDayLabel,
  formatMessageTime,
  MESSAGE_LIMITS,
} from '@/shared/utils/messages-rules';
import type {
  ChatMessage,
  MessageSenderRole,
  SharedConversationPeer,
  SharedConversationSummary,
} from '@/shared/utils/messaging.types';

function DeliveryIndicator({ status }: { status: ChatMessage['deliveryStatus'] }) {
  if (status === 'SENDING') {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] text-white/60">
        <ClockIcon className="size-3" />
        Sending…
      </span>
    );
  }
  if (status === 'FAILED') {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-300">
        <AlertCircleIcon className="size-3" />
        Failed
      </span>
    );
  }
  if (status === 'READ') {
    return (
      <span className="text-brand-300 inline-flex items-center gap-1 text-[11px]">
        <CheckCheckIcon className="size-3.5" />
        Read
      </span>
    );
  }
  if (status === 'DELIVERED') {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] text-white/60">
        <CheckCheckIcon className="size-3.5" />
        Delivered
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[11px] text-white/60">
      <CheckIcon className="size-3" />
      Sent
    </span>
  );
}

export function SharedChatThread({
  viewerRole,
  conversation,
  messages,
  draft,
  loadingInitial,
  loadingOlder,
  hasMoreOlder,
  loadError,
  sendError,
  emptySelectionDescription = 'Choose a conversation from the list to view message history and send messages.',
  emptyThreadDescription,
  headerLinkResolver,
  onBackToList,
  onLoadOlder,
  onRetryLoad,
  onDraftChange,
  onSend,
  onRetryFailed,
  onDismissFailed,
}: {
  viewerRole: MessageSenderRole;
  conversation: SharedConversationSummary | null;
  messages: ChatMessage[];
  draft: string;
  loadingInitial: boolean;
  loadingOlder: boolean;
  hasMoreOlder: boolean;
  loadError: string | null;
  sendError: string | null;
  emptySelectionDescription?: string;
  emptyThreadDescription?: string;
  headerLinkResolver?: (peer: SharedConversationPeer) => { href: string; label: string } | null;
  onBackToList: () => void;
  onLoadOlder: () => Promise<void>;
  onRetryLoad: () => void;
  onDraftChange: (value: string) => void;
  onSend: () => void;
  onRetryFailed: (failedMessage: ChatMessage) => void;
  onDismissFailed: (failedMessageId: string) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const prevScrollMetricsRef = useRef<{ height: number; top: number } | null>(null);
  const lastConversationIdRef = useRef<string | null>(null);
  const lastTailMessageIdRef = useRef<string | null>(null);

  // Maintain bottom scroll on conversation switch or newly arrived/sent latest messages,
  // while preserving visual scroll position when prepending older messages.
  useLayoutEffect(() => {
    const container = scrollRef.current;
    if (!container || !conversation) return;

    if (prevScrollMetricsRef.current) {
      const delta = container.scrollHeight - prevScrollMetricsRef.current.height;
      container.scrollTop = prevScrollMetricsRef.current.top + Math.max(0, delta);
      prevScrollMetricsRef.current = null;
      return;
    }

    const tailId = messages[messages.length - 1]?.id ?? null;
    const switchedConversation = lastConversationIdRef.current !== conversation.id;
    const tailChanged = tailId !== lastTailMessageIdRef.current;

    if (switchedConversation) {
      lastConversationIdRef.current = conversation.id;
      lastTailMessageIdRef.current = tailId;
      container.scrollTop = container.scrollHeight;
      return;
    }

    if (tailChanged) {
      const distanceFromBottom =
        container.scrollHeight - container.scrollTop - container.clientHeight;
      const latestIsOwn = messages[messages.length - 1]?.senderRole === viewerRole;
      lastTailMessageIdRef.current = tailId;
      if (latestIsOwn || distanceFromBottom < 140) {
        container.scrollTop = container.scrollHeight;
      }
    }
  }, [conversation, messages, loadingInitial, viewerRole]);

  useEffect(() => {
    if (!conversation) {
      lastConversationIdRef.current = null;
      lastTailMessageIdRef.current = null;
    }
  }, [conversation]);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [draft, conversation?.id]);

  const handleLoadOlderClick = async () => {
    const container = scrollRef.current;
    if (container) {
      prevScrollMetricsRef.current = {
        height: container.scrollHeight,
        top: container.scrollTop,
      };
    }
    await onLoadOlder();
  };

  if (!conversation) {
    return (
      <section
        aria-label="Conversation thread"
        className="hidden h-full flex-col items-center justify-center px-6 py-12 text-center md:flex"
      >
        <span className="grid size-12 place-items-center border border-white/15 bg-black/40 text-white/65">
          <MessageIcon className="size-5" />
        </span>
        <h3 className="mt-4 text-base font-semibold text-white">Select a conversation</h3>
        <p className="mt-1.5 max-w-sm text-sm text-white/65">{emptySelectionDescription}</p>
      </section>
    );
  }

  const writable = canSendInConversation(conversation);
  const canSubmit = writable && draft.trim().length > 0 && draft.trim().length <= MESSAGE_LIMITS.bodyMax;
  const headerLink = headerLinkResolver ? headerLinkResolver(conversation.peer) : null;

  return (
    <section
      aria-label={`Conversation with ${conversation.peer.fullName}`}
      className="flex h-full min-h-0 flex-col"
    >
      {/* Selected Participant Header */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-black/35 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onBackToList}
            aria-label="Back to conversations"
            className="focus-visible:outline-brand-400 inline-flex size-9 shrink-0 items-center justify-center border border-white/20 bg-black/40 text-white hover:bg-white/10 focus-visible:outline-2 md:hidden"
          >
            <ChevronLeftIcon className="size-4" />
          </button>

          <PortalAvatar
            name={conversation.peer.fullName}
            avatarUrl={conversation.peer.avatarUrl}
            sizeClass="size-10"
            className="border-white/20 bg-white/10 text-white"
          />

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-base font-semibold text-white">
                {conversation.peer.fullName}
              </h3>
              {conversation.peer.badgeLabel && (
                <span className="text-brand-400 font-mono text-xs font-semibold">
                  {conversation.peer.badgeLabel}
                </span>
              )}
              {!writable && (
                <span className="border border-white/20 bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-white/75">
                  Assignment Ended
                </span>
              )}
            </div>
            <p className="mt-0.5 truncate text-xs text-white/65">
              {conversation.peer.branchName}
              {conversation.peer.detailLine ? ` · ${conversation.peer.detailLine}` : ''}
            </p>
          </div>
        </div>

        {headerLink && (
          <Link
            href={headerLink.href}
            className="text-brand-400 hover:text-brand-300 focus-visible:outline-brand-400 inline-flex shrink-0 items-center gap-1 text-xs font-semibold hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            <span>{headerLink.label}</span>
            <ChevronRightIcon className="size-3.5" />
          </Link>
        )}
      </header>

      {/* Scrollable Chronological History */}
      <div
        ref={scrollRef}
        className="no-scrollbar min-h-0 flex-1 space-y-2.5 overflow-y-auto px-4 py-4 sm:px-6 lg:px-8"
      >
        {loadingInitial ? (
          <div aria-busy="true" aria-label="Loading conversation history" className="space-y-3 py-4">
            <div className="h-12 w-3/4 animate-pulse border border-white/10 bg-white/10" />
            <div className="ml-auto h-12 w-2/3 animate-pulse border border-white/10 bg-white/10" />
            <div className="h-14 w-1/2 animate-pulse border border-white/10 bg-white/10" />
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="border border-rose-300/35 bg-rose-500/10 p-5 text-center text-white"
          >
            <AlertCircleIcon className="mx-auto size-5 text-rose-300" />
            <p className="mt-2 text-sm font-semibold">Unable to load messages</p>
            <p className="mt-1 text-xs text-white/75">{loadError}</p>
            <button
              type="button"
              onClick={onRetryLoad}
              className="mt-3 inline-flex h-8 items-center gap-1.5 border border-white/25 bg-black/40 px-3 text-xs font-semibold text-white hover:bg-white/10"
            >
              <RefreshCwIcon className="size-3.5" />
              Retry
            </button>
          </div>
        ) : (
          <>
            {hasMoreOlder && (
              <div className="flex justify-center pb-2">
                <button
                  type="button"
                  disabled={loadingOlder}
                  onClick={handleLoadOlderClick}
                  className="focus-visible:outline-brand-400 inline-flex h-8 items-center gap-1.5 border border-white/20 bg-black/50 px-3.5 text-xs font-semibold text-white/85 hover:border-white/35 hover:bg-white/10 hover:text-white focus-visible:outline-2 disabled:opacity-50"
                >
                  {loadingOlder ? 'Loading older messages…' : 'Load older messages'}
                </button>
              </div>
            )}

            {messages.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-sm font-semibold text-white">No messages yet</p>
                <p className="mt-1 text-xs text-white/65">
                  {emptyThreadDescription ??
                    `Send a message to start your private conversation with ${conversation.peer.fullName}.`}
                </p>
              </div>
            ) : (
              messages.map((msg, index) => {
                const prev = index > 0 ? messages[index - 1] : null;
                const showDayHeader = !prev || prev.sentAt.slice(0, 10) !== msg.sentAt.slice(0, 10);
                const isOwn = msg.senderRole === viewerRole;
                const isFailed = msg.deliveryStatus === 'FAILED';

                return (
                  <div key={msg.id}>
                    {showDayHeader && (
                      <div className="my-3 flex items-center gap-3">
                        <span className="h-px flex-1 bg-white/10" />
                        <span className="text-[11px] font-semibold tracking-[0.06em] text-white/50 uppercase">
                          {formatDayLabel(msg.sentAt)}
                        </span>
                        <span className="h-px flex-1 bg-white/10" />
                      </div>
                    )}

                    <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}>
                      <div
                        className={`max-w-[85%] rounded-2xl border px-3.5 py-2.5 text-sm leading-relaxed sm:max-w-[75%] ${
                          isOwn ? 'rounded-br-[3px]' : 'rounded-bl-[3px]'
                        } ${
                          isFailed
                            ? 'border-rose-400/50 bg-rose-500/15 text-white'
                            : isOwn
                              ? 'border-brand-400/35 bg-brand-400/15 text-white'
                              : 'border-white/15 bg-black/55 text-white/95'
                        }`}
                      >
                        <p className="break-words whitespace-pre-wrap">{msg.body}</p>
                        <div
                          className={`mt-1.5 flex items-center gap-2 text-[11px] ${
                            isOwn ? 'justify-end' : 'justify-start'
                          }`}
                        >
                          <span className="text-white/50">{formatMessageTime(msg.sentAt)}</span>
                          {isOwn && <DeliveryIndicator status={msg.deliveryStatus} />}
                        </div>
                      </div>

                      {isFailed && (
                        <div className="mt-1 flex items-center gap-2 text-xs text-rose-300">
                          <span>{msg.failureReason ?? 'Message could not be sent.'}</span>
                          <button
                            type="button"
                            onClick={() => onRetryFailed(msg)}
                            className="font-semibold underline hover:text-rose-200"
                          >
                            Retry
                          </button>
                          <button
                            type="button"
                            onClick={() => onDismissFailed(msg.id)}
                            className="text-white/55 hover:text-white"
                          >
                            Dismiss
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </>
        )}
      </div>

      {/* Composer or Ended-Assignment Notice */}
      <div className="shrink-0 px-3 py-2.5 sm:border-t sm:border-white/10 sm:bg-black/45 sm:px-6">
        {!writable ? (
          <div className="flex items-center gap-2.5 py-1 text-xs text-white/75">
            <LockIcon className="size-4 shrink-0 text-white/55" />
            <span>
              This coaching assignment has ended. Past messages stay readable, and new messages are
              disabled.
            </span>
          </div>
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (canSubmit) {
                onSend();
                inputRef.current?.focus();
              }
            }}
          >
            {sendError && (
              <p role="alert" className="mb-1.5 text-xs text-rose-300">
                {sendError}
              </p>
            )}
            <div className="flex items-center gap-2 rounded-[22px] border border-white/15 bg-black/55 py-1 pr-1.5 pl-4 backdrop-blur-md sm:gap-3 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
              <div className="min-w-0 flex-1">
                <label htmlFor={`chat-input-${conversation.id}`} className="sr-only">
                  Message {conversation.peer.fullName}
                </label>
                <textarea
                  ref={inputRef}
                  id={`chat-input-${conversation.id}`}
                  rows={1}
                  maxLength={MESSAGE_LIMITS.bodyMax}
                  value={draft}
                  onChange={(e) => onDraftChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      if (canSubmit) {
                        onSend();
                      }
                    }
                  }}
                  placeholder="Write a message..."
                  className="no-scrollbar block max-h-32 w-full resize-none border-0 bg-transparent py-1.5 text-sm leading-6 text-white placeholder:text-white/45 focus:outline-none"
                />
              </div>
              {draft.trim().length > MESSAGE_LIMITS.bodyMax / 2 && (
                <span className="shrink-0 text-[11px] text-white/45">
                  {draft.trim().length}/{MESSAGE_LIMITS.bodyMax}
                </span>
              )}
              <button
                type="submit"
                disabled={!canSubmit}
                aria-label="Send message"
                title="Send message"
                className="text-brand-400 hover:text-brand-300 focus-visible:outline-brand-400 inline-flex size-9 shrink-0 items-center justify-center focus-visible:outline-2 disabled:cursor-not-allowed disabled:text-white/25 motion-safe:transition-colors"
              >
                <SendIcon className="size-5" />
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
