import type { Coordinates, DirectoryQuery, DirectorySort } from '../types';

/** Results per page. The SRS allows at most 50. */
export const PAGE_SIZE = 12;
export const MAX_PAGE_SIZE = 50;
export const RADIUS_OPTIONS_KM = [2, 5, 10, 25] as const;

export const defaultQuery: DirectoryQuery = {
  q: '',
  city: null,
  area: null,
  radiusKm: null,
  equipment: [],
  muscleGroups: [],
  services: [],
  period: 'month',
  minPrice: null,
  maxPrice: null,
  allBranchPlans: false,
  openNow: false,
  sort: 'name',
  page: 1,
};

type ParamSource = { get(name: string): string | null };

const text = (value: string | null) => value?.trim() || null;
const list = (value: string | null) =>
  value
    ? [
        ...new Set(
          value
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean)
        ),
      ]
    : [];
const positiveNumber = (value: string | null) => {
  const number = value === null || value === '' ? NaN : Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
};

/** Reads a query from URL search params. Unknown or invalid values fall back to defaults. */
export function parseQuery(params: ParamSource): DirectoryQuery {
  const sort = params.get('sort');
  const period = params.get('period');
  const radius = positiveNumber(params.get('radius'));
  const page = Math.floor(positiveNumber(params.get('page')) ?? 1);
  const city = text(params.get('city'));

  return {
    q: params.get('q')?.trim().slice(0, 100) ?? '',
    city,
    area: city ? text(params.get('area')) : null,
    radiusKm:
      radius !== null && (RADIUS_OPTIONS_KM as readonly number[]).includes(radius) ? radius : null,
    equipment: list(params.get('equipment')),
    muscleGroups: list(params.get('muscles')),
    services: list(params.get('services')),
    period: period === 'year' ? 'year' : 'month',
    minPrice: positiveNumber(params.get('min')),
    maxPrice: positiveNumber(params.get('max')),
    allBranchPlans: params.get('allBranches') === '1',
    openNow: params.get('openNow') === '1',
    sort: (['distance', 'price', 'name'] as DirectorySort[]).includes(sort as DirectorySort)
      ? (sort as DirectorySort)
      : 'name',
    page: Math.max(1, page),
  };
}

/** Writes a query to URL search params, leaving out defaults so shared links stay short. */
export function serializeQuery(query: DirectoryQuery): URLSearchParams {
  const params = new URLSearchParams();
  const set = (key: string, value: string | null | false) => {
    if (value) params.set(key, value);
  };
  set('q', query.q.trim() || null);
  set('city', query.city);
  set('area', query.city ? query.area : null);
  set('radius', query.radiusKm === null ? null : String(query.radiusKm));
  set('equipment', query.equipment.join(',') || null);
  set('muscles', query.muscleGroups.join(',') || null);
  set('services', query.services.join(',') || null);
  set('period', query.period === 'year' ? 'year' : null);
  set('min', query.minPrice === null ? null : String(query.minPrice));
  set('max', query.maxPrice === null ? null : String(query.maxPrice));
  set('allBranches', query.allBranchPlans && '1');
  set('openNow', query.openNow && '1');
  set('sort', query.sort === 'name' ? null : query.sort);
  set('page', query.page > 1 ? String(query.page) : null);
  return params;
}

/**
 * The query as it can actually run: distance sorting and the distance filter need the
 * visitor's location, so without it they fall back to name order and no radius.
 */
export function effectiveQuery(
  query: DirectoryQuery,
  location: Coordinates | null
): DirectoryQuery {
  if (location) return query;
  return { ...query, radiusKm: null, sort: query.sort === 'distance' ? 'name' : query.sort };
}

/** Request parameters for `GET /public/directory/gyms`. */
export function toRequestParams(
  query: DirectoryQuery,
  location: Coordinates | null
): URLSearchParams {
  const params = serializeQuery(effectiveQuery(query, location));
  params.set('page', String(query.page));
  params.set('pageSize', String(PAGE_SIZE));
  if (location) {
    // Rounded to about 100 m: enough for distances, without sending a precise position.
    params.set('lat', location.lat.toFixed(3));
    params.set('lng', location.lng.toFixed(3));
  }
  return params;
}

/** Number of filters the visitor has set (search text and sorting are not filters). */
export function countActiveFilters(query: DirectoryQuery): number {
  return (
    (query.city ? 1 : 0) +
    (query.area ? 1 : 0) +
    (query.radiusKm !== null ? 1 : 0) +
    query.equipment.length +
    query.muscleGroups.length +
    query.services.length +
    (query.minPrice !== null ? 1 : 0) +
    (query.maxPrice !== null ? 1 : 0) +
    (query.allBranchPlans ? 1 : 0) +
    (query.openNow ? 1 : 0)
  );
}

/** Clears every filter but keeps the search text and the chosen price period and sorting. */
export function clearFilters(query: DirectoryQuery): DirectoryQuery {
  return { ...defaultQuery, q: query.q, period: query.period, sort: query.sort };
}
