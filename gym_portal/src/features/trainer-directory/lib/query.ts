import type { TrainerQuery } from '../types';

/** Trainers per page requested from the API (the contract allows up to MAX_PAGE_SIZE). */
export const PAGE_SIZE = 12;
export const MAX_PAGE_SIZE = 48;

export const defaultQuery: TrainerQuery = {
  q: '',
  specialty: null,
  city: null,
  gym: null,
  page: 1,
};

type ParamSource = { get(name: string): string | null };
const text = (value: string | null) => value?.trim().slice(0, 100) || null;

/** Reads a query from URL search params; invalid values fall back to defaults. */
export function parseQuery(params: ParamSource): TrainerQuery {
  const page = Math.floor(Number(params.get('page')));
  return {
    q: params.get('q')?.trim().slice(0, 100) ?? '',
    specialty: text(params.get('specialty')),
    city: text(params.get('city')),
    gym: text(params.get('gym')),
    page: Number.isFinite(page) && page > 1 ? page : 1,
  };
}

/** Writes a query to URL search params, leaving out defaults so shared links stay short. */
export function serializeQuery(query: TrainerQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.q.trim()) params.set('q', query.q.trim());
  if (query.specialty) params.set('specialty', query.specialty);
  if (query.city) params.set('city', query.city);
  if (query.gym) params.set('gym', query.gym);
  if (query.page > 1) params.set('page', String(query.page));
  return params;
}

/** Request parameters for `GET /public/trainers`. */
export function toRequestParams(query: TrainerQuery): URLSearchParams {
  const params = serializeQuery(query);
  params.set('page', String(query.page));
  params.set('pageSize', String(PAGE_SIZE));
  return params;
}

export const countActiveFilters = (query: TrainerQuery) =>
  (query.specialty ? 1 : 0) + (query.city ? 1 : 0) + (query.gym ? 1 : 0);

/** Clears the filters; `keepSearch` keeps the name search. */
export const clearFilters = (query: TrainerQuery, keepSearch: boolean): TrainerQuery => ({
  ...defaultQuery,
  q: keepSearch ? query.q : '',
});
