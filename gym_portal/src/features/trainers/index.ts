// Public API of the "trainers" feature.
// Export only what pages and other features are allowed to use.
export {
  TrainerDashboardContent,
  TrainerDashboardView,
} from './dashboard/components/trainer-dashboard';
export { TrainerDashboardSkeleton } from './dashboard/components/trainer-dashboard-skeleton';
export {
  buildTrainerDashboardData,
  DEFAULT_ATTENTION_THRESHOLDS,
  deriveMembersRequiringAttention,
  getTrainerDashboardData,
  TrainerDashboardUnavailableError,
} from './dashboard/services/trainer-dashboard.service';
export type * from './dashboard/types/trainer-dashboard.types';
export {
  TrainerMembersContent,
  TrainerMembersSkeleton,
} from './members/components/trainer-members';
export {
  buildTrainerMembersData,
  getTrainerMembers,
  TrainerMembersUnavailableError,
} from './members/services/trainer-members.service';
export type * from './members/types/trainer-members.types';
