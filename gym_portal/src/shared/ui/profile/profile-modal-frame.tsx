'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { CheckIcon, ChevronLeftIcon, CloseIcon } from '@/shared/ui/icons';
import { ImageLightbox } from './image-lightbox';
import { ProfileAvatarRing } from './profile-avatar-ring';

export type ProfileModalMenuItem<SectionKey extends string> = {
  key: SectionKey;
  label: string;
  icon: React.ReactNode;
};

/**
 * Vertically oriented focused settings modal shared across Trainer and Member profiles.
 * Top-center avatar + identity above a scrollable section list, with back navigation and
 * unsaved-changes guard when editing sub-sections.
 */
export function ProfileModalFrame<SectionKey extends string>({
  open = true,
  fullName,
  subtitle,
  metaLine,
  avatarUrl,
  section,
  sectionTitle,
  menuItems,
  isDirty,
  notice,
  onSelectSection,
  onResetToOverview,
  onClose,
  onDirtyReset,
  children,
}: {
  open?: boolean;
  fullName: string;
  subtitle: string;
  metaLine?: string | null;
  avatarUrl: string | null;
  section: 'overview' | SectionKey;
  sectionTitle: string | null;
  menuItems: ProfileModalMenuItem<SectionKey>[];
  isDirty: boolean;
  notice: string | null;
  onSelectSection: (section: SectionKey) => void;
  onResetToOverview: () => void;
  onClose: () => void;
  onDirtyReset: () => void;
  children: React.ReactNode;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<'back' | 'close' | null>(null);

  useEffect(() => {
    if (!open) return;

    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    document.documentElement.classList.add('overflow-hidden');

    return () => {
      document.documentElement.classList.remove('overflow-hidden');
      if (dialog?.open) dialog.close();
    };
  }, [open]);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
  }, [section]);

  const requestClose = useCallback(() => {
    if (isDirty) {
      setPendingAction('close');
      return;
    }
    setPendingAction(null);
    onClose();
  }, [isDirty, onClose]);

  const requestBack = useCallback(() => {
    if (isDirty) {
      setPendingAction('back');
      return;
    }
    setPendingAction(null);
    onResetToOverview();
  }, [isDirty, onResetToOverview]);

  const confirmDiscard = () => {
    const action = pendingAction;
    setPendingAction(null);
    onDirtyReset();
    if (action === 'close') {
      onClose();
    } else {
      onResetToOverview();
    }
  };

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (lightboxOpen) {
          setLightboxOpen(false);
          return;
        }
        requestClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) requestClose();
      }}
      className="font-display relative m-0 flex h-dvh max-h-none w-full max-w-none flex-col overflow-hidden rounded-none border-0 bg-zinc-950 p-0 text-white shadow-none backdrop:bg-black/75 backdrop:backdrop-blur-sm sm:m-auto sm:h-[min(86dvh,42rem)] sm:w-[calc(100%-1.5rem)] sm:max-w-[24rem] sm:rounded-lg sm:border sm:border-white/10 sm:shadow-[0_24px_64px_rgba(0,0,0,0.75)]"
    >
      {/* Full-page header on mobile overview / Close icon on desktop modal / Sub-section header */}
      {section === 'overview' ? (
        <>
          <header className="flex h-13 shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-black/35 px-4 sm:hidden">
            <button
              type="button"
              onClick={requestClose}
              className="focus-visible:outline-brand-400 inline-flex h-8 items-center gap-1 pr-2 text-xs font-semibold text-white/75 hover:text-white focus-visible:outline-2"
            >
              <ChevronLeftIcon className="size-4" />
              <span>Back</span>
            </button>
            <span className="text-sm font-semibold text-white">Profile</span>
            <span className="w-12" aria-hidden="true" />
          </header>

          <button
            type="button"
            onClick={requestClose}
            aria-label="Close profile"
            className="focus-visible:outline-brand-400 absolute top-3 right-3 z-10 hidden size-8 place-items-center rounded-md text-white/60 hover:bg-white/10 hover:text-white focus-visible:outline-2 sm:grid"
          >
            <CloseIcon className="size-4.5" />
          </button>
        </>
      ) : (
        <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-black/35 px-4">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={requestBack}
              className="focus-visible:outline-brand-400 inline-flex h-8 items-center gap-1 pr-2 text-xs font-semibold text-white/75 hover:text-white focus-visible:outline-2"
            >
              <ChevronLeftIcon className="size-4" />
              <span>Back</span>
            </button>
            <span aria-hidden="true" className="text-white/25">
              |
            </span>
            <h2 id={titleId} className="truncate text-sm font-semibold text-white">
              {sectionTitle ?? ''}
            </h2>
          </div>

          <button
            type="button"
            onClick={requestClose}
            aria-label="Close profile"
            className="focus-visible:outline-brand-400 grid size-8 shrink-0 place-items-center rounded-md text-white/65 hover:bg-white/10 hover:text-white focus-visible:outline-2"
          >
            <CloseIcon className="size-4.5" />
          </button>
        </header>
      )}

      {/* Unsaved-Changes Confirmation Guard */}
      {pendingAction && (
        <div
          role="alertdialog"
          aria-label="Unsaved changes confirmation"
          className="shrink-0 border-b border-amber-300/30 bg-amber-400/15 px-4 py-3 text-xs text-amber-100"
        >
          <p className="font-semibold">You have unsaved changes.</p>
          <p className="mt-0.5 text-amber-100/80">Discard your edits and continue?</p>
          <div className="mt-2.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPendingAction(null)}
              className="border border-white/25 bg-black/50 px-3 py-1 text-xs font-semibold text-white hover:bg-white/10"
            >
              Keep Editing
            </button>
            <button
              type="button"
              onClick={confirmDiscard}
              className="bg-amber-300 px-3 py-1 text-xs font-semibold text-black hover:bg-amber-200"
            >
              Discard Changes
            </button>
          </div>
        </div>
      )}

      {/* Independently Scrollable Modal / Mobile Full-Page Content */}
      <div ref={bodyRef} className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-md sm:max-w-none">
          {section === 'overview' ? (
            <div className="pb-4">
              <div className="flex flex-col items-center px-6 pt-7 pb-5 text-center">
                <ProfileAvatarRing
                  name={fullName}
                  avatarUrl={avatarUrl}
                  sizeClass="size-20"
                  onOpen={() => setLightboxOpen(true)}
                />

                <h2 id={titleId} className="mt-3 text-base font-semibold text-white">
                  {fullName}
                </h2>
                <p className="text-brand-400 mt-0.5 text-xs font-medium">{subtitle}</p>
                {metaLine && <p className="mt-1 text-[11px] text-white/50">{metaLine}</p>}
              </div>

              <nav aria-label="Profile sections" className="space-y-0.5">
                {menuItems.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setPendingAction(null);
                      onSelectSection(item.key);
                    }}
                    className="focus-visible:outline-brand-400 flex w-full items-center gap-4 px-6 py-3 text-left text-white/90 hover:bg-white/[0.06] hover:text-white focus-visible:outline-2 motion-safe:transition-colors"
                  >
                    <span className="shrink-0 text-white/60">{item.icon}</span>
                    <span className="text-sm font-medium">{item.label}</span>
                  </button>
                ))}
              </nav>
            </div>
          ) : (
            <div className="p-5">
              {notice && (
                <div
                  role="status"
                  className="bg-brand-400/15 text-brand-200 mb-4 flex items-center gap-2 rounded-md px-3.5 py-2.5 text-xs font-medium"
                >
                  <CheckIcon className="text-brand-400 size-4 shrink-0" />
                  <span>{notice}</span>
                </div>
              )}
              {children}
            </div>
          )}
        </div>
      </div>

      {lightboxOpen && avatarUrl && (
        <ImageLightbox src={avatarUrl} alt={fullName} onClose={() => setLightboxOpen(false)} />
      )}
    </dialog>
  );
}
