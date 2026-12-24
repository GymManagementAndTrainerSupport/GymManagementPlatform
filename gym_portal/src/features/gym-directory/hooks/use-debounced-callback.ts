'use client';

import { useCallback, useEffect, useRef } from 'react';

/**
 * Calls `callback` once input has paused for `delay` ms. `flush` runs a pending call now
 * (on submit or blur); pending calls are dropped on unmount.
 */
export function useDebouncedCallback<Args extends unknown[]>(
  callback: (...args: Args) => void,
  delay: number
) {
  const callbackRef = useRef(callback);
  const pending = useRef<{ timer: ReturnType<typeof setTimeout>; args: Args } | null>(null);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);
  useEffect(() => () => clearTimeout(pending.current?.timer), []);

  const run = useCallback(
    (...args: Args) => {
      clearTimeout(pending.current?.timer);
      const timer = setTimeout(() => {
        pending.current = null;
        callbackRef.current(...args);
      }, delay);
      pending.current = { timer, args };
    },
    [delay]
  );

  const flush = useCallback(() => {
    if (!pending.current) return;
    clearTimeout(pending.current.timer);
    const { args } = pending.current;
    pending.current = null;
    callbackRef.current(...args);
  }, []);

  return { run, flush };
}
