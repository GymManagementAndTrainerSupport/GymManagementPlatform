'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { portalField, portalPrimaryButton } from '@/shared/layout/portal/portal-styles';

/**
 * Method 2: Compact inline Member Code input and Check In button (SRS FR-ATT-04, FR-MEM-05).
 */
export function MemberCodeCheckInCard({
  initialCode = '',
  autoFocus = false,
  isBusy,
  onLookupCode,
}: {
  initialCode?: string;
  autoFocus?: boolean;
  isBusy: boolean;
  onLookupCode: (code: string) => void;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState(initialCode);
  const [inputError, setInputError] = useState<string | null>(null);

  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus();
    }
  }, [autoFocus]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) {
      setInputError('Enter a member code.');
      inputRef.current?.focus();
      return;
    }
    setInputError(null);
    onLookupCode(trimmed);
  };

  return (
    <form onSubmit={handleSubmit} className="min-w-0 flex-1" noValidate>
      <div className="flex gap-2">
        <label htmlFor={inputId} className="sr-only">
          Member code
        </label>
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          value={code}
          onChange={(event) => {
            setCode(event.target.value);
            if (inputError) setInputError(null);
          }}
          placeholder="Member code (e.g. SGA-1937)"
          autoComplete="off"
          spellCheck={false}
          aria-invalid={inputError ? true : undefined}
          aria-describedby={inputError ? `${inputId}-error` : undefined}
          className={`${portalField} min-w-0 flex-1 px-3 font-mono tracking-wide uppercase placeholder:font-sans placeholder:tracking-normal placeholder:normal-case`}
        />
        <button type="submit" disabled={isBusy} className={`${portalPrimaryButton} shrink-0`}>
          {isBusy ? 'Checking…' : 'Check In'}
        </button>
      </div>
      {inputError && (
        <p id={`${inputId}-error`} className="mt-1 text-xs text-red-400">
          {inputError}
        </p>
      )}
    </form>
  );
}
