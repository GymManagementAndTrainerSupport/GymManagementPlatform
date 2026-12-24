'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback, useMemo } from 'react';
import { parseQuery, serializeQuery } from '../lib/query';
import type { TrainerQuery } from '../types';

/**
 * The current search, read from and written to the URL (shareable, survives refresh). Writes use
 * the History API so Next keeps `useSearchParams` in sync without a server round trip. Filter
 * changes replace the history entry; page changes push one, so Back returns to the previous page.
 */
export function useTrainerQuery() {
  const params = useSearchParams();
  const query = useMemo(() => parseQuery(params), [params]);

  const update = useCallback((patch: Partial<TrainerQuery>) => {
    // Read the URL at call time so two quick changes both apply; other changes reset to page 1.
    const current = parseQuery(new URLSearchParams(window.location.search));
    const search = serializeQuery({ ...current, page: 1, ...patch }).toString();
    const url = `${window.location.pathname}${search ? `?${search}` : ''}`;
    if ('page' in patch) window.history.pushState(null, '', url);
    else window.history.replaceState(null, '', url);
  }, []);

  return { query, update };
}
