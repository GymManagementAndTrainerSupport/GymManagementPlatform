'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';

const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect;

let activeFullBleedCount = 0;

function syncDocumentFullBleedLock() {
  if (typeof document === 'undefined') return;
  if (activeFullBleedCount > 0) {
    document.documentElement.setAttribute('data-portal-full-bleed-lock', 'true');
  } else {
    document.documentElement.removeAttribute('data-portal-full-bleed-lock');
  }
}

/**
 * Locks outer document scrollbars only while an active full-bleed portal surface
 * (such as Messages) is mounted and visible. Cleaning up via React's effect lifecycle
 * prevents offscreen cached trees (e.g. Next.js `<Activity mode="hidden">`) from
 * keeping `html`/`body` scroll-locked after navigating away or signing out.
 */
export function usePortalFullBleed<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);

  useIsomorphicLayoutEffect(() => {
    const element = ref.current;
    element?.setAttribute('data-portal-full-bleed', '');
    activeFullBleedCount += 1;
    syncDocumentFullBleedLock();

    return () => {
      element?.removeAttribute('data-portal-full-bleed');
      activeFullBleedCount = Math.max(0, activeFullBleedCount - 1);
      syncDocumentFullBleedLock();
    };
  }, []);

  return ref;
}
