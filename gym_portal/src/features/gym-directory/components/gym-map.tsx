'use client';

import 'leaflet/dist/leaflet.css';
import type {
  DivIcon,
  LatLngBoundsLiteral,
  LatLngExpression,
  LayerGroup,
  Map as LeafletMap,
  Marker,
} from 'leaflet';
import { useEffect, useRef, useState } from 'react';
import { siteConfig } from '@/shared/config/site';
import { plural } from '../lib/format';
import type { Coordinates } from '../types';
import type { GymsDictionary } from './gym-card';

// Map tiles. OpenStreetMap's own tile servers only allow light use: set a provider for production.
const TILE_URL =
  process.env.NEXT_PUBLIC_MAP_TILE_URL ?? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTRIBUTION =
  process.env.NEXT_PUBLIC_MAP_ATTRIBUTION ??
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

/** One published branch position. Branches without coordinates never get a marker. */
export type MapPoint = {
  gymId: string;
  gymName: string;
  branchName: string;
  multiBranch: boolean;
  number: number;
  href: string;
  coordinates: Coordinates;
};

type Leaflet = typeof import('leaflet');

// The platform serves one area (Addis Ababa): the map opens on it and cannot be panned or
// zoomed out beyond it. Results are framed inside it; anything outside is left out of the frame.
const AREA = siteConfig.serviceArea;
const AREA_BOUNDS: LatLngBoundsLiteral = [
  [AREA.bounds.south, AREA.bounds.west],
  [AREA.bounds.north, AREA.bounds.east],
];
const AREA_ZOOM = 12;
const inArea = ({ lat, lng }: Coordinates) =>
  lat >= AREA.bounds.south &&
  lat <= AREA.bounds.north &&
  lng >= AREA.bounds.west &&
  lng <= AREA.bounds.east;

