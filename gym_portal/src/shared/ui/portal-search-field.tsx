'use client';

import { useId } from 'react';
import { portalFieldSurface } from '@/shared/layout/portal/portal-styles';
import { CloseIcon, SearchIcon } from '@/shared/ui/icons';

type PortalSearchFieldSize = 'xs' | 'sm' | 'md';

const SIZE_CLASSES: Record<
  PortalSearchFieldSize,
  {
    icon: string;
    input: string;
    clearButton: string;
    clearIcon: string;
    paddingWithClear: string;
  }
> = {
  xs: {
    icon: 'left-3 size-3.5',
    input: 'h-8 pl-8 text-xs',
    clearButton: 'right-1.5 p-1',
    clearIcon: 'size-3',
    paddingWithClear: 'pr-7',
  },
  sm: {
    icon: 'left-3.5 size-4',
    input: 'h-9 pl-10 text-xs',
    clearButton: 'right-2 p-1',
    clearIcon: 'size-3.5',
    paddingWithClear: 'pr-9',
  },
  md: {
    icon: 'left-3.5 size-4',
    input: 'h-10 pl-10 text-sm',
    clearButton: 'right-2.5 p-1',
    clearIcon: 'size-3.5',
    paddingWithClear: 'pr-9',
  },
};

export interface PortalSearchFieldProps {
  id?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  size?: PortalSearchFieldSize;
  className?: string;
  inputClassName?: string;
  clearLabel?: string;
  autoComplete?: string;
}

/** Fully rounded search bar shared across portal toolbars, pickers, and messaging inboxes. */
export function PortalSearchField({
  id,
  label,
  value,
  onChange,
  placeholder,
  size = 'md',
  className = '',
  inputClassName = '',
  clearLabel = 'Clear search',
  autoComplete = 'off',
}: PortalSearchFieldProps) {
  const generatedId = useId();
  const resolvedId = id ?? generatedId;
  const sizing = SIZE_CLASSES[size];
  const hasValue = value.length > 0;
  const rightPadding = hasValue ? sizing.paddingWithClear : 'pr-4';

  return (
    <div className={`relative ${className}`}>
      <label htmlFor={resolvedId} className="sr-only">
        {label}
      </label>
      <SearchIcon
        aria-hidden="true"
        className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-white/50 ${sizing.icon}`}
      />
      <input
        id={resolvedId}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className={`${portalFieldSurface} w-full rounded-full ${sizing.input} ${rightPadding} [&::-webkit-search-cancel-button]:hidden ${inputClassName}`}
      />
      {hasValue && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label={clearLabel}
          className={`focus-visible:outline-brand-400 absolute top-1/2 -translate-y-1/2 rounded-full text-white/55 transition-colors hover:text-white focus-visible:outline-2 ${sizing.clearButton}`}
        >
          <CloseIcon className={sizing.clearIcon} />
        </button>
      )}
    </div>
  );
}
