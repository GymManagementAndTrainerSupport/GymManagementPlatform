'use client';

import { useRouter } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { buttonClassName } from '@/shared/ui/button';
import { CloseIcon } from '@/shared/ui/icons';
import type { RegisterDictionary } from './register-gym-form';

type ModalContextValue = {
  /** The form tells the modal whether closing now would lose typed information. */
  reportDirty: (dirty: boolean) => void;
  /** Short introduction the form shows on its first step where the photo panel is hidden. */
  lead: string;
};

const ModalContext = createContext<ModalContextValue | null>(null);
/** The form's link to the modal it is shown in. */
export const useRegistrationModal = () => useContext(ModalContext);

/**
 * Registration over the current page (or over the home page when /register-gym is opened
 * directly). Wide screens: a
 * photo panel on the left (`aside`), the form on the right with its actions kept at the bottom, so
 * a step shows at once. Phones: the form fills the screen. Native dialog: focus stays inside and returns afterwards. Escape, the × button
 * and a click outside all close it by going back; when something was typed, the visitor confirms.
 */
export function RegisterGymModal({
  t,
  aside,
  closeHref,
  children,
}: {
  t: RegisterDictionary;
  aside: React.ReactNode;
  /** Where closing goes when the modal was opened directly; otherwise closing goes back. */
  closeHref?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dirty = useRef(false);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    // The page behind must not scroll while the modal is open.
    document.documentElement.classList.add('overflow-hidden');
    return () => {
      // Also runs when Next keeps this route hidden for Back navigation: a hidden dialog must not
      // stay open (it would make the visible page inert). It reopens if the route is shown again.
      dialog?.close();
      document.documentElement.classList.remove('overflow-hidden');
    };
  }, []);

  const close = useCallback(() => {
    if (closeHref) router.replace(closeHref, { scroll: false });
    else router.back();
  }, [closeHref, router]);

  const requestClose = useCallback(() => {
    if (dirty.current) setConfirming(true);
    else close();
  }, [close]);

  const context = useMemo<ModalContextValue>(
    () => ({
      reportDirty: (value) => {
        dirty.current = value;
      },
      lead: t.hero.description,
    }),
    [t.hero.description]
  );

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onClick={(event) => event.target === dialogRef.current && requestClose()}
      className="m-auto h-dvh max-h-none w-full max-w-none overflow-hidden bg-black p-0 text-white backdrop:bg-black/60 backdrop:backdrop-blur-md sm:h-[min(96dvh,52rem)] sm:w-[calc(100%-2rem)] sm:max-w-5xl sm:border sm:border-white/15"
    >
      <div className="grid h-full lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        {aside}
        <div className="relative flex min-h-0 flex-col">
          {/* Wide screens: the close button sits at the end of the form's stepper row. */}
          <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-8 lg:absolute lg:top-4 lg:right-5 lg:z-10 lg:border-0 lg:p-0">
            <h2
              id={titleId}
              className="font-heading text-2xl font-semibold tracking-[0.01em] uppercase sm:text-3xl lg:sr-only"
            >
              {t.meta.title}
            </h2>
            <button
              type="button"
              onClick={requestClose}
              aria-label={t.modal.close}
              className="focus-visible:outline-brand-400 grid size-11 shrink-0 place-items-center border border-white/15 hover:bg-white/5 focus-visible:outline-2"
            >
              <CloseIcon className="size-5" />
            </button>
          </div>

          {confirming && (
            <div
              role="alertdialog"
              aria-labelledby={`${titleId}-leave`}
              aria-describedby={`${titleId}-leave-body`}
              className="absolute inset-x-0 bottom-0 z-10 flex flex-col gap-3 border-t border-amber-400/40 bg-[#1d1708] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8"
            >
              <div>
                <p id={`${titleId}-leave`} className="font-semibold text-amber-100">
                  {t.modal.leaveTitle}
                </p>
                <p id={`${titleId}-leave-body`} className="text-sm text-amber-100/70">
                  {t.modal.leaveBody}
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  autoFocus
                  onClick={() => setConfirming(false)}
                  className={buttonClassName({ variant: 'outline', size: 'sm' })}
                >
                  {t.modal.keep}
                </button>
                <button
                  type="button"
                  onClick={close}
                  className={buttonClassName({ variant: 'primary', size: 'sm' })}
                >
                  {t.modal.leave}
                </button>
              </div>
            </div>
          )}

          <div className="flex min-h-0 flex-1 flex-col">
            <ModalContext.Provider value={context}>{children}</ModalContext.Provider>
          </div>
        </div>
      </div>
    </dialog>
  );
}
