import type { PlatformPackage } from '../types';

/** Highest branch count the filter accepts. */
export const MAX_BRANCH_FILTER = 99;

/**
 * Whether a package supports `branches` branches, using its configured limit only
 * (null = explicitly unlimited). Never suggests more than the limit allows.
 */
export const supportsBranches = (pkg: PlatformPackage, branches: number) =>
  pkg.maxBranches === null || pkg.maxBranches >= branches;

/** Reads the `?branches=` filter: a whole number from 1 to MAX_BRANCH_FILTER, otherwise none. */
export function parseBranches(value: string | null): number | null {
  if (!value || !/^\d+$/.test(value)) return null;
  const n = Number(value);
  return n >= 1 && n <= MAX_BRANCH_FILTER ? n : null;
}
