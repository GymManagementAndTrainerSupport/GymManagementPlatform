'use client';

import Image from 'next/image';
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import { CloseIcon } from '@/shared/ui/icons';
import { fill } from '../../lib/content';
import type { JoinShared } from './join-gym';

type DialogContextValue = {
  /** Whether closing now would lose what the visitor typed. */
  reportDirty: (dirty: boolean) => void;
  titleId: string;
};

const DialogContext = createContext<DialogContextValue | null>(null);
export const useJoinDialog = () => useContext(DialogContext)!;

/**
 * The modal frame: full screen on phones, a centred panel on wider screens. Native dialog, so
 * focus stays inside and returns to the page afterwards. Escape, × and a click outside close
 * it; when details were typed the visitor confirms first. Content (stepper, step, actions) is
 * the child's.
 */
export function JoinDialog({
  shared: { t, theme, gym },
  onClose,
  children,
}: {
  shared: JoinShared;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dirty = useRef(false);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    document.documentElement.classList.add('overflow-hidden');
    return () => {
      dialog?.close();
      document.documentElement.classList.remove('overflow-hidden');
    };
  }, []);

  const requestClose = useCallback(() => {
    if (dirty.current) setConfirming(true);
    else onClose();
  }, [onClose]);

  const [context] = useState<DialogContextValue>(() => ({
    reportDirty: (value) => {
      dirty.current = value;
    },
    titleId,
  }));

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onClick={(event) => event.target === dialogRef.current && requestClose()}
      className={`${theme.dialog} font-site-body m-auto h-dvh max-h-none w-full max-w-none overflow-hidden p-0 backdrop:bg-black/60 backdrop:backdrop-blur-md sm:h-[min(94dvh,50rem)] sm:w-[calc(100%-2rem)] sm:max-w-3xl print:static print:h-auto print:max-w-none print:overflow-visible print:border-0 print:bg-white print:text-black print:shadow-none`}
    >
      <div className="relative flex h-full flex-col print:block print:h-auto">
        <header
          className={`flex items-center gap-3 border-b px-5 py-3 sm:px-7 print:hidden ${theme.line}`}
        >
          {gym.logo && (
            <Image
              src={gym.logo.url}
              alt=""
              width={40}
              height={40}
              unoptimized={gym.logo.url.endsWith('.svg')}
              className="size-9 shrink-0 object-contain"
            />
          )}
          <h2 id={titleId} className={`${theme.title} min-w-0 flex-1 truncate`}>
            {fill(t.title, { gym: gym.name })}
          </h2>
          <button
            type="button"
            onClick={requestClose}
            aria-label={t.close}
            className={`grid size-11 shrink-0 place-items-center border focus-visible:outline-2 focus-visible:outline-current ${theme.line}`}
          >
            <CloseIcon className="size-5" />
          </button>
        </header>

        <div className="flex min-h-0 flex-1 flex-col print:block">
          <DialogContext.Provider value={context}>{children}</DialogContext.Provider>
        </div>

        {confirming && (
          <div
            role="alertdialog"
            aria-labelledby={`${titleId}-leave`}
            aria-describedby={`${titleId}-leave-body`}
            className={`${theme.footer} absolute inset-x-0 bottom-0 z-10 flex flex-col gap-3 border-t-4 border-amber-500 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7`}
          >
            <div>
              <p id={`${titleId}-leave`} className="font-semibold">
                {t.leave.title}
              </p>
              <p id={`${titleId}-leave-body`} className={`text-sm ${theme.muted}`}>
                {t.leave.body}
              </p>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                autoFocus
                onClick={() => setConfirming(false)}
                className={theme.secondary}
              >
                {t.leave.keep}
              </button>
              <button type="button" onClick={onClose} className={theme.primary}>
                {t.leave.leave}
              </button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
