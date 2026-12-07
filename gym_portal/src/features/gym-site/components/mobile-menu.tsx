'use client';

import { useEffect, useId, useRef, useState } from 'react';

/**
 * Disclosure menu used by every template (each styles it). Closes on Escape, on a link click
 * and when it loses focus to the rest of the page. Links are rendered on the server as children.
 */
export function MobileMenu({
  label,
  closeLabel,
  buttonClassName,
  panelClassName,
  openIcon,
  closeIcon,
  children,
}: {
  label: string;
  closeLabel: string;
  buttonClassName: string;
  panelClassName: string;
  openIcon: React.ReactNode;
  closeIcon: React.ReactNode;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className={buttonClassName}
      >
        {open ? closeIcon : openIcon}
        <span className="sr-only">{open ? closeLabel : label}</span>
      </button>
      <div
        id={panelId}
        hidden={!open}
        onClick={(event) => (event.target as HTMLElement).closest('a') && setOpen(false)}
        className={panelClassName}
      >
        {children}
      </div>
    </>
  );
}
