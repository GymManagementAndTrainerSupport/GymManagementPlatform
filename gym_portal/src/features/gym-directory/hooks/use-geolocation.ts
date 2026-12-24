'use client';

import { useCallback, useState } from 'react';
import type { Coordinates } from '../types';

export type GeolocationStatus = 'idle' | 'locating' | 'granted' | 'denied' | 'unavailable';

/**
 * The visitor's position, requested only when they ask for location-based discovery.
 * Kept in memory only: never written to the URL or storage.
 */
export function useGeolocation() {
  const [state, setState] = useState<{ status: GeolocationStatus; coords: Coordinates | null }>({
    status: 'idle',
    coords: null,
  });

  const request = useCallback(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setState({ status: 'unavailable', coords: null });
      return;
    }
    setState((current) => ({ ...current, status: 'locating' }));
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        setState({ status: 'granted', coords: { lat: coords.latitude, lng: coords.longitude } }),
      (error) =>
        setState({
          status: error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable',
          coords: null,
        }),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 5 * 60_000 }
    );
  }, []);

  const stop = useCallback(() => setState({ status: 'idle', coords: null }), []);

  return { ...state, request, stop };
}
