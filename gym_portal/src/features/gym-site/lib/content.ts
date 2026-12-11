// Shared, template-independent views of a gym's data. Templates decide how things look; these
// decide what is true (which branches a plan covers, how a day's hours read, the lowest price).
import type { OpeningHours, Weekday } from '@/features/gym-directory';
import { formatPrice } from '@/shared/utils/format-price';
import type { GymSite, SitePlan } from '../types';
import type { GymSiteDictionary } from './site-context';

export const WEEK: Weekday[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );

/** One row per weekday: "06:00–22:00", "06:00–10:00, 16:00–21:00", "Open 24 hours" or "Closed". */
export function weekRows(hours: OpeningHours, t: GymSiteDictionary) {
  return WEEK.map((day) => {
    const ranges = hours.weekly[day] ?? [];
    const label =
      ranges.length === 0
        ? t.hours.closed
        : ranges.some((r) => r.open === r.close)
          ? t.hours.allDay
          : ranges.map((r) => `${r.open}–${r.close}`).join(', ');
    return { day, name: t.hours.days[day], label, closed: ranges.length === 0 };
  });
}

export const planPrice = (plan: SitePlan, locale: GymSite['website']['locale']) =>
  formatPrice(plan.price, plan.currency, locale);

/** "Valid at all branches" or the names of the branches the plan covers. */
export function planValidity(plan: SitePlan, site: GymSite, t: GymSiteDictionary): string {
  if (plan.validAtAllBranches || site.branches.length <= 1) return t.plans.allBranches;
  const names = site.branches.filter((b) => plan.branchIds.includes(b.id)).map((b) => b.name);
  return fill(t.plans.someBranches, { branches: names.join(', ') });
}

/** Plans that can be used at one branch. */
export const plansAtBranch = (site: GymSite, branchId: string) =>
  site.plans.filter((plan) => plan.validAtAllBranches || plan.branchIds.includes(branchId));

/** Lowest monthly price, falling back to the lowest price of any period; null without plans. */
export function lowestPlan(site: GymSite): SitePlan | null {
  const monthly = site.plans.filter((plan) => plan.period === 'month');
  const pool = monthly.length > 0 ? monthly : site.plans;
  return pool.reduce<SitePlan | null>(
    (low, plan) => (!low || plan.price < low.price ? plan : low),
    null
  );
}

/** Equipment available at any branch, without duplicates. */
export const allEquipment = (site: GymSite) => [
  ...new Set(site.branches.flatMap((b) => b.equipment)),
];

export const branchPlace = (branch: GymSite['branches'][number]) =>
  [branch.address, branch.area, branch.city].filter(Boolean).join(', ');

export const branchNames = (site: GymSite, ids: string[]) =>
  site.branches.filter((b) => ids.includes(b.id)).map((b) => b.name);

/** Initials for trainers without a published photo. */
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');
