'use client';

import { useEffect, useId, useRef, useState } from 'react';
import {
  portalField,
  portalPrimaryButton,
  portalQuietButton,
} from '@/shared/layout/portal/portal-styles';
import { AlertCircleIcon, CloseIcon } from '@/shared/ui/icons';
import { hasDuplicateLockerNumber, isValidLockerNumber } from '../lib/desk-lockers-rules';
import type {
  AddDeskLockerInput,
  DeskLockerRecord,
  DeskLockerSize,
} from '../types/desk-lockers.types';

const LABEL_CLASS =
  'mb-1 block text-[10px] font-semibold tracking-[0.08em] text-white/65 uppercase';

export function AddLockerModal({
  open,
  branchId,
  branchName,
  existingLockers,
  isBusy,
  serverError,
  onSubmit,
  onClose,
}: {
  open: boolean;
  branchId: string;
  branchName: string;
  existingLockers: DeskLockerRecord[];
  isBusy: boolean;
  serverError: string | null;
  onSubmit: (input: AddDeskLockerInput) => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const numId = useId();
  const sectionId = useId();

  const [lockerNumber, setLockerNumber] = useState('');
  const [section, setSection] = useState('Bay A · Main Floor');
  const [size, setSize] = useState<DeskLockerSize>('STANDARD');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  if (!open) return null;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!isValidLockerNumber(lockerNumber)) {
      setLocalError('Enter a valid locker ID (e.g. L-125).');
      return;
    }
    if (hasDuplicateLockerNumber(existingLockers, branchId, lockerNumber)) {
      setLocalError(`Locker ${lockerNumber.trim().toUpperCase()} already exists in ${branchName}.`);
      return;
    }
    setLocalError(null);
    onSubmit({ lockerNumber, section, size });
  };

  const displayError = localError ?? serverError;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!isBusy) onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current && !isBusy) onClose();
      }}
      className="motion-safe:animate-sheet-up m-0 mt-auto max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-2xl border-t border-white/25 bg-zinc-950 p-0 text-white shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-sm sm:m-auto sm:max-h-[calc(100dvh-2rem)] sm:w-[calc(100%-2rem)] sm:max-w-md sm:animate-none sm:rounded-none sm:border sm:border-white/20"
    >
      <form onSubmit={handleSubmit} className="p-5 sm:p-6">
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden"
        />
        <div className="flex items-start justify-between gap-3 border-b border-white/15 pb-3.5">
          <div>
            <h2 id={titleId} className="text-base font-semibold text-white">
              Add New Locker
            </h2>
            <p className="mt-0.5 text-xs text-white/60">{branchName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isBusy}
            aria-label="Close modal"
            className="focus-visible:outline-brand-400 grid size-8 shrink-0 place-items-center text-white/70 hover:bg-white/10 hover:text-white focus-visible:outline-2"
          >
            <CloseIcon className="size-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <label htmlFor={numId} className={LABEL_CLASS}>
              Locker Number *
            </label>
            <input
              id={numId}
              type="text"
              maxLength={16}
              value={lockerNumber}
              onChange={(e) => setLockerNumber(e.target.value)}
              placeholder="e.g. L-125"
              className={`${portalField} w-full px-3 font-mono text-sm uppercase`}
            />
          </div>

          <div>
            <label htmlFor={sectionId} className={LABEL_CLASS}>
              Section / Zone
            </label>
            <input
              id={sectionId}
              type="text"
              maxLength={60}
              value={section}
              onChange={(e) => setSection(e.target.value)}
              placeholder="e.g. Bay A · Main Floor"
              className={`${portalField} w-full px-3 text-sm`}
            />
          </div>

          <div>
            <span className={LABEL_CLASS}>Locker Size</span>
            <div className="grid grid-cols-2 gap-2">
              {(['STANDARD', 'LARGE'] as const).map((option) => {
                const active = size === option;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSize(option)}
                    className={`focus-visible:outline-brand-400 border py-2 text-xs font-medium transition-colors focus-visible:outline-2 ${
                      active
                        ? 'border-brand-400 bg-brand-400/15 text-brand-300'
                        : 'border-white/15 bg-black/40 text-white/75 hover:border-white/30'
                    }`}
                  >
                    {option === 'STANDARD' ? 'Standard' : 'Large'}
                  </button>
                );
              })}
            </div>
          </div>

          {displayError && (
            <p
              role="alert"
              className="flex items-start gap-2 border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200"
            >
              <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-rose-300" />
              <span>{displayError}</span>
            </p>
          )}
        </div>

        <div className="mt-5 flex flex-col-reverse gap-2 border-t border-white/10 pt-4 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} disabled={isBusy} className={portalQuietButton}>
            Cancel
          </button>
          <button type="submit" disabled={isBusy} className={portalPrimaryButton}>
            {isBusy ? 'Adding…' : 'Add Locker'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
