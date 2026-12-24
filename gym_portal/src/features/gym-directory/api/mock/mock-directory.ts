// ⚠️ DEVELOPMENT ONLY. Stands in for the backend Directory endpoints while they don't exist,
// applying the rules described in api/directory-api.ts to the sample data. Never imported in
// production: directory-api.ts loads it lazily, and only when mock data is enabled.
import { isOpenAt } from '../../lib/opening-hours';
import { MAX_PAGE_SIZE, parseQuery } from '../../lib/query';
import type {
  Coordinates,
  DirectoryBranch,
  DirectoryFilterOptions,
  DirectoryPage,
  DirectoryResult,
} from '../../types';
import { mockDirectoryGyms, mockFilterOptions, resolveBranch } from './mock-directory-data';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function distanceKm(a: Coordinates, b: Coordinates): number {
  const rad = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

export async function mockFetchFilterOptions(): Promise<DirectoryFilterOptions> {
  await delay(150);
  return mockFilterOptions;
}

/** Same input as `GET /public/directory/gyms`: the request's URL search params. */
export async function mockSearchDirectory(
  params: URLSearchParams,
  now = new Date()
): Promise<DirectoryPage> {
  await delay(350);
  const query = parseQuery(params);
  const pageSize = Math.min(Number(params.get('pageSize')) || 12, MAX_PAGE_SIZE);
  const lat = Number(params.get('lat'));
  const lng = Number(params.get('lng'));
  const origin =
    params.has('lat') && Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;

  const options = mockFilterOptions;
  const cityId =
    options.cities.find(
      (city) => city.id === query.city || city.name.toLowerCase() === query.city?.toLowerCase()
    )?.id ?? null;
  const equipmentName = new Map(options.equipment.map((item) => [item.id, item.name]));
  const serviceName = new Map(options.services.map((item) => [item.id, item.name]));
  const musclesOf = (equipment: string[]) =>
    new Set(
      options.equipment
        .filter((item) => equipment.includes(item.id))
        .flatMap((item) => item.muscleGroupIds)
    );
  const text = query.q.toLowerCase();
  const priceFilter = query.minPrice !== null || query.maxPrice !== null;

  const results: DirectoryResult[] = [];
  for (const { gym, branches, plans } of mockDirectoryGyms) {
    if (!gym.isActive) continue;

    if (text) {
      const words = [
        gym.name,
        ...branches.flatMap((branch) => [
          ...branch.services.map((id) => serviceName.get(id) ?? ''),
          ...branch.equipment.map((id) => equipmentName.get(id) ?? ''),
        ]),
      ];
      if (!words.some((word) => word.toLowerCase().includes(text))) continue;
    }

    // Branch-level filters: each branch is judged on its own facilities, hours and place.
    const matched: DirectoryBranch[] = [];
    for (const seed of branches) {
      const branch = resolveBranch(seed);
      const distance = origin && branch.coordinates ? distanceKm(origin, branch.coordinates) : null;
      const openNow = isOpenAt(branch.openingHours, now);
      if (query.city && branch.city.id !== cityId) continue;
      if (query.area && branch.area?.id !== query.area) continue;
      if (query.radiusKm !== null && origin && (distance === null || distance > query.radiusKm))
        continue;
      if (!query.equipment.every((id) => branch.equipment.includes(id))) continue;
      const muscles = musclesOf(branch.equipment);
      if (!query.muscleGroups.every((id) => muscles.has(id))) continue;
      if (!query.services.every((id) => branch.services.includes(id))) continue;
      if (query.openNow && openNow !== true) continue;
      matched.push({
        ...branch,
        distanceKm: distance === null ? null : Math.round(distance * 10) / 10,
        openNow,
      });
    }
    if (matched.length === 0) continue;
    matched.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));

    // Plans that a visitor of the matched branches could actually buy.
    const matchedIds = new Set(matched.map((branch) => branch.id));
    let available = plans.filter(
      (plan) => plan.validAtAllBranches || plan.branchIds.some((id) => matchedIds.has(id))
    );
    if (query.allBranchPlans) {
      available = available.filter((plan) => plan.validAtAllBranches);
      if (available.length === 0) continue;
    }
    const inPeriod = available.filter(
      (plan) => plan.period === query.period && plan.currency === options.currency
    );
    const inRange = inPeriod.filter(
      (plan) =>
        (query.minPrice === null || plan.price >= query.minPrice) &&
        (query.maxPrice === null || plan.price <= query.maxPrice)
    );
    if (priceFilter && inRange.length === 0) continue;
    const cheapest = [...(priceFilter ? inRange : inPeriod)].sort((a, b) => a.price - b.price)[0];

    results.push({
      gym,
      branches: matched,
      plans: available,
      startingPrice: cheapest
        ? { amount: cheapest.price, currency: cheapest.currency, period: query.period }
        : null,
    });
  }

  const byName = (a: DirectoryResult, b: DirectoryResult) => a.gym.name.localeCompare(b.gym.name);
  const sort = query.sort === 'distance' && !origin ? 'name' : query.sort;
  results.sort((a, b) => {
    if (sort === 'price') {
      return (
        (a.startingPrice?.amount ?? Infinity) - (b.startingPrice?.amount ?? Infinity) ||
        byName(a, b)
      );
    }
    if (sort === 'distance') {
      return (
        (a.branches[0].distanceKm ?? Infinity) - (b.branches[0].distanceKm ?? Infinity) ||
        byName(a, b)
      );
    }
    return byName(a, b);
  });

  const start = (query.page - 1) * pageSize;
  return {
    items: results.slice(start, start + pageSize),
    total: results.length,
    page: query.page,
    pageSize,
  };
}
