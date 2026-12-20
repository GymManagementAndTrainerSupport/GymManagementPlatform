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
