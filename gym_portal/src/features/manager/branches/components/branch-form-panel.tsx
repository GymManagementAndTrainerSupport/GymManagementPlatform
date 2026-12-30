'use client';

import { useEffect, useId, useRef, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import {
  portalFieldSurface,
  portalPrimaryButton,
  portalQuietButton,
} from '@/shared/layout/portal/portal-styles';
import { CloseIcon, PlusIcon, TrashIcon } from '@/shared/ui/icons';
import { IMAGE_ACCEPT_ATTR, fileToOptimizedDataUrl } from '@/shared/utils/image-upload';
import { createManagerBranchAction, updateManagerBranchAction } from '../actions';
import {
  BRANCH_LIMITS,
  facilitiesToDraft,
  openingHoursToDraft,
} from '../lib/manager-branches-rules';
import type {
  BranchPackageLimit,
  ManagerBranchRecord,
  ManagerBranchStatus,
  ReusableFacilityPreset,
  SaveBranchFieldErrors,
  SaveBranchInput,
} from '../types/manager-branches.types';
import { BranchFacilitiesEditor } from './branch-facilities-editor';
import { BranchHoursEditor } from './branch-hours-editor';

const LABEL_CLASS =
  'mb-1 block text-[10px] font-semibold tracking-[0.08em] text-white/55 uppercase';
const SECTION_CLASS = 'text-brand-400 text-[11px] font-semibold tracking-[0.12em] uppercase';

function buildInitialBranchInput(editing: ManagerBranchRecord | null): SaveBranchInput {
  if (editing) {
    return {
      name: editing.name,
      description: editing.description ?? '',
      address: editing.address,
      locationLabel: editing.locationLabel,
      phone: editing.phone,
      email: editing.email ?? '',
      status: editing.status,
      timeZone: editing.openingHours.timeZone,
      weeklyHours: openingHoursToDraft(editing.openingHours),
      facilities: facilitiesToDraft(editing.facilities),
      photoUrls: editing.photos.map((photo) => photo.url),
    };
  }

  return {
    name: '',
    description: '',
    address: '',
    locationLabel: '',
    phone: '',
    email: '',
    status: 'ACTIVE',
    timeZone: 'Africa/Addis_Ababa',
    weeklyHours: {
      mon: { closed: false, open: '06:00', close: '22:00' },
      tue: { closed: false, open: '06:00', close: '22:00' },
      wed: { closed: false, open: '06:00', close: '22:00' },
      thu: { closed: false, open: '06:00', close: '22:00' },
      fri: { closed: false, open: '06:00', close: '22:00' },
      sat: { closed: false, open: '07:00', close: '20:00' },
      sun: { closed: true, open: '08:00', close: '18:00' },
    },
    facilities: [],
    photoUrls: [],
  };
}

/**
 * Native <dialog> Add / Edit Branch form docked as a compact right-side panel on large screens
 * and as a bottom sheet on small screens.
 */
export function BranchFormPanel({
  locale,
  editing,
  presets,
  onClose,
  onSaved,
}: {
  locale: Locale;
  editing: ManagerBranchRecord | null;
  presets: ReusableFacilityPreset[];
  onClose: () => void;
  onSaved: (branch: ManagerBranchRecord, packageLimit: BranchPackageLimit, isEdit: boolean) => void;
}) {
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<SaveBranchInput>(() => buildInitialBranchInput(editing));
  const [photoDraft, setPhotoDraft] = useState('');
  const [readingPhotos, setReadingPhotos] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [errors, setErrors] = useState<SaveBranchFieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  const setField = <K extends keyof SaveBranchInput>(key: K, value: SaveBranchInput[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    if (key in errors) {
      setErrors((current) => {
        const next = { ...current };
        delete next[key as keyof SaveBranchFieldErrors];
        return next;
      });
    }
  };

  const addPhotoUrl = () => {
    const trimmed = photoDraft.trim();
    if (!trimmed || form.photoUrls.length >= BRANCH_LIMITS.maxPhotos) return;
    setPhotoError(null);
    setField('photoUrls', [...form.photoUrls, trimmed]);
    setPhotoDraft('');
  };

  const handleBrowsePhotos = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0) return;

    const remainingSlots = BRANCH_LIMITS.maxPhotos - form.photoUrls.length;
    if (remainingSlots <= 0) {
      setPhotoError(`You can upload up to ${BRANCH_LIMITS.maxPhotos} branch photos.`);
      return;
    }

    setReadingPhotos(true);
    setPhotoError(null);
    try {
      const selected = files.slice(0, remainingSlots);
      const dataUrls = await Promise.all(selected.map((file) => fileToOptimizedDataUrl(file)));
      setField('photoUrls', [...form.photoUrls, ...dataUrls]);
      if (files.length > remainingSlots) {
        setPhotoError(`Added ${remainingSlots} photo(s); max ${BRANCH_LIMITS.maxPhotos} allowed.`);
      }
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : 'Could not read selected image.');
    } finally {
      setReadingPhotos(false);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setErrors({});
    setSubmitError(null);

    startTransition(async () => {
      const result = editing
        ? await updateManagerBranchAction(locale, editing.id, form)
        : await createManagerBranchAction(locale, form);

      if (!result.ok) {
        if (result.fieldErrors) setErrors(result.fieldErrors);
        setSubmitError(result.message);
        return;
      }

      onSaved(result.branch, result.packageLimit, Boolean(editing));
    });
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`${id}-title`}
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current && !pending) onClose();
      }}
      className="font-display border-t-brand-400 sm:border-l-brand-400 m-auto mb-0 flex max-h-[92dvh] w-full max-w-none flex-col border border-t-2 border-white/15 bg-zinc-950 p-0 text-white shadow-[-16px_0_48px_rgba(0,0,0,0.65)] backdrop:bg-black/70 backdrop:backdrop-blur-sm sm:my-0 sm:mr-0 sm:ml-auto sm:h-dvh sm:max-h-dvh sm:w-[calc(100%-2rem)] sm:max-w-[28rem] sm:border-t-0 sm:border-l"
    >
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5">
        <h2
          id={`${id}-title`}
          className="font-heading text-xl font-semibold tracking-[0.02em] uppercase"
        >
          {editing ? 'Edit Branch' : 'Add Branch'}
        </h2>
        <button
          type="button"
          onClick={onClose}
          disabled={pending}
          aria-label="Close branch form"
          className="focus-visible:outline-brand-400 grid size-8 shrink-0 place-items-center border border-white/15 text-white/75 hover:bg-white/10 hover:text-white focus-visible:outline-2 disabled:opacity-40"
        >
          <CloseIcon className="size-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {submitError && (
            <p
              role="alert"
              className="border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
            >
              {submitError}
            </p>
          )}

          {/* Basic Information */}
          <section className="space-y-3">
            <h3 className={SECTION_CLASS}>Basic Information</h3>

            <div className="grid grid-cols-[minmax(0,1fr)_7.5rem] gap-2.5">
              <div>
                <label htmlFor={`${id}-name`} className={LABEL_CLASS}>
                  Branch Name <span className="text-rose-300">*</span>
                </label>
                <input
                  id={`${id}-name`}
                  type="text"
                  maxLength={BRANCH_LIMITS.nameMax}
                  value={form.name}
                  onChange={(e) => setField('name', e.target.value)}
                  placeholder="e.g. Sarbet Branch"
                  disabled={pending}
                  className={`${portalFieldSurface} h-9 w-full px-3 text-xs`}
                />
                {errors.name && <p className="mt-1 text-xs text-rose-300">{errors.name}</p>}
              </div>

              <div>
                <label htmlFor={`${id}-status`} className={LABEL_CLASS}>
                  Status
                </label>
                <select
                  id={`${id}-status`}
                  value={form.status}
                  onChange={(e) => setField('status', e.target.value as ManagerBranchStatus)}
                  disabled={pending}
                  className={`${portalFieldSurface} h-9 w-full px-2 text-xs`}
                >
                  <option value="ACTIVE" className="bg-zinc-900">
                    Active
                  </option>
                  <option value="INACTIVE" className="bg-zinc-900">
                    Inactive
                  </option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor={`${id}-address`} className={LABEL_CLASS}>
                Street Address <span className="text-rose-300">*</span>
              </label>
              <input
                id={`${id}-address`}
                type="text"
                maxLength={BRANCH_LIMITS.addressMax}
                value={form.address}
                onChange={(e) => setField('address', e.target.value)}
                placeholder="Street name, landmark"
                disabled={pending}
                className={`${portalFieldSurface} h-9 w-full px-3 text-xs`}
              />
              {errors.address && <p className="mt-1 text-xs text-rose-300">{errors.address}</p>}
            </div>

            <div>
              <label htmlFor={`${id}-location`} className={LABEL_CLASS}>
                Area / City <span className="text-rose-300">*</span>
              </label>
              <input
                id={`${id}-location`}
                type="text"
                maxLength={BRANCH_LIMITS.locationMax}
                value={form.locationLabel}
                onChange={(e) => setField('locationLabel', e.target.value)}
                placeholder="e.g. Bole Sub-City, Addis Ababa"
                disabled={pending}
                className={`${portalFieldSurface} h-9 w-full px-3 text-xs`}
              />
              {errors.locationLabel && (
                <p className="mt-1 text-xs text-rose-300">{errors.locationLabel}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor={`${id}-phone`} className={LABEL_CLASS}>
                  Phone <span className="text-rose-300">*</span>
                </label>
                <input
                  id={`${id}-phone`}
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setField('phone', e.target.value)}
                  placeholder="0116624410"
                  disabled={pending}
                  className={`${portalFieldSurface} h-9 w-full px-3 text-xs`}
                />
                {errors.phone && <p className="mt-1 text-xs text-rose-300">{errors.phone}</p>}
              </div>

              <div>
                <label htmlFor={`${id}-email`} className={LABEL_CLASS}>
                  Email <span className="font-normal text-white/35">(opt.)</span>
                </label>
                <input
                  id={`${id}-email`}
                  type="email"
                  value={form.email}
                  onChange={(e) => setField('email', e.target.value)}
                  placeholder="branch@gym.com"
                  disabled={pending}
                  className={`${portalFieldSurface} h-9 w-full px-3 text-xs`}
                />
                {errors.email && <p className="mt-1 text-xs text-rose-300">{errors.email}</p>}
              </div>
            </div>

            <div>
              <label htmlFor={`${id}-desc`} className={LABEL_CLASS}>
                Description <span className="font-normal text-white/35">(optional)</span>
              </label>
              <textarea
                id={`${id}-desc`}
                rows={2}
                maxLength={BRANCH_LIMITS.descriptionMax}
                value={form.description}
                onChange={(e) => setField('description', e.target.value)}
                placeholder="Short overview shown on the public gym page"
                disabled={pending}
                className={`${portalFieldSurface} w-full p-2.5 text-xs`}
              />
            </div>

            {/* Branch Photos */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className={LABEL_CLASS}>
                  Branch Photos{' '}
                  <span className="font-normal text-white/35">
                    ({form.photoUrls.length}/{BRANCH_LIMITS.maxPhotos})
                  </span>
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={IMAGE_ACCEPT_ATTR}
                  multiple
                  className="sr-only"
                  onChange={handleBrowsePhotos}
                />
                <button
                  type="button"
                  disabled={
                    pending || readingPhotos || form.photoUrls.length >= BRANCH_LIMITS.maxPhotos
                  }
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex h-7 items-center gap-1 border border-white/25 bg-white/[0.06] px-2.5 text-[11px] font-semibold text-white hover:border-white/45 hover:bg-white/10 disabled:opacity-40"
                >
                  {readingPhotos ? 'Reading...' : 'Browse Images'}
                </button>
              </div>

              {form.photoUrls.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {form.photoUrls.map((url, idx) => (
                    <div
                      key={`${idx}-${url.slice(0, 32)}`}
                      className="group relative aspect-[4/3] overflow-hidden border border-white/15 bg-black/40"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt={`Branch photo ${idx + 1}`}
                        className="size-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setField(
                            'photoUrls',
                            form.photoUrls.filter((_, i) => i !== idx)
                          )
                        }
                        aria-label={`Remove photo ${idx + 1}`}
                        className="absolute top-1 right-1 grid size-6 place-items-center bg-black/75 text-white/85 hover:bg-rose-500 hover:text-white"
                      >
                        <TrashIcon className="size-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={photoDraft}
                  disabled={pending || form.photoUrls.length >= BRANCH_LIMITS.maxPhotos}
                  onChange={(e) => setPhotoDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addPhotoUrl();
                    }
                  }}
                  placeholder="Or paste image URL (https://...)"
                  aria-label="Add branch photo URL"
                  className={`${portalFieldSurface} h-8 min-w-0 flex-1 px-2.5 text-xs`}
                />
                <button
                  type="button"
                  disabled={pending || !photoDraft.trim()}
                  onClick={addPhotoUrl}
                  className="inline-flex h-8 shrink-0 items-center gap-1 border border-white/20 bg-black/30 px-2.5 text-xs font-semibold text-white hover:border-white/40 hover:bg-white/10 disabled:opacity-40"
                >
                  <PlusIcon className="size-3" />
                  Add
                </button>
              </div>
              {(photoError || errors.photoUrls) && (
                <p className="text-xs text-rose-300">{photoError ?? errors.photoUrls}</p>
              )}
            </div>
          </section>

          {/* Opening Hours */}
          <section className="space-y-2.5 border-t border-white/10 pt-4">
            <h3 className={SECTION_CLASS}>Opening Hours</h3>
            <BranchHoursEditor
              value={form.weeklyHours}
              onChange={(next) => setField('weeklyHours', next)}
              disabled={pending}
              error={errors.weeklyHours}
            />
          </section>

          {/* Facilities */}
          <section className="space-y-2.5 border-t border-white/10 pt-4">
            <h3 className={SECTION_CLASS}>Facilities &amp; Amenities</h3>
            <BranchFacilitiesEditor
              facilities={form.facilities}
              presets={presets}
              onChange={(next) => setField('facilities', next)}
              disabled={pending}
              error={errors.facilities}
            />
          </section>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-white/10 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            className={`${portalQuietButton} h-9 px-3 text-xs disabled:opacity-40`}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={pending}
            className={`${portalPrimaryButton} h-9 px-4 text-xs`}
          >
            {pending ? 'Saving...' : editing ? 'Save Branch' : 'Add Branch'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
