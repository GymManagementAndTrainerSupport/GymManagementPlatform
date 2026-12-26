'use client';

import { useEffect, useRef } from 'react';
import { SendIcon } from '@/shared/ui/icons';

/**
 * Shared rounded chat bubble used across Trainer/Member direct messaging and AI Assistant.
 */
export function ChatMessageBubble({
  isOwn,
  isFailed = false,
  headerSlot,
  metaSlot,
  belowSlot,
  children,
}: {
  isOwn: boolean;
  isFailed?: boolean;
  headerSlot?: React.ReactNode;
  metaSlot?: React.ReactNode;
  belowSlot?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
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
        {headerSlot && <div className="mb-1.5">{headerSlot}</div>}
        {children}
        {metaSlot && (
          <div
            className={`mt-1.5 flex items-center gap-2 text-[11px] ${
              isOwn ? 'justify-end' : 'justify-start'
            }`}
          >
            {metaSlot}
          </div>
        )}
      </div>
      {belowSlot}
    </div>
  );
}

/**
 * Auto-resizing chat composer shared between Trainer/Member Messages and AI Assistant.
 */
export function ChatComposer({
  inputId,
  label,
  placeholder = 'Write a message...',
  draft,
  maxLength,
  disabled = false,
  canSubmit,
  submitLabel = 'Send message',
  sendError,
  focusKey,
  variant = 'portal-bar',
  onDraftChange,
  onSend,
}: {
  inputId: string;
  label: string;
  placeholder?: string;
  draft: string;
  maxLength: number;
  disabled?: boolean;
  canSubmit: boolean;
  submitLabel?: string;
  sendError?: string | null;
  focusKey?: string;
  variant?: 'portal-bar' | 'pill';
  onDraftChange: (value: string) => void;
  onSend: () => void;
}) {
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [draft, focusKey]);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (canSubmit && !disabled) {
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
      <div
        className={
          variant === 'pill'
            ? 'flex items-center gap-2 rounded-full border border-white/15 bg-black/55 py-1 pr-2 pl-5 backdrop-blur-md sm:gap-3'
            : 'flex items-center gap-2 rounded-[22px] border border-white/15 bg-black/55 py-1 pr-1.5 pl-4 backdrop-blur-md sm:gap-3 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none'
        }
      >
        <div className="min-w-0 flex-1">
          <label htmlFor={inputId} className="sr-only">
            {label}
          </label>
          <textarea
            ref={inputRef}
            id={inputId}
            rows={1}
            maxLength={maxLength}
            disabled={disabled}
            value={draft}
            onChange={(e) => onDraftChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                if (canSubmit && !disabled) {
                  onSend();
                }
              }
            }}
            placeholder={placeholder}
            className="no-scrollbar block max-h-32 w-full resize-none border-0 bg-transparent py-1.5 text-sm leading-6 text-white placeholder:text-white/45 focus:outline-none disabled:opacity-50"
          />
        </div>
        {draft.trim().length > maxLength / 2 && (
          <span className="shrink-0 text-[11px] text-white/45">
            {draft.trim().length}/{maxLength}
          </span>
        )}
        <button
          type="submit"
          disabled={!canSubmit || disabled}
          aria-label={submitLabel}
          title={submitLabel}
          className="text-brand-400 hover:text-brand-300 focus-visible:outline-brand-400 inline-flex size-9 shrink-0 items-center justify-center focus-visible:outline-2 disabled:cursor-not-allowed disabled:text-white/25 motion-safe:transition-colors"
        >
          <SendIcon className="size-5" />
        </button>
      </div>
    </form>
  );
}
