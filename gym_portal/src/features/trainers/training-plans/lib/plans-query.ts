import type { WorkoutPlan, WorkoutPlanStatus } from '../types/training-plans.types';

// Search, filters and paging over the trainer's own plans, in the browser.

export type PlansQuery = {
  search: string;
  status: WorkoutPlanStatus | 'all';
  memberId: string | 'all';
};

export const DEFAULT_PLANS_QUERY: PlansQuery = { search: '', status: 'all', memberId: 'all' };
export const PAGE_SIZE = 10;

const STATUS_RANK: Record<WorkoutPlanStatus, number> = { ACTIVE: 0, DRAFT: 1, ARCHIVED: 2 };

export function filterPlans(plans: WorkoutPlan[], query: PlansQuery): WorkoutPlan[] {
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

export const isPlansFiltered = (query: PlansQuery) =>
  query.search.trim() !== '' || query.status !== 'all' || query.memberId !== 'all';
