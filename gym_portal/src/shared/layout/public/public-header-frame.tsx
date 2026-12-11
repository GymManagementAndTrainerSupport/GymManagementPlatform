'use client';

import { useSyncExternalStore } from 'react';

const SCROLL_THRESHOLD = 24;

function subscribe(onChange: () => void) {
  window.addEventListener('scroll', onChange, { passive: true });
  return () => window.removeEventListener('scroll', onChange);
}

// Sticky <header> that reports whether the page has scrolled (data-scrolled).
// Children are server components; they style themselves with the `header-solid`
// and `header-open` variants defined in globals.css.
export function PublicHeaderFrame({ children }: { children: React.ReactNode }) {
  const scrolled = useSyncExternalStore(
    subscribe,
    () => window.scrollY > SCROLL_THRESHOLD,
    () => false
  );

  return (
    <header data-public-header="" data-scrolled={scrolled} className="sticky top-0 z-50">
      {children}
    </header>
  );
}
