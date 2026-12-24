import { describe, expect, it } from 'vitest';
import { mockPackages } from '../api/mock/mock-packages';
import { limitLabel } from '../components/package-card';
import { MAX_BRANCH_FILTER, parseBranches, supportsBranches } from '../lib/branches';
import type { PlatformPackage } from '../types';

const pkg = (maxBranches: number | null): PlatformPackage => ({
  ...mockPackages[0],
  id: `p-${maxBranches}`,
  maxBranches,
});

describe('branch-count filter (FR-PKG-02)', () => {
  it('shows a package only up to its configured branch limit', () => {
    expect(supportsBranches(pkg(3), 1)).toBe(true);
    expect(supportsBranches(pkg(3), 3)).toBe(true);
    expect(supportsBranches(pkg(3), 4)).toBe(false);
    expect(supportsBranches(pkg(0), 1)).toBe(false); // a real 0 is not "unlimited"
  });

  it('treats only an explicit null limit as unlimited', () => {
    expect(supportsBranches(pkg(null), MAX_BRANCH_FILTER)).toBe(true);
  });

  it('reads only whole numbers in range from the URL', () => {
    expect(parseBranches('4')).toBe(4);
    for (const bad of [null, '', '0', '-2', '2.5', 'abc', String(MAX_BRANCH_FILTER + 1)]) {
      expect(parseBranches(bad)).toBeNull();
    }
  });

  it('filters the sample packages as expected', () => {
    const active = mockPackages.filter((p) => p.isActive);
    const names = (n: number) => active.filter((p) => supportsBranches(p, n)).map((p) => p.name);
    expect(names(1)).toEqual(['Sample Package A', 'Sample Package B', 'Sample Package C']);
    expect(names(2)).toEqual(['Sample Package B', 'Sample Package C']);
    expect(names(10)).toEqual(['Sample Package C']);
  });
});

describe('package values', () => {
  it('shows unlimited only for null, and 0 as 0', () => {
    expect(limitLabel(null, 'en', 'Unlimited')).toBe('Unlimited');
    expect(limitLabel(0, 'en', 'Unlimited')).toBe('0');
    expect(limitLabel(1500, 'en', 'Unlimited')).toBe('1,500');
  });

  it('keeps three active sample packages and one inactive one that must be filtered out', () => {
    expect(mockPackages.filter((p) => p.isActive)).toHaveLength(3);
    expect(mockPackages.some((p) => !p.isActive)).toBe(true);
    // Featured only where the data says so.
    expect(mockPackages.filter((p) => p.isFeatured).map((p) => p.name)).toEqual([
      'Sample Package B',
    ]);
  });
});
