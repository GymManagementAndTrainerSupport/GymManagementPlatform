'use client';

import { useId } from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from '@/shared/ui/icons';
import { portalField, portalGlassPanel, portalQuietButton } from './portal-styles';

const TABLE_EDGES = 'border-y first:border-l last:border-r';

export const portalTableClasses = {
  headCell: `${TABLE_EDGES} border-white/20 bg-black/70 py-4 font-semibold`,
  bodyCell: `${TABLE_EDGES} border-white/15 bg-zinc-900/75 group-hover:bg-zinc-800/80 motion-safe:transition-colors`,
  rowActionButton:
    'focus-visible:outline-brand-400 inline-flex h-8 items-center gap-1 border border-white/20 px-3 text-xs font-semibold whitespace-nowrap text-white hover:border-white/40 hover:bg-white/10 focus-visible:outline-2',
} as const;

export function PortalSelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className="mb-1.5 block text-[11px] font-semibold tracking-[0.08em] text-white/60 uppercase"
      >
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`${portalField} w-full px-3`}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} className="bg-zinc-900">
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function PortalPagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
}) {
  if (totalPages <= 1) return null;

  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, page * pageSize);

  return (
    <nav
      aria-label="Pagination"
      className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-4"
    >
      <p className="text-xs text-white/65 tabular-nums">
        Showing {startItem}–{endItem} of {totalItems}
      </p>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
          className={`${portalQuietButton} h-9 px-2.5 text-xs disabled:cursor-not-allowed disabled:opacity-40`}
        >
          <ChevronLeftIcon className="size-3.5" />
          <span className="hidden sm:inline">Prev</span>
        </button>

        {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => {
          const current = pageNumber === page;
          return (
            <button
              key={pageNumber}
              type="button"
              onClick={() => onPageChange(pageNumber)}
              aria-current={current ? 'page' : undefined}
              className={`focus-visible:outline-brand-400 grid h-9 min-w-9 place-items-center border px-2.5 text-xs font-semibold tabular-nums focus-visible:outline-2 ${
                current
                  ? 'border-brand-400 bg-brand-400 text-black'
                  : 'border-white/20 bg-black/30 text-white hover:border-white/40 hover:bg-white/10'
              }`}
            >
              {pageNumber}
            </button>
          );
        })}

        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
          className={`${portalQuietButton} h-9 px-2.5 text-xs disabled:cursor-not-allowed disabled:opacity-40`}
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRightIcon className="size-3.5" />
        </button>
      </div>
    </nav>
  );
}

export function PortalTableSkeleton({
  ariaLabel = 'Loading records',
  rows = 6,
}: {
  ariaLabel?: string;
  rows?: number;
}) {
  return (
    <div aria-busy="true" aria-label={ariaLabel} className="py-1 sm:py-2">
      <div className="mb-6 space-y-2">
        <div className="h-9 w-52 animate-pulse bg-white/20" />
        <div className="h-4 w-72 animate-pulse bg-white/10" />
      </div>
      <div className="mb-3 h-5 w-36 animate-pulse bg-white/15" />
      <div className={`${portalGlassPanel} divide-y divide-white/10`}>
        {Array.from({ length: rows }, (_, row) => (
          <div key={row} className="flex items-center gap-3 px-5 py-3.5">
            <div className="size-9 animate-pulse rounded-full bg-white/15" />
            <div className="h-4 flex-1 animate-pulse bg-white/10" />
            <div className="hidden h-4 w-24 animate-pulse bg-white/10 md:block" />
            <div className="hidden h-4 w-28 animate-pulse bg-white/10 md:block" />
          </div>
        ))}
      </div>
    </div>
  );
}
