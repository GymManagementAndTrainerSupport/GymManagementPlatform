'use client';

import { useEffect, useRef, useState } from 'react';
import { searchDirectory } from '../api/directory-api';
import { toRequestParams } from '../lib/query';
import type { Coordinates, DirectoryQuery, DirectoryState } from '../types';

/**
 * Results for the current query. Starts from the server-rendered results, then fetches on the
 * client whenever the request changes (an older request is aborted). `loading` is true while
 * the shown results belong to an earlier request.
 */
export function useDirectoryResults({
  query,
  location,
  initial,
  initialKey,
  mock,
}: {
  query: DirectoryQuery;
  location: Coordinates | null;
  initial: DirectoryState;
  initialKey: string;
  mock: boolean;
}) {
  const [attempt, setAttempt] = useState(0);
  const requestKey = `${toRequestParams(query, location)}#${attempt}`;
  const [loaded, setLoaded] = useState({ key: `${initialKey}#0`, state: initial });
  const loadedKey = useRef(loaded.key);

  useEffect(() => {
    if (loadedKey.current === requestKey) return;
    const controller = new AbortController();
    searchDirectory(query, location, { mock, signal: controller.signal })
      .then((data) => ({ status: 'ready' as const, data }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return null;
        console.error('Gym directory request failed', error);
        return { status: 'error' as const };
      })
      .then((state) => {
        if (!state || controller.signal.aborted) return;
        loadedKey.current = requestKey;
        setLoaded({ key: requestKey, state });
      });
    return () => controller.abort();
    // `requestKey` captures everything about `query` and `location` that affects the request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey, mock]);

  return {
    state: loaded.state,
    loading: loaded.key !== requestKey,
    retry: () => setAttempt((count) => count + 1),
  };
}
