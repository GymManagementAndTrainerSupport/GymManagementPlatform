export interface PaginatedResult<T> {
  items: T[];
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
}

/**
 * Slices an array into deterministic 1-indexed pages, clamping out-of-range page numbers.
 */
export function paginate<T>(
  items: T[],
  requestedPage: number,
  pageSize: number
): PaginatedResult<T> {
  const safeSize = Math.max(1, Math.floor(pageSize) || 1);
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));
  const page = Math.min(Math.max(1, Math.floor(requestedPage) || 1), totalPages);
  const start = (page - 1) * safeSize;

  return {
    items: items.slice(start, start + safeSize),
    page,
    totalPages,
    totalItems,
    pageSize: safeSize,
  };
}
