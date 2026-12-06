import { describe, expect, it } from 'vitest';
import { mockSearchDirectory } from '../api/mock/mock-directory';
import { isOpenAt } from '../lib/opening-hours';
import {
  clearFilters,
  countActiveFilters,
  effectiveQuery,
  parseQuery,
  serializeQuery,
  toRequestParams,
} from '../lib/query';
import type { OpeningHours } from '../types';

const params = (search: string) => new URLSearchParams(search);
const at = (iso: string) => new Date(iso);

describe('directory query', () => {
  it('round-trips through the URL and drops defaults', () => {
    const query = parseQuery(
      params(
        'q=gym&city=sample-city&area=area-1&equipment=dumbbells,leg-press&period=year&min=100&openNow=1&sort=price&page=2'
      )
    );
    expect(query).toMatchObject({
      q: 'gym',
      city: 'sample-city',
      area: 'area-1',
      equipment: ['dumbbells', 'leg-press'],
      period: 'year',
      minPrice: 100,
      openNow: true,
      sort: 'price',
      page: 2,
    });
    expect(parseQuery(serializeQuery(query))).toEqual(query);
    expect(serializeQuery(parseQuery(params(''))).toString()).toBe('');
  });

  it('ignores invalid values', () => {
    const query = parseQuery(params('radius=7&sort=rating&period=week&min=-5&page=0&area=area-1'));
    expect(query).toMatchObject({
      radiusKm: null,
      sort: 'name',
      period: 'month',
      minPrice: null,
      page: 1,
      area: null,
    });
  });

  it('drops distance sorting and radius without a location', () => {
    const query = parseQuery(params('sort=distance&radius=5'));
    expect(effectiveQuery(query, null)).toMatchObject({ sort: 'name', radiusKm: null });
    expect(effectiveQuery(query, { lat: 1, lng: 2 })).toMatchObject({
      sort: 'distance',
      radiusKm: 5,
    });
  });

  it('caps the page size, rounds the location and never sends it without consent', () => {
    const request = toRequestParams(parseQuery(params('')), { lat: 9.012345, lng: 38.765432 });
    expect(Number(request.get('pageSize'))).toBeLessThanOrEqual(50);
    expect(request.get('lat')).toBe('9.012');
    expect(toRequestParams(parseQuery(params('')), null).has('lat')).toBe(false);
  });

  it('clears filters but keeps search text, period and sorting', () => {
    const query = parseQuery(
      params('q=abc&city=x&openNow=1&period=year&sort=price&services=sauna')
    );
    expect(countActiveFilters(query)).toBe(3);
    expect(clearFilters(query)).toMatchObject({
      q: 'abc',
      city: null,
      openNow: false,
      services: [],
      period: 'year',
      sort: 'price',
    });
  });
});

describe('opening hours', () => {
  const day = (open: string, close: string) => [{ open, close }];
  const hours: OpeningHours = {
    timeZone: 'Africa/Addis_Ababa', // UTC+3, no daylight saving
    weekly: {
      mon: day('06:00', '22:00'),
      tue: day('20:00', '02:00'),
      wed: [],
      thu: [],
      fri: [],
      sat: [],
      sun: [],
    },
  };

  it("uses the branch's own time zone", () => {
    expect(isOpenAt(hours, at('2026-12-07T04:00:00Z'))).toBe(true); // Mon 07:00 local
    expect(isOpenAt(hours, at('2026-12-07T02:00:00Z'))).toBe(false); // Mon 05:00 local
    expect(isOpenAt(hours, at('2026-12-07T19:30:00Z'))).toBe(false); // Mon 22:30 local
  });

  it('handles ranges that close after midnight', () => {
    expect(isOpenAt(hours, at('2026-12-08T22:00:00Z'))).toBe(true); // Wed 01:00, from Tuesday
    expect(isOpenAt(hours, at('2026-12-08T23:30:00Z'))).toBe(false); // Wed 02:30
  });

  it('reports unknown when hours are missing or unusable', () => {
    expect(isOpenAt(null, new Date())).toBeNull();
    expect(isOpenAt({ ...hours, timeZone: 'Not/AZone' }, new Date())).toBeNull();
  });
});

describe('mock directory (backend contract)', () => {
  const search = (query: string) => mockSearchDirectory(params(query));

  it('never lists inactive gyms', async () => {
    const page = await search('pageSize=50');
    expect(page.items.every((item) => item.gym.isActive)).toBe(true);
    expect(page.items.some((item) => item.gym.name === 'Sample Gym Z')).toBe(false);
  });

  it('paginates with at most 50 per page', async () => {
    const page = await search('pageSize=500');
    expect(page.pageSize).toBe(50);
    const second = await search('pageSize=12&page=2');
    expect(second.items.length).toBe(second.total - 12);
  });

  it('judges equipment per branch, not per gym', async () => {
    // Sample Gym M: only the Centre branch has leg presses.
    const page = await search('equipment=leg-press&q=Sample Gym M');
    expect(page.items).toHaveLength(1);
    expect(page.items[0].branches.map((branch) => branch.name)).toEqual(['Centre']);
    expect(page.items[0].plans.map((plan) => plan.name)).toEqual(['Centre monthly']);
  });

  it('compares prices within one period only', async () => {
    const page = await search('period=year&max=10000&pageSize=50');
    expect(page.items.map((item) => item.gym.name)).toEqual(['Sample Gym J']);
    expect(page.items[0].startingPrice).toEqual({ amount: 9800, currency: 'ETB', period: 'year' });
  });

  it('keeps only plans valid at all branches when asked', async () => {
    const page = await search('allBranches=1&pageSize=50');
    expect(page.items.every((item) => item.plans.every((plan) => plan.validAtAllBranches))).toBe(
      true
    );
    expect(page.items.some((item) => item.gym.name === 'Sample Gym M')).toBe(false);
  });

  it('sorts by distance only with a location, and filters by radius', async () => {
    const near = await search('sort=distance&lat=9.012&lng=38.761&radius=2&pageSize=50');
    const distances = near.items.map((item) => item.branches[0].distanceKm!);
    expect(distances.every((km) => km <= 2)).toBe(true);
    expect(distances).toEqual([...distances].sort((a, b) => a - b));
    const noLocation = await search('sort=distance&pageSize=50');
    const names = noLocation.items.map((item) => item.gym.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });
});
