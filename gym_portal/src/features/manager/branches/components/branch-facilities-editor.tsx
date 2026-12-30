'use client';

import { useState } from 'react';
import { portalFieldSurface } from '@/shared/layout/portal/portal-styles';
import { PlusIcon, TrashIcon } from '@/shared/ui/icons';
import { IMAGE_ACCEPT_ATTR, fileToOptimizedDataUrl } from '@/shared/utils/image-upload';
import {
  BRANCH_LIMITS,
  clonePresetToFacilityInput,
  makeBranchItemId,
} from '../lib/manager-branches-rules';
import type { ReusableFacilityPreset, SaveFacilityInput } from '../types/manager-branches.types';

/**
 * Simple branch-specific facilities editor with one-click reusable presets (copied
 * independently), inline single-field rows, availability checkbox, optional details,
 * confirmed deletion, and a single bottom input to add custom facilities.
 */
export function BranchFacilitiesEditor({
  facilities,
  presets,
  onChange,
  disabled = false,
  error,
}: {
  facilities: SaveFacilityInput[];
  presets: ReusableFacilityPreset[];
  onChange: (next: SaveFacilityInput[]) => void;
  disabled?: boolean;
  error?: string;
}) {
  const [draftName, setDraftName] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [readingFacilityId, setReadingFacilityId] = useState<string | null>(null);
  const [photoErrors, setPhotoErrors] = useState<Record<string, string>>({});

  const handleBrowseFacilityPhoto = async (
    index: number,
    facilityId: string,
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setReadingFacilityId(facilityId);
    setPhotoErrors((cur) => {
      const next = { ...cur };
      delete next[facilityId];
      return next;
    });
    try {
      const dataUrl = await fileToOptimizedDataUrl(file);
      updateItem(index, 'photoUrl', dataUrl);
    } catch (error) {
      setPhotoErrors((cur) => ({
        ...cur,
        [facilityId]: error instanceof Error ? error.message : 'Could not read image.',
      }));
    } finally {
      setReadingFacilityId(null);
    }
  };

  const updateItem = <K extends keyof SaveFacilityInput>(
    index: number,
    key: K,
    value: SaveFacilityInput[K]
  ) => {
    onChange(facilities.map((item, idx) => (idx === index ? { ...item, [key]: value } : item)));
  };

  const addCustomFacility = () => {
    const trimmed = draftName.trim();
    if (!trimmed || facilities.length >= BRANCH_LIMITS.maxFacilities) return;
    onChange([
      ...facilities,
      {
        id: makeBranchItemId('fac'),
        name: trimmed.slice(0, BRANCH_LIMITS.facilityNameMax),
        description: '',
        photoUrl: '',
        status: 'AVAILABLE',
      },
    ]);
    setDraftName('');
  };

  const addPreset = (preset: ReusableFacilityPreset) => {
    if (facilities.length >= BRANCH_LIMITS.maxFacilities) return;
    if (facilities.some((item) => item.name.toLowerCase() === preset.name.toLowerCase())) return;
    onChange([...facilities, clonePresetToFacilityInput(preset)]);
  };

  const removeFacility = (index: number) => {
    onChange(facilities.filter((_, idx) => idx !== index));
    setConfirmRemoveId(null);
  };

  const remainingPresets = presets.filter(
    (preset) => !facilities.some((item) => item.name.toLowerCase() === preset.name.toLowerCase())
  );

  return (
    <div className="space-y-2.5">
      {remainingPresets.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[11px] text-white/50">Quick add common facilities:</p>
          <div className="flex flex-wrap gap-1.5">
            {remainingPresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                disabled={disabled || facilities.length >= BRANCH_LIMITS.maxFacilities}
                onClick={() => addPreset(preset)}
                className="border border-white/15 bg-white/[0.04] px-2 py-0.5 text-[11px] text-white/75 hover:border-white/35 hover:text-white disabled:opacity-40"
              >
                + {preset.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {facilities.length === 0 ? (
        <p className="border border-dashed border-white/20 bg-black/25 px-3 py-3 text-center text-xs text-white/55">
          No facilities added yet. Pick a preset above or add a custom one below.
        </p>
      ) : (
        <ul className="space-y-1.5">
          {facilities.map((facility, index) => {
            const isAvailable = facility.status === 'AVAILABLE';
            const isExpanded = expandedId === facility.id;
            const isConfirmingRemove = confirmRemoveId === facility.id;

            return (
              <li key={facility.id} className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isAvailable}
                    disabled={disabled}
                    onChange={(e) =>
                      updateItem(index, 'status', e.target.checked ? 'AVAILABLE' : 'UNAVAILABLE')
                    }
                    title={
                      isAvailable
                        ? 'Available (uncheck if temporarily unavailable)'
                        : 'Temporarily unavailable'
                    }
                    aria-label={`${facility.name || `Facility ${index + 1}`} available`}
                    className="accent-brand-400 size-4 shrink-0 cursor-pointer disabled:opacity-40"
                  />

                  <input
                    type="text"
                    maxLength={BRANCH_LIMITS.facilityNameMax}
                    value={facility.name}
                    disabled={disabled}
                    onChange={(e) => updateItem(index, 'name', e.target.value)}
                    placeholder="Facility name"
                    aria-label={`Facility ${index + 1} name`}
                    className={`${portalFieldSurface} h-9 min-w-0 flex-1 px-2.5 text-xs ${
                      isAvailable ? '' : 'text-white/55 line-through'
                    }`}
                  />

                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => setExpandedId(isExpanded ? null : facility.id)}
                    className="inline-flex h-8 shrink-0 items-center border border-white/15 px-2 text-[11px] font-medium text-white/70 hover:bg-white/10 hover:text-white"
                  >
                    {isExpanded ? 'Less' : 'More'}
                  </button>

                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => setConfirmRemoveId(isConfirmingRemove ? null : facility.id)}
                    aria-label={`Remove ${facility.name || `facility ${index + 1}`}`}
                    className={`grid size-8 shrink-0 place-items-center border disabled:opacity-25 ${
                      isConfirmingRemove
                        ? 'border-rose-400/60 bg-rose-500/20 text-rose-200'
                        : 'border-white/15 text-white/55 hover:border-rose-400/40 hover:bg-rose-500/15 hover:text-rose-200'
                    }`}
                  >
                    <TrashIcon className="size-3.5" />
                  </button>
                </div>

                {isExpanded && (
                  <div className="space-y-2 border border-white/10 bg-white/[0.03] p-2.5 pl-6">
                    <div>
                      <label
                        htmlFor={`${facility.id}-desc`}
                        className="mb-1 block text-[10px] font-semibold tracking-[0.06em] text-white/50 uppercase"
                      >
                        Description (optional)
                      </label>
                      <input
                        id={`${facility.id}-desc`}
                        type="text"
                        maxLength={BRANCH_LIMITS.facilityDescriptionMax}
                        value={facility.description}
                        disabled={disabled}
                        onChange={(e) => updateItem(index, 'description', e.target.value)}
                        placeholder="Short note about this facility"
                        className={`${portalFieldSurface} h-8 w-full px-2.5 text-xs`}
                      />
                    </div>
                    <div>
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <label
                          htmlFor={`${facility.id}-photo`}
                          className="block text-[10px] font-semibold tracking-[0.06em] text-white/50 uppercase"
                        >
                          Photo (optional)
                        </label>
                        <label className="cursor-pointer border border-white/20 bg-white/[0.06] px-2 py-0.5 text-[10px] font-semibold text-white hover:border-white/40 hover:bg-white/10">
                          {readingFacilityId === facility.id ? 'Reading...' : 'Browse'}
                          <input
                            type="file"
                            accept={IMAGE_ACCEPT_ATTR}
                            disabled={disabled || readingFacilityId === facility.id}
                            onChange={(e) => handleBrowseFacilityPhoto(index, facility.id, e)}
                            className="sr-only"
                          />
                        </label>
                      </div>
                      {facility.photoUrl && (
                        <div className="relative mb-2 h-20 w-28 overflow-hidden border border-white/15 bg-black/40">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={facility.photoUrl}
                            alt={facility.name}
                            className="size-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => updateItem(index, 'photoUrl', '')}
                            aria-label={`Remove photo for ${facility.name}`}
                            className="absolute top-1 right-1 grid size-5 place-items-center bg-black/75 text-white/85 hover:bg-rose-500 hover:text-white"
                          >
                            <TrashIcon className="size-3" />
                          </button>
                        </div>
                      )}
                      <input
                        id={`${facility.id}-photo`}
                        type="text"
                        value={facility.photoUrl}
                        disabled={disabled}
                        onChange={(e) => updateItem(index, 'photoUrl', e.target.value)}
                        placeholder="Or paste image URL (https://...)"
                        className={`${portalFieldSurface} h-8 w-full px-2.5 text-xs`}
                      />
                      {photoErrors[facility.id] && (
                        <p className="mt-1 text-[11px] text-rose-300">{photoErrors[facility.id]}</p>
                      )}
                    </div>
                  </div>
                )}

                {isConfirmingRemove && (
                  <div className="flex items-center justify-between gap-2 border border-rose-400/35 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-100">
                    <span className="truncate">
                      Remove &ldquo;{facility.name.trim() || `Facility ${index + 1}`}&rdquo;?
                    </span>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => setConfirmRemoveId(null)}
                        className="border border-white/20 px-2 py-0.5 text-[11px] font-semibold text-white/80 hover:bg-white/10"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => removeFacility(index)}
                        className="bg-rose-500 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-rose-400"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {error && (
        <p role="alert" className="text-xs text-rose-300">
          {error}
        </p>
      )}

      <div className="flex items-center gap-1.5 pt-1">
        <input
          type="text"
          maxLength={BRANCH_LIMITS.facilityNameMax}
          value={draftName}
          disabled={disabled || facilities.length >= BRANCH_LIMITS.maxFacilities}
          onChange={(e) => setDraftName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addCustomFacility();
            }
          }}
          placeholder="Add a custom facility..."
          aria-label="New custom facility name"
          className={`${portalFieldSurface} h-9 min-w-0 flex-1 px-3 text-xs`}
        />
        <button
          type="button"
          disabled={
            disabled || !draftName.trim() || facilities.length >= BRANCH_LIMITS.maxFacilities
          }
          onClick={addCustomFacility}
          className="inline-flex h-9 shrink-0 items-center gap-1 border border-white/20 bg-black/30 px-3 text-xs font-semibold text-white hover:border-white/40 hover:bg-white/10 disabled:opacity-40"
        >
          <PlusIcon className="size-3.5" />
          Add
        </button>
      </div>
    </div>
  );
}
