'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback, useMemo } from 'react';
import { parseQuery, serializeQuery } from '../lib/query';
import type { DirectoryQuery } from '../types';

/**
 * The current search, read from and written to the URL so a search can be shared or revisited.
 * Writes use the History API: Next keeps `useSearchParams` in sync without a server round trip,
 * and results are fetched on the client. Filter changes replace the history entry; page changes
 * push one, so Back returns to the previous page of results.
 */
export function useDirectoryQuery() {
  const params = useSearchParams();
  const query = useMemo(() => parseQuery(params), [params]);

  const update = useCallback((patch: Partial<DirectoryQuery>) => {
    // Read the URL at call time, not the last render: two quick changes must both apply.
    // Any change other than the page itself starts again from page 1.
    const current = parseQuery(new URLSearchParams(window.location.search));
    const next: DirectoryQuery = { ...current, page: 1, ...patch };
    const search = serializeQuery(next).toString();
    const url = `${window.location.pathname}${search ? `?${search}` : ''}`;
    if ('page' in patch) window.history.pushState(null, '', url);
    else window.history.replaceState(null, '', url);
  }, []);

  return { query, update };
}
