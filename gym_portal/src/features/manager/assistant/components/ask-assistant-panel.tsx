'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { CloseIcon, SparklesIcon } from '@/shared/ui/icons';
import { ChatComposer, ChatMessageBubble } from '@/shared/ui/messaging/chat-primitives';
import { SUGGESTED_ASSISTANT_QUESTIONS } from '../lib/assistant-engine';
import type { AssistantChatMessage } from '../types/manager-assistant.types';

const PROMPT_MAX_LENGTH = 400;

/**
 * Right-docked native `<dialog>` sidebar drawer for conversational Q&A with the
 * Business Assistant (bottom sheet on mobile). Reuses shared `ChatMessageBubble`
 * and `ChatComposer` from the Member AI chat experience, with unboxed AI responses.
 */
export function AskAssistantDrawer({
  branchLabel,
  messages,
  onAsk,
  onReset,
  onClose,
}: {
  branchLabel: string;
  messages: AssistantChatMessage[];
  onAsk: (question: string) => void;
  onReset: () => void;
  onClose: () => void;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  const canSubmit = draft.trim().length > 0 && draft.trim().length <= PROMPT_MAX_LENGTH;

  const handleSend = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    setDraft('');
    onAsk(trimmed);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      className="font-display border-t-brand-400 sm:border-l-brand-400 m-auto mb-0 flex h-[82dvh] max-h-[82dvh] w-full max-w-none flex-col border border-t-2 border-white/15 bg-zinc-950 p-0 text-white shadow-[-16px_0_48px_rgba(0,0,0,0.65)] backdrop:bg-black/60 backdrop:backdrop-blur-xs sm:my-0 sm:mr-0 sm:ml-auto sm:h-dvh sm:max-h-dvh sm:max-w-md sm:border-t-0 sm:border-l-2"
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/15 px-5 py-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <SparklesIcon className="text-brand-400 size-4 shrink-0" />
            <h2 id={titleId} className="truncate text-sm font-semibold text-white">
              Ask Assistant
            </h2>
          </div>
          <p className="mt-0.5 text-[11px] text-white/50">Context: {branchLabel}</p>
        </div>

        <div className="flex items-center gap-2">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onReset}
              className="text-xs font-medium text-white/60 hover:text-white"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Ask Assistant"
            className="focus-visible:outline-brand-400 grid size-8 shrink-0 place-items-center border border-white/15 bg-white/5 text-white/75 hover:border-white/35 hover:text-white focus-visible:outline-2"
          >
            <CloseIcon className="size-4" />
          </button>
        </div>
      </div>

      {/* Starter questions — shown only before the first message */}
      {messages.length === 0 && (
        <div className="flex shrink-0 flex-wrap gap-1.5 border-b border-white/10 px-5 py-3">
          {SUGGESTED_ASSISTANT_QUESTIONS.map((question) => (
            <button
              key={question}
              type="button"
              onClick={() => onAsk(question)}
              className="focus-visible:outline-brand-400 rounded-full border border-white/15 bg-black/40 px-3 py-1 text-[11px] text-white/80 hover:border-white/35 hover:bg-white/10 hover:text-white focus-visible:outline-2"
            >
              {question}
            </button>
          ))}
        </div>
      )}

      {/* Scrollable conversation */}
      <div
        ref={scrollRef}
        className="no-scrollbar min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4"
      >
        {messages.length === 0 ? (
          <p className="py-10 text-center text-xs leading-relaxed text-white/50">
            Pick a question above or ask about revenue, renewals, attendance, or trainer capacity
            for {branchLabel}.
          </p>
        ) : (
          messages.map((message) => {
            if (message.role === 'manager') {
              return (
                <ChatMessageBubble key={message.id} isOwn>
                  <p className="break-words whitespace-pre-wrap">{message.content}</p>
                </ChatMessageBubble>
              );
            }

            return (
              <article key={message.id} aria-label="Assistant response" className="py-1">
                <p className="text-sm leading-6 break-words whitespace-pre-wrap text-white/95">
                  {message.content}
                </p>
                {message.basis && (
                  <p className="mt-1.5 text-[10px] font-medium tracking-wide text-white/45 uppercase">
                    Based on: {message.basis}
                  </p>
                )}
              </article>
            );
          })
        )}
      </div>

      {/* Shared pill composer */}
      <div className="shrink-0 border-t border-white/15 bg-black/30 px-4 py-3">
        <ChatComposer
          variant="pill"
          inputId="manager-assistant-input"
          label="Ask a question about gym performance"
          placeholder={`Ask about ${branchLabel}…`}
          draft={draft}
          maxLength={PROMPT_MAX_LENGTH}
          disabled={false}
          canSubmit={canSubmit}
          submitLabel="Ask assistant"
          onDraftChange={setDraft}
          onSend={handleSend}
        />
      </div>
    </dialog>
  );
}
