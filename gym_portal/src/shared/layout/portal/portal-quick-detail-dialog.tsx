'use client';

import { useEffect, useId, useRef } from 'react';
import { CloseIcon } from '@/shared/ui/icons';
import { PortalAvatar } from './portal-avatar';

export type QuickDetailRow = {
  label: string;
  value: React.ReactNode;
};

/**
 * Shared quick-look member detail modal used across Trainer and Receptionist portals.
 * Uses native <dialog> for focus trapping, Escape handling, and backdrop click-to-close.
 */
export function PortalQuickDetailDialog({
  title,
  subtitle,
  avatarUrl,
  rows,
  footerNote,
  footerActions,
  closeLabel = 'Close details',
  onClose,
}: {
  title: string;
  subtitle?: string | null;
  avatarUrl?: string | null;
  rows: QuickDetailRow[];
  footerNote?: string | null;
  footerActions?: React.ReactNode;
  closeLabel?: string;
  onClose: () => void;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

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
      className="font-display border-t-brand-400 m-auto mb-0 w-full max-w-none border border-t-2 border-white/15 bg-zinc-950 p-0 text-white shadow-[0_24px_60px_rgba(0,0,0,0.6)] backdrop:bg-black/65 backdrop:backdrop-blur-sm sm:mb-auto sm:w-[calc(100%-2rem)] sm:max-w-lg"
    >
      <div className="flex items-start gap-4 border-b border-white/10 p-5">
        <PortalAvatar
          name={title}
          avatarUrl={avatarUrl}
          sizeClass="size-14"
          className="border-white/20 bg-white/10 text-base text-white"
        />
        <div className="min-w-0 flex-1">
          <h2
            id={titleId}
            className="font-heading text-2xl leading-tight font-semibold tracking-[0.02em] uppercase"
          >
            {title}
          </h2>
          {subtitle && (
            <p className="text-brand-400 mt-1 font-mono text-sm font-semibold tracking-wide">
              {subtitle}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={closeLabel}
          className="focus-visible:outline-brand-400 grid size-10 shrink-0 place-items-center border border-white/15 text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-2"
        >
          <CloseIcon className="size-5" />
        </button>
      </div>

      <dl className="grid gap-x-6 gap-y-4 p-5 sm:grid-cols-2">
        {rows.map((row) => (
          <div key={row.label} className="min-w-0">
            <dt className="text-[11px] font-semibold tracking-[0.08em] text-white/55 uppercase">
              {row.label}
            </dt>
            <dd className="mt-1 text-sm text-white">{row.value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-5 py-4">
        {footerNote && <p className="text-xs text-white/55">{footerNote}</p>}
        <div className="ms-auto flex flex-wrap items-center gap-2">
          {footerActions}
          <button
            type="button"
            onClick={onClose}
            className="bg-brand-400 hover:bg-brand-300 focus-visible:outline-brand-400 inline-flex h-10 items-center px-5 text-sm font-semibold text-black focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </dialog>
  );
}
