import type { DietPlan, DietPlanStatus } from '../types/diet-plans.types';

// Search, filters and paging over the trainer's own diet plans, in the browser.

export type DietPlansQuery = {
  search: string;
  status: DietPlanStatus | 'all';
  memberId: string | 'all';
};

export const DEFAULT_DIET_PLANS_QUERY: DietPlansQuery = {
  search: '',
  status: 'all',
  memberId: 'all',
};

export const DIET_PLANS_PAGE_SIZE = 10;

const STATUS_RANK: Record<DietPlanStatus, number> = { ACTIVE: 0, DRAFT: 1, ARCHIVED: 2 };

export function filterDietPlans(plans: DietPlan[], query: DietPlansQuery): DietPlan[] {
  const term = query.search.trim().toLowerCase();
  return plans
    .filter(
      (plan) =>
        (!term ||
          plan.title.toLowerCase().includes(term) ||
          plan.memberName.toLowerCase().includes(term)) &&
        (query.status === 'all' || plan.status === query.status) &&
        (query.memberId === 'all' || plan.memberId === query.memberId)
    )
    .sort(
      (a, b) =>
        STATUS_RANK[a.status] - STATUS_RANK[b.status] || b.createdAt.localeCompare(a.createdAt)
    );
}

export const isDietPlansFiltered = (query: DietPlansQuery) =>
  query.search.trim() !== '' || query.status !== 'all' || query.memberId !== 'all';
