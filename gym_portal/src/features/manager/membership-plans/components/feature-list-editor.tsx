'use client';

import { useState } from 'react';
import { portalFieldSurface } from '@/shared/layout/portal/portal-styles';
import { PlusIcon, TrashIcon } from '@/shared/ui/icons';
import { PLAN_LIMITS, makeFeatureId } from '../lib/membership-plans-rules';
import type { SaveFeatureInput } from '../types/membership-plans.types';

/**
 * Simple single-field feature editor shared between Membership Plan and Feature Template forms.
 * Each existing feature is edited inline in one input row; new features are added from the
 * single input bar at the bottom.
 */
export function FeatureListEditor({
  features,
  onChange,
  disabled = false,
  error,
}: {
  features: SaveFeatureInput[];
  onChange: (next: SaveFeatureInput[]) => void;
  disabled?: boolean;
  error?: string;
}) {
  const [draftName, setDraftName] = useState('');
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);

  const updateItem = <K extends keyof SaveFeatureInput>(
    index: number,
    key: K,
    value: SaveFeatureInput[K]
  ) => {
    onChange(features.map((item, idx) => (idx === index ? { ...item, [key]: value } : item)));
  };

  const addFeature = () => {
    const trimmed = draftName.trim();
    if (!trimmed || features.length >= PLAN_LIMITS.maxFeatures) return;
    onChange([
      ...features,
      {
        id: makeFeatureId('draft'),
        name: trimmed.slice(0, PLAN_LIMITS.featureNameMax),
        description: '',
        included: true,
        usageLimit: '',
      },
    ]);
    setDraftName('');
  };

  const removeFeature = (index: number) => {
    onChange(features.filter((_, idx) => idx !== index));
    setConfirmRemoveId(null);
  };

  const moveFeature = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= features.length) return;
    const copy = [...features];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onChange(copy);
  };

  return (
    <div className="space-y-2">
      {features.length === 0 ? (
        <p className="border border-dashed border-white/20 bg-black/25 px-3 py-3 text-center text-xs text-white/55">
          No features yet. Add one below or apply a template.
        </p>
      ) : (
        <ul className="space-y-1.5">
          {features.map((feature, index) => {
            const isConfirmingRemove = confirmRemoveId === feature.id;

            return (
              <li key={feature.id} className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={feature.included}
                    disabled={disabled}
                    onChange={(e) => updateItem(index, 'included', e.target.checked)}
                    title={
                      feature.included
                        ? 'Included (uncheck to exclude)'
                        : 'Excluded (check to include)'
                    }
                    aria-label={`Include ${feature.name || `feature ${index + 1}`}`}
                    className="accent-brand-400 size-4 shrink-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                  />

                  <input
                    type="text"
                    maxLength={PLAN_LIMITS.featureNameMax}
                    value={feature.name}
                    disabled={disabled}
                    onChange={(e) => updateItem(index, 'name', e.target.value)}
                    placeholder="Feature name"
                    aria-label={`Feature ${index + 1}`}
                    className={`${portalFieldSurface} h-9 min-w-0 flex-1 px-3 text-xs ${
                      feature.included ? '' : 'text-white/55 line-through'
                    }`}
                  />

                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      disabled={disabled || index === 0}
                      onClick={() => moveFeature(index, -1)}
                      aria-label={`Move feature ${index + 1} up`}
                      className="grid size-8 place-items-center border border-white/15 text-[11px] text-white/60 hover:bg-white/10 hover:text-white disabled:opacity-25"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={disabled || index === features.length - 1}
                      onClick={() => moveFeature(index, 1)}
                      aria-label={`Move feature ${index + 1} down`}
                      className="grid size-8 place-items-center border border-white/15 text-[11px] text-white/60 hover:bg-white/10 hover:text-white disabled:opacity-25"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => setConfirmRemoveId(isConfirmingRemove ? null : feature.id)}
                      aria-label={`Remove feature ${index + 1}`}
                      className={`grid size-8 place-items-center border disabled:opacity-25 ${
                        isConfirmingRemove
                          ? 'border-rose-400/60 bg-rose-500/20 text-rose-200'
                          : 'border-white/15 text-white/55 hover:border-rose-400/40 hover:bg-rose-500/15 hover:text-rose-200'
                      }`}
                    >
                      <TrashIcon className="size-3.5" />
                    </button>
                  </div>
                </div>

                {isConfirmingRemove && (
                  <div className="flex items-center justify-between gap-2 border border-rose-400/35 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-100">
                    <span className="truncate">
                      Remove &ldquo;{feature.name.trim() || `Feature ${index + 1}`}&rdquo;?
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
                        onClick={() => removeFeature(index)}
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

      {/* Single Add Input at the Bottom */}
      <div className="flex items-center gap-1.5 pt-1">
        <input
          type="text"
          maxLength={PLAN_LIMITS.featureNameMax}
          value={draftName}
          disabled={disabled || features.length >= PLAN_LIMITS.maxFeatures}
          onChange={(e) => setDraftName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addFeature();
            }
          }}
          placeholder="Add a new feature..."
          aria-label="New feature name"
          className={`${portalFieldSurface} h-9 min-w-0 flex-1 px-3 text-xs`}
        />
        <button
          type="button"
          disabled={disabled || !draftName.trim() || features.length >= PLAN_LIMITS.maxFeatures}
          onClick={addFeature}
          className="focus-visible:outline-brand-400 inline-flex h-9 shrink-0 items-center gap-1 border border-white/20 bg-black/30 px-3 text-xs font-semibold text-white hover:border-white/40 hover:bg-white/10 focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <PlusIcon className="size-3.5" />
          Add
        </button>
      </div>
    </div>
  );
}
