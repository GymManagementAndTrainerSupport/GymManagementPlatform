// Public API of the "members" feature.
// Portal route pages import leaf modules directly to preserve route-level code splitting.
export {
  MemberDashboardContent,
  MemberDashboardView,
} from './dashboard/components/member-dashboard';
export { MemberDashboardSkeleton } from './dashboard/components/member-dashboard-skeleton';
export {
  buildMemberDashboardData,
  getMemberDashboardData,
  MemberDashboardUnavailableError,
} from './dashboard/services/member-dashboard.service';
export type * from './dashboard/types/member-dashboard.types';
