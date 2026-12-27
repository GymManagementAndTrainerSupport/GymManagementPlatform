'use client';

import { useState } from 'react';
import { portalField } from '@/shared/layout/portal/portal-styles';
import { CloseIcon, PlusIcon } from '@/shared/ui/icons';
import { SHARED_PROFILE_LIMITS } from '@/shared/utils/profile-rules';

const labelCls = 'mb-1.5 block text-[11px] font-semibold tracking-[0.06em] text-white/55 uppercase';

/**
 * Reusable pill/tag list input with quick suggestions (used by Trainer specialties/certifications
 * and Member fitness dietary preferences / injury items).
 */
export function TagListEditor({
  id,
  label,
  values,
  placeholder,
  suggestions,
  maxTagLength = SHARED_PROFILE_LIMITS.tagMax,
  maxItems = SHARED_PROFILE_LIMITS.maxItemsPerList,
  onChange,
}: {
  id: string;
  label: string;
  values: string[];
  placeholder: string;
  suggestions?: readonly string[];
  maxTagLength?: number;
  maxItems?: number;
  onChange: (next: string[]) => void;
}) {
  const [draft, setDraft] = useState('');

  const addItem = (raw: string) => {
    const trimmed = raw.trim().slice(0, maxTagLength);
    if (!trimmed) return;
    if (values.some((v) => v.toLowerCase() === trimmed.toLowerCase())) {
      setDraft('');
      return;
    }
    if (values.length >= maxItems) return;
    onChange([...values, trimmed]);
    setDraft('');
  };

  return (
    <div>
      <label htmlFor={id} className={labelCls}>
        {label}
      </label>

      {values.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {values.map((item) => (
            <span
              key={item}
              className="bg-brand-400/15 text-brand-200 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
            >
              <span>{item}</span>
              <button
                type="button"
                aria-label={`Remove ${item}`}
                onClick={() => onChange(values.filter((v) => v !== item))}
                className="text-white/60 hover:text-white"
              >
                <CloseIcon className="size-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        <input
          id={id}
          type="text"
          maxLength={maxTagLength}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addItem(draft);
            }
          }}
          placeholder={placeholder}
          className={`${portalField} h-9 flex-1 rounded-md px-3 text-xs`}
        />
        <button
          type="button"
          onClick={() => addItem(draft)}
          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-md bg-white/[0.08] px-3 text-xs font-semibold text-white hover:bg-white/15"
        >
          <PlusIcon className="size-3.5" />
          <span>Add</span>
        </button>
      </div>

      {suggestions && suggestions.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {suggestions
            .filter((s) => !values.some((v) => v.toLowerCase() === s.toLowerCase()))
            .slice(0, 6)
            .map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => addItem(suggestion)}
                className="rounded-full bg-white/[0.04] px-2.5 py-0.5 text-[11px] text-white/65 hover:bg-white/10 hover:text-white"
              >
                + {suggestion}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
