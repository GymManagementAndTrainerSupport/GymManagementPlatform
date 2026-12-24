'use client';

import { useState } from 'react';
import { EyeIcon, EyeOffIcon } from '@/shared/ui/icons';

export const inputClassName =
  'h-12 w-full border border-white/20 bg-black px-4 text-[15px] text-white placeholder:text-white/35 focus-visible:border-brand-400 focus-visible:outline-none aria-[invalid=true]:border-red-400';

// Labelled form inputs on the platform's dark surfaces (registration, sign-in). Hint and error
// are wired to aria-describedby / aria-invalid; `name` lets them post with a native form.

type FieldProps = {
  id: string;
  /** Form field name, for forms posted to a server action. */
  name?: string;
  placeholder?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Error message to show (only passed once the visitor tried to continue). */
  error?: string;
  hint?: string;
  optionalLabel?: string;
  type?: 'text' | 'email' | 'tel';
  autoComplete?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  maxLength?: number;
  required?: boolean;
  className?: string;
  /** Extra content under the input (e.g. availability status). */
  after?: React.ReactNode;
  inputClass?: string;
};

/** Labelled input with hint and error wired to aria-describedby / aria-invalid. */
export function Field({
  id,
  name,
  placeholder,
  label,
  value,
  onChange,
  error,
  hint,
  optionalLabel,
  type = 'text',
  autoComplete,
  inputMode,
  maxLength,
  required = false,
  className = '',
  after,
  inputClass = '',
}: FieldProps) {
  const describedBy =
    [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-white/85">
        {label}{' '}
        {optionalLabel && <span className="font-normal text-white/45">({optionalLabel})</span>}
      </label>
      <input
        id={id}
        name={name}
        placeholder={placeholder}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete={autoComplete}
        inputMode={inputMode}
        maxLength={maxLength}
        required={required}
        aria-required={required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`${inputClassName} ${inputClass}`}
      />
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-white/50">
          {hint}
        </p>
      )}
      {after}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}

/** Password input with an eye toggle to show or hide it. The value never leaves the form state. */
export function PasswordField({
  id,
  name,
  placeholder,
  label,
  value,
  onChange,
  error,
  hint,
  autoComplete,
  showLabel,
  hideLabel,
}: Omit<FieldProps, 'type' | 'inputMode' | 'maxLength' | 'after' | 'optionalLabel'> & {
  showLabel: string;
  hideLabel: string;
}) {
  const [visible, setVisible] = useState(false);
  const describedBy =
    [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-white/85">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={name}
          placeholder={placeholder}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          maxLength={128}
          required
          aria-required
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`${inputClassName} pr-12`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? hideLabel : showLabel}
          aria-controls={id}
          className="focus-visible:outline-brand-400 absolute top-1/2 right-0.5 grid size-11 -translate-y-1/2 place-items-center text-white/60 hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-2"
        >
          {visible ? <EyeOffIcon className="size-5" /> : <EyeIcon className="size-5" />}
        </button>
      </div>
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-white/50">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