const markerIcon = (L: Leaflet, number: number, active: boolean): DivIcon =>
  L.divIcon({
    className: '',
    html: `<span class="font-heading grid size-8 place-items-center border-2 border-black text-sm font-semibold text-black shadow-[0_4px_12px_rgb(0_0_0/0.5)] ${active ? 'scale-125 bg-white' : 'bg-brand-400'}">${number}</span>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -18],
  });

// Popup content built from text nodes: gym and branch names are never parsed as HTML.
function popupContent(point: MapPoint, viewLabel: string): HTMLElement {
  const root = document.createElement('div');
  root.className = 'font-display min-w-40';
  const name = document.createElement('p');
  name.className = 'font-heading text-base font-medium uppercase tracking-[0.02em] text-white';
  name.textContent = point.gymName;
  root.append(name);
  if (point.multiBranch) {
    const branch = document.createElement('p');
    branch.className = 'mt-0.5 text-xs text-white/60';
    branch.textContent = point.branchName;
    root.append(branch);
  }
  const link = document.createElement('a');
  link.href = point.href;
  link.className =
    'mt-2 inline-block text-xs font-bold uppercase tracking-[0.12em] text-brand-400! hover:text-brand-300!';
  link.textContent = viewLabel;
  root.append(link);
  return root;
}

export function GymMap({
  points,
  missingCount,
  showNoLocations,
  userLocation,
  highlightedId,
  onSelect,
  t,
  className = '',
}: {
  points: MapPoint[];
  /** Gyms in the current results without any published map position. */
  missingCount: number;
  /** Results loaded but none has a map position (not shown while loading or after an error). */
  showNoLocations: boolean;
  userLocation: Coordinates | null;
  highlightedId: string | null;
  onSelect: (gymId: string) => void;
  t: GymsDictionary;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const leaflet = useRef<{ L: Leaflet; map: LeafletMap; layer: LayerGroup } | null>(null);
  const markers = useRef<{ point: MapPoint; marker: Marker }[]>([]);
  const onSelectRef = useRef(onSelect);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    let observer: ResizeObserver | undefined;
    import('leaflet')
      .then(({ default: L }) => {
        if (cancelled || !containerRef.current) return;
        const map = L.map(containerRef.current, {
          zoomControl: true,
          scrollWheelZoom: false,
          maxBounds: AREA_BOUNDS,
          maxBoundsViscosity: 1,
          minZoom: 11,
        });
        L.tileLayer(TILE_URL, { attribution: TILE_ATTRIBUTION, maxZoom: 19 }).addTo(map);
        map.setView([AREA.center.lat, AREA.center.lng], AREA_ZOOM);
        leaflet.current = { L, map, layer: L.layerGroup().addTo(map) };
        // The map can start hidden (mobile list view): re-measure whenever it changes size.
        observer = new ResizeObserver(() => map.invalidateSize());
        observer.observe(containerRef.current);
        setStatus('ready');
      })
      .catch(() => !cancelled && setStatus('error'));
    return () => {
      cancelled = true;
      observer?.disconnect();
      leaflet.current?.map.remove();
      leaflet.current = null;
    };
  }, []);

  // Markers for the current results, plus the visitor's position when shared.
  useEffect(() => {
    const current = leaflet.current;
    if (status !== 'ready' || !current) return;
    const { L, map, layer } = current;
    layer.clearLayers();
    markers.current = points.map((point) => {
      const label = point.multiBranch ? `${point.gymName}, ${point.branchName}` : point.gymName;
      const marker = L.marker([point.coordinates.lat, point.coordinates.lng], {
        icon: markerIcon(L, point.number, false),
        title: label,
        alt: label,
        keyboard: true,
        riseOnHover: true,
      })
        .bindPopup(popupContent(point, t.map.viewGym))
        .on('click', () => onSelectRef.current(point.gymId))
        .addTo(layer);
      return { point, marker };
    });

    const positions: LatLngExpression[] = points
      .filter(({ coordinates }) => inArea(coordinates))
      .map(({ coordinates }) => [coordinates.lat, coordinates.lng]);
    // A visitor outside the service area still gets distances, but the map stays on the area.
    if (userLocation && inArea(userLocation)) {
      L.circleMarker([userLocation.lat, userLocation.lng], {
        radius: 8,
        color: '#000',
        weight: 3,
        fillColor: '#ffffff',
        fillOpacity: 1,
      })
        .bindTooltip(t.map.you)
        .addTo(layer);
      positions.push([userLocation.lat, userLocation.lng]);
    }
    if (positions.length > 0) {
      map.fitBounds(L.latLngBounds(positions), { padding: [48, 48], maxZoom: 15 });
    } else {
      map.setView([AREA.center.lat, AREA.center.lng], AREA_ZOOM);
    }
  }, [points, userLocation, status, t.map.viewGym, t.map.you]);

  // Highlight the markers of the hovered or selected gym.
  useEffect(() => {
    const current = leaflet.current;
    if (!current) return;
    for (const { point, marker } of markers.current) {
      const active = point.gymId === highlightedId;
      marker.setIcon(markerIcon(current.L, point.number, active));
      marker.setZIndexOffset(active ? 1000 : 0);
    }
  }, [highlightedId, points, status]);

  return (
    <div className={`relative flex flex-col border border-white/10 bg-[#111] ${className}`}>
      <div
        ref={containerRef}
        role="region"
        aria-label={t.map.label}
        className="min-h-0 flex-1 bg-[#111]! [&_.leaflet-bar]:rounded-none! [&_.leaflet-bar]:border-white/15! [&_.leaflet-bar_a]:rounded-none! [&_.leaflet-bar_a]:border-white/15! [&_.leaflet-bar_a]:bg-[#141414]! [&_.leaflet-bar_a]:text-white! [&_.leaflet-bar_a:hover]:bg-[#222]! [&_.leaflet-control-attribution]:bg-black/75! [&_.leaflet-control-attribution]:text-white/55! [&_.leaflet-control-attribution_a]:text-white/80! [&_.leaflet-popup-close-button]:text-white/60! [&_.leaflet-popup-content-wrapper]:rounded-none! [&_.leaflet-popup-content-wrapper]:border [&_.leaflet-popup-content-wrapper]:border-white/15 [&_.leaflet-popup-content-wrapper]:bg-[#141414]! [&_.leaflet-popup-content-wrapper]:text-white! [&_.leaflet-popup-tip]:bg-[#141414]! [&_.leaflet-tile-pane]:[filter:invert(1)_hue-rotate(180deg)_brightness(0.95)_contrast(0.9)]"
      />
      {status !== 'ready' && (
        <div className="absolute inset-0 grid place-items-center bg-[#111] text-sm text-white/55">
          {status === 'loading' ? (
            <span className="motion-safe:animate-pulse">{t.map.loading}</span>
          ) : (
            <span className="max-w-xs px-6 text-center">{t.map.error}</span>
          )}
        </div>
      )}
      {status === 'ready' && showNoLocations && (
        <div className="pointer-events-none absolute inset-x-4 bottom-10 z-[500] border border-white/15 bg-black/85 px-4 py-3 text-sm text-white/75">
          {t.map.none}
        </div>
      )}
      {missingCount > 0 && points.length > 0 && (
        <p className="border-t border-white/10 px-4 py-2.5 text-xs text-white/55">
          {plural(missingCount, t.map.missingOne, t.map.missingMany)}
        </p>
      )}
    </div>
  );
}
