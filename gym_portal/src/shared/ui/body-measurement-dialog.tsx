'use client';

import { useEffect, useId, useRef, useState } from 'react';
import {
  portalField,
  portalPrimaryButton,
  portalQuietButton,
} from '@/shared/layout/portal/portal-styles';
import { CloseIcon } from '@/shared/ui/icons';
import type { BodyMeasurementInput } from '@/shared/utils/measurement-validation';

function parseOptionalNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : Number.NaN;
}

const fmtInitial = (value: number | null | undefined): string =>
  value === null || value === undefined ? '' : String(value);

/**
 * Shared top-layer `<dialog>` modal for adding or correcting body measurements (SRS FR-PRG-01/02/07).
 * Reused across Trainer Portal and Member Portal.
 */
export function BodyMeasurementFormDialog({
  open,
  title,
  subtitle,
  submitLabel = 'Save Measurement',
  todayIso,
  initialValues,
  pending,
  errorMessage,
  onClose,
  onSubmit,
}: {
  open: boolean;
  title: string;
  subtitle: string;
  submitLabel?: string;
  todayIso: string;
  initialValues?: BodyMeasurementInput | null;
  pending: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSubmit: (input: BodyMeasurementInput) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const [recordedDate, setRecordedDate] = useState(initialValues?.recordedDate ?? todayIso);
  const [weightKg, setWeightKg] = useState(fmtInitial(initialValues?.weightKg));
  const [heightCm, setHeightCm] = useState(fmtInitial(initialValues?.heightCm));
  const [bodyFatPercent, setBodyFatPercent] = useState(fmtInitial(initialValues?.bodyFatPercent));
  const [waistCm, setWaistCm] = useState(fmtInitial(initialValues?.waistCm));
  const [chestCm, setChestCm] = useState(fmtInitial(initialValues?.chestCm));
  const [hipsCm, setHipsCm] = useState(fmtInitial(initialValues?.hipsCm));
  const [armCm, setArmCm] = useState(fmtInitial(initialValues?.armCm));
  const [thighCm, setThighCm] = useState(fmtInitial(initialValues?.thighCm));
  const [notes, setNotes] = useState(initialValues?.notes ?? '');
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
    setLocalError(null);

    const parsed: BodyMeasurementInput = {
      recordedDate,
      weightKg: parseOptionalNumber(weightKg),
      heightCm: parseOptionalNumber(heightCm),
      bodyFatPercent: parseOptionalNumber(bodyFatPercent),
      waistCm: parseOptionalNumber(waistCm),
      chestCm: parseOptionalNumber(chestCm),
      hipsCm: parseOptionalNumber(hipsCm),
      armCm: parseOptionalNumber(armCm),
      thighCm: parseOptionalNumber(thighCm),
      notes: notes.trim() || null,
    };

    const numericFields = [
      parsed.weightKg,
      parsed.heightCm,
      parsed.bodyFatPercent,
      parsed.waistCm,
      parsed.chestCm,
      parsed.hipsCm,
      parsed.armCm,
      parsed.thighCm,
    ];

    if (numericFields.some((val) => Number.isNaN(val))) {
      setLocalError('Please enter valid numbers for measurements.');
      return;
    }

    if (numericFields.every((val) => val === null)) {
      setLocalError('Enter at least one body measurement value before saving.');
      return;
    }

    onSubmit(parsed);
  };

  const fields = [
    {
      id: 'meas-weight',
      label: 'Weight (kg)',
      value: weightKg,
      setValue: setWeightKg,
      placeholder: 'e.g. 64.0',
    },
    {
      id: 'meas-bf',
      label: 'Body Fat (%)',
      value: bodyFatPercent,
      setValue: setBodyFatPercent,
      placeholder: 'e.g. 22.5',
    },
    {
      id: 'meas-waist',
      label: 'Waist (cm)',
      value: waistCm,
      setValue: setWaistCm,
      placeholder: 'e.g. 71.8',
    },
    {
      id: 'meas-chest',
      label: 'Chest (cm)',
      value: chestCm,
      setValue: setChestCm,
      placeholder: 'e.g. 91.5',
    },
    {
      id: 'meas-hips',
      label: 'Hips (cm)',
      value: hipsCm,
      setValue: setHipsCm,
      placeholder: 'e.g. 96.2',
    },
    {
      id: 'meas-arm',
      label: 'Arm (cm)',
      value: armCm,
      setValue: setArmCm,
      placeholder: 'e.g. 29.5',
    },
    {
      id: 'meas-thigh',
      label: 'Thigh (cm)',
      value: thighCm,
      setValue: setThighCm,
      placeholder: 'e.g. 55.0',
    },
    {
      id: 'meas-height',
      label: 'Height (cm)',
      value: heightCm,
      setValue: setHeightCm,
      placeholder: 'e.g. 165',
    },
  ];

  const displayError = localError ?? errorMessage;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current && !pending) onClose();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded border border-white/20 bg-zinc-950 p-0 text-white shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-sm"
    >
      <form onSubmit={handleSubmit} className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b border-white/15 pb-3.5">
          <div>
            <h2 id={titleId} className="text-base font-semibold text-white">
              {title}
            </h2>
            <p className="mt-0.5 text-xs text-white/65">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            aria-label="Close modal"
            className="focus-visible:outline-brand-400 grid size-8 shrink-0 place-items-center rounded text-white/70 hover:bg-white/10 hover:text-white focus-visible:outline-2"
          >
            <CloseIcon className="size-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <label htmlFor="meas-date" className="block text-xs font-medium text-white/80">
              Measurement Date
            </label>
            <input
              id="meas-date"
              type="date"
              max={todayIso}
              value={recordedDate}
              onChange={(e) => setRecordedDate(e.target.value)}
              className={`${portalField} mt-1 w-full rounded px-3`}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {fields.map((field) => (
              <div key={field.id}>
                <label htmlFor={field.id} className="block text-xs font-medium text-white/80">
                  {field.label}
                </label>
                <input
                  id={field.id}
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min={0}
                  value={field.value}
                  onChange={(e) => field.setValue(e.target.value)}
                  placeholder={field.placeholder}
                  className={`${portalField} mt-1 w-full rounded px-2.5`}
                />
              </div>
            ))}
          </div>

          <div>
            <label htmlFor="meas-notes" className="block text-xs font-medium text-white/80">
              Note (optional)
            </label>
            <input
              id="meas-notes"
              type="text"
              maxLength={240}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Monthly body composition check"
              className={`${portalField} mt-1 w-full rounded px-3`}
            />
          </div>

          {displayError && (
            <p
              role="alert"
              className="rounded border border-rose-300/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200"
            >
              {displayError}
            </p>
          )}
        </div>

        <div className="mt-5 flex justify-end gap-2.5 border-t border-white/15 pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            className={`${portalQuietButton} rounded`}
          >
            Cancel
          </button>
          <button type="submit" disabled={pending} className={`${portalPrimaryButton} rounded`}>
            {pending ? 'Saving…' : submitLabel}
          </button>
        </div>
      </form>
    </dialog>
  );
}
