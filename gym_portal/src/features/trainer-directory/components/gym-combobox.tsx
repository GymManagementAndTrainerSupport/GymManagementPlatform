'use client';

import { useId, useRef, useState } from 'react';
import { CloseIcon } from '@/shared/ui/icons';
import type { Option } from '../types';

const MAX_SHOWN = 50;

/**
 * Type-to-search gym picker (WAI-ARIA combobox with a list popup). Typing filters the gyms from
 * the backend's filter options; ↑/↓ move, Enter picks, Escape closes and restores the selection.
 * A selection can be cleared with the × button. Always shows the current `value` when not being
 * edited, so it follows changes made elsewhere (filter chips, clear filters, Back).
 */
export function GymCombobox({
  label,
  placeholder,
  noMatch,
  clearLabel,
  options,
  value,
  onChange,
  inputClassName,
}: {
  label: string;
  placeholder: string;
  /** "No gyms match “{q}”" */
  noMatch: string;
  clearLabel: string;
  options: Option[];
  value: string | null;
  onChange: (value: string | null) => void;
  inputClassName: string;
}) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const nameOf = (gym: string | null) =>
    gym ? (options.find((o) => o.id === gym)?.name ?? gym) : '';

  // What the visitor is typing, or null when not editing: then the box shows the selected gym,
  // so it always matches the filter, however the filter changed.
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? nameOf(value);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  // While not editing, list every gym; otherwise filter by what was typed.
  const typed = (draft ?? '').trim().toLowerCase();
  const filtering = typed !== '';
  const matches = (
    filtering ? options.filter((o) => o.name.toLowerCase().includes(typed)) : options
  ).slice(0, MAX_SHOWN);
  const listId = `${id}-list`;
  const optionId = (index: number) => `${id}-option-${index}`;

  const choose = (option: Option) => {
    setDraft(null);
    setOpen(false);
    if (option.id !== value) onChange(option.id);
  };
  const close = () => {
    setOpen(false);
    setDraft(null);
  };

  return (
    <div className="relative min-w-0">
      <label
        htmlFor={`${id}-input`}
        className="mb-1.5 block text-xs font-bold tracking-[0.14em] text-white/55 uppercase"
      >
        {label}
      </label>
      <div className="relative">
        <input
          ref={inputRef}
          id={`${id}-input`}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && matches[active] ? optionId(active) : undefined}
          autoComplete="off"
          value={text}
          placeholder={placeholder}
          disabled={options.length === 0}
          onFocus={() => setOpen(true)}
          onBlur={close}
          onChange={(event) => {
            setDraft(event.target.value);
            setActive(0);
            setOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              setOpen(true);
              setActive((index) => Math.min(index + 1, Math.max(matches.length - 1, 0)));
            } else if (event.key === 'ArrowUp') {
              event.preventDefault();
              setActive((index) => Math.max(index - 1, 0));
            } else if (event.key === 'Enter' && open && matches[active]) {
              event.preventDefault();
              choose(matches[active]);
            } else if (event.key === 'Escape' && open) {
              event.preventDefault();
              close();
            }
          }}
          className={`${inputClassName} pr-11 ${value ? 'border-brand-400' : ''}`}
        />
        {value && (
          <button
            type="button"
            aria-label={clearLabel}
            onClick={() => {
              setDraft(null);
              onChange(null);
              inputRef.current?.focus();
            }}
            className="focus-visible:outline-brand-400 absolute top-1/2 right-1 grid size-10 -translate-y-1/2 place-items-center text-white/60 hover:text-white focus-visible:outline-2"
          >
            <CloseIcon className="size-4" />
          </button>
        )}
      </div>
      {/* The list stays in the DOM (hidden) so aria-controls always points at it. */}
      <ul
        id={listId}
        role="listbox"
        aria-label={label}
        hidden={!open}
        className="absolute inset-x-0 top-full z-40 mt-1 max-h-72 overflow-y-auto border border-white/20 bg-[#111] py-1 shadow-xl"
      >
        {matches.map((option, index) => (
          <li
            key={option.id}
            id={optionId(index)}
            role="option"
            aria-selected={option.id === value}
            // Keep focus in the input so the list doesn't close before the click lands.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => choose(option)}
            onMouseEnter={() => setActive(index)}
            className={`flex min-h-11 cursor-pointer items-center justify-between gap-3 px-3 text-[15px] ${index === active ? 'bg-white/10 text-white' : 'text-white/80'}`}
          >
            {option.name}
            {option.id === value && (
              <span aria-hidden="true" className="bg-brand-400 size-2 shrink-0" />
            )}
          </li>
        ))}
        {matches.length === 0 && (
          <li role="presentation" className="px-3 py-3 text-sm text-white/50">
            {noMatch.replace('{q}', (draft ?? '').trim())}
          </li>
        )}
      </ul>
    </div>
  );
}
