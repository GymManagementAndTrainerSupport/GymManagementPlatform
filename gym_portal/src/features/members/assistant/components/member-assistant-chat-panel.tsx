'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { portalQuietButton } from '@/shared/layout/portal/portal-styles';
import { usePortalFullBleed } from '@/shared/layout/portal/use-portal-full-bleed';
import { AlertCircleIcon, ChevronRightIcon, DumbbellIcon, RefreshCwIcon } from '@/shared/ui/icons';
import { ChatComposer, ChatMessageBubble } from '@/shared/ui/messaging/chat-primitives';
import { ASSISTANT_PROMPT_LIMIT } from '../services/member-chatbot.service';
import type { AssistantChatMessage } from '../types/member-assistant.types';

export function MemberAssistantSkeleton() {
  const fullBleedRef = usePortalFullBleed<HTMLDivElement>();

  return (
    <div
      ref={fullBleedRef}
      data-portal-full-bleed=""
      aria-busy="true"
      aria-label="Loading AI Assistant"
      className="grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden"
    >
      <div className="flex justify-end gap-2 px-4 py-3 sm:px-6">
        <div className="h-8 w-8 animate-pulse rounded border border-white/10 bg-white/10" />
        <div className="h-8 w-36 animate-pulse rounded border border-white/10 bg-white/10" />
      </div>
      <div className="mx-auto w-full max-w-4xl space-y-4 px-4 py-4 sm:px-8">
        <div className="h-16 w-3/4 animate-pulse rounded-2xl bg-white/10" />
        <div className="ml-auto h-12 w-1/2 animate-pulse rounded-2xl bg-white/10" />
      </div>
      <div className="mx-auto w-full max-w-2xl px-6 pt-2 pb-5 sm:px-12">
        <div className="h-11 animate-pulse rounded-full bg-white/10" />
      </div>
    </div>
  );
}

export function MemberAssistantChatPanel({
  locale,
  gymName,
  messages,
  draft,
  sending,
  errorMessage,
  onDraftChange,
  onSendQuestion,
  onResetChat,
}: {
  locale: Locale;
  gymName: string;
  messages: AssistantChatMessage[];
  draft: string;
  sending: boolean;
  errorMessage: string | null;
  onDraftChange: (value: string) => void;
  onSendQuestion: (questionText?: string) => void;
  onResetChat: () => void;
}) {
  const fullBleedRef = usePortalFullBleed<HTMLDivElement>();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages.length, sending]);

  const canSubmit =
    !sending && draft.trim().length > 0 && draft.trim().length <= ASSISTANT_PROMPT_LIMIT;

  const isEmpty = messages.length === 0 && !sending;

  return (
    <div
      ref={fullBleedRef}
      data-portal-full-bleed=""
      aria-label="Member Assistant chat"
      className="grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden text-white"
    >
      {/* Minimal Top Actions */}
      <div className="flex shrink-0 items-center justify-end gap-2 px-4 py-2.5 sm:px-6">
        {!isEmpty && (
          <button
            type="button"
            onClick={onResetChat}
            aria-label="Reset conversation"
            title="Reset conversation"
            className="inline-flex size-8 items-center justify-center rounded border border-white/15 bg-black/45 text-white/70 hover:border-white/30 hover:text-white"
          >
            <RefreshCwIcon className="size-3.5" />
          </button>
        )}

        <Link
          href={`/${locale}/member/assistant/adaptive-training`}
          className={`${portalQuietButton} h-8 rounded px-2.5 text-xs`}
        >
          <DumbbellIcon className="text-brand-400 size-3.5 shrink-0" />
          <span>Workout Advice</span>
          <ChevronRightIcon className="size-3.5 shrink-0 text-white/55" />
        </Link>
      </div>

      {isEmpty ? (
        <div className="flex min-h-0 flex-col items-center justify-center px-6 pb-12 sm:px-12">
          <div className="w-full max-w-2xl text-center">
            <h2 className="text-2xl font-medium tracking-tight text-white sm:text-3xl">
              How can I help at {gymName}?
            </h2>

            <div className="mt-6 text-left">
              <ChatComposer
                variant="pill"
                inputId="member-assistant-prompt"
                label="Ask the gym assistant a question"
                placeholder="Ask about hours, plans, facilities, or rules..."
                draft={draft}
                maxLength={ASSISTANT_PROMPT_LIMIT}
                disabled={sending}
                canSubmit={canSubmit}
                submitLabel="Ask assistant"
                onDraftChange={onDraftChange}
                onSend={() => onSendQuestion()}
              />
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="mx-auto mt-4 flex max-w-xl items-start gap-2.5 rounded-lg border border-rose-300/35 bg-rose-500/15 px-3.5 py-2.5 text-left text-xs text-rose-100"
              >
                <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-rose-300" />
                <div>
                  <p className="font-semibold">Assistant Unavailable</p>
                  <p className="mt-0.5 text-rose-100/85">{errorMessage}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Full-Page Scrollable Conversation Area */}
          <div ref={scrollRef} className="no-scrollbar min-h-0 overflow-y-auto px-4 py-4 sm:px-8">
            <div className="mx-auto w-full max-w-3xl space-y-6">
              {messages.map((msg) => {
                const isOwn = msg.senderRole === 'MEMBER';

                if (isOwn) {
                  return (
                    <ChatMessageBubble key={msg.id} isOwn isFailed={msg.status === 'ERROR'}>
                      <p className="break-words whitespace-pre-wrap">{msg.body}</p>
                    </ChatMessageBubble>
                  );
                }

                return (
                  <article
                    key={msg.id}
                    aria-label="Assistant response"
                    className="py-1 text-white/95"
                  >
                    <p className="text-[15px] leading-7 break-words whitespace-pre-wrap text-white/95">
                      {msg.body}
                    </p>
                  </article>
                );
              })}

              {sending && (
                <div
                  className="flex items-center gap-2.5 py-1 text-sm text-white/75"
                  aria-busy="true"
                >
                  <span className="bg-brand-400 size-2 shrink-0 animate-pulse rounded-full" />
                  <span>Searching {gymName} information…</span>
                </div>
              )}

              {errorMessage && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-lg border border-rose-300/35 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-100"
                >
                  <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-rose-300" />
                  <div>
                    <p className="font-semibold">Assistant Unavailable</p>
                    <p className="mt-0.5 text-rose-100/85">{errorMessage}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Rounded Inset Composer */}
          <div className="shrink-0 px-6 pt-2 pb-4 sm:px-12 lg:px-16">
            <div className="mx-auto w-full max-w-2xl">
              <ChatComposer
                variant="pill"
                inputId="member-assistant-prompt"
                label="Ask the gym assistant a question"
                placeholder="Ask about hours, plans, facilities, or rules..."
                draft={draft}
                maxLength={ASSISTANT_PROMPT_LIMIT}
                disabled={sending}
                canSubmit={canSubmit}
                submitLabel="Ask assistant"
                onDraftChange={onDraftChange}
                onSend={() => onSendQuestion()}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
