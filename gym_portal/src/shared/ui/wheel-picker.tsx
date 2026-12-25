'use client';

import { useEffect, useRef } from 'react';

const ITEM_HEIGHT = 32;

export type WheelOption = {
  value: string;
  label: string;
};

/**
 * Vertically scrollable scroll-snap wheel column matching mobile/desktop wheel pickers:
 * supports mouse/touch wheel, click-to-center smooth scroll, and Up/Down arrow keys.
 */
export function WheelColumn({
  ariaLabel,
  options,
  value,
  onChange,
  fadeFromClass = 'from-zinc-900 via-zinc-900/75',
}: {
  ariaLabel: string;
  options: WheelOption[];
  value: string;
  onChange: (next: string) => void;
  fadeFromClass?: string;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const lastIndexRef = useRef<number>(-1);
  const programmaticTargetRef = useRef<number | null>(null);

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );

  // Align wheel position whenever the controlled value changes externally or on open.
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    if (lastIndexRef.current === selectedIndex) return;
    lastIndexRef.current = selectedIndex;
    el.scrollTop = selectedIndex * ITEM_HEIGHT;
  }, [selectedIndex]);

  const handleScroll = () => {
    const el = listRef.current;
    if (!el) return;
    const idx = Math.max(0, Math.min(options.length - 1, Math.round(el.scrollTop / ITEM_HEIGHT)));

    if (programmaticTargetRef.current !== null) {
      if (Math.abs(el.scrollTop - programmaticTargetRef.current * ITEM_HEIGHT) < 2) {
        programmaticTargetRef.current = null;
      } else {
        return;
      }
    }

    if (idx !== lastIndexRef.current) {
      lastIndexRef.current = idx;
      const picked = options[idx];
      if (picked && picked.value !== value) {
        onChange(picked.value);
      }
    }
  };

  const scrollToIndex = (idx: number) => {
    const clamped = Math.max(0, Math.min(options.length - 1, idx));
    const el = listRef.current;
    programmaticTargetRef.current = clamped;
    lastIndexRef.current = clamped;
    const picked = options[clamped];
    if (picked && picked.value !== value) {
      onChange(picked.value);
    }
    el?.scrollTo({ top: clamped * ITEM_HEIGHT, behavior: 'smooth' });
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      scrollToIndex(selectedIndex + 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      scrollToIndex(selectedIndex - 1);
    }
  };

  return (
    <div className="relative h-40 select-none">
      {/* Center selection guide lines */}
      <div
        aria-hidden="true"
        className="border-brand-400/75 pointer-events-none absolute inset-x-1 top-16 z-10 h-8 border-y"
      />

      {/* Top and bottom fade masks */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 z-10 h-14 bg-gradient-to-b ${fadeFromClass} to-transparent`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 h-14 bg-gradient-to-t ${fadeFromClass} to-transparent`}
      />

      <div
        ref={listRef}
        role="listbox"
        tabIndex={0}
        aria-label={ariaLabel}
        onScroll={handleScroll}
        onKeyDown={handleKeyDown}
        className="no-scrollbar focus-visible:outline-brand-400 h-full snap-y snap-mandatory overflow-y-auto focus-visible:outline-1"
      >
        <div aria-hidden="true" className="h-16" />
        {options.map((opt, idx) => {
          const isSelected = idx === selectedIndex;
          return (
            <button
              key={opt.value}
              type="button"
              role="option"
              aria-selected={isSelected}
              onClick={() => scrollToIndex(idx)}
              className={`flex h-8 w-full snap-center items-center justify-center truncate px-2 text-center transition-all duration-150 ${
                isSelected
                  ? 'text-sm font-semibold text-white'
                  : 'text-xs font-normal text-white/45 hover:text-white/75'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
        <div aria-hidden="true" className="h-16" />
      </div>
    </div>
  );
}
