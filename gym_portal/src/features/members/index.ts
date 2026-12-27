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
export type {
  MemberAppointmentStatus,
  MemberAppointmentType,
  MemberDashboardData,
  MemberDashboardDataset,
  MemberMembershipRecord,
  MemberMembershipSummary,
  MemberProfileSummary,
  MemberRecentProgressRecord,
  MemberRecentProgressSummary,
  MemberUpcomingAppointmentRecord,
  MemberWorkoutOverview,
  MemberWorkoutOverviewRecord,
  MembershipStatus,
} from './dashboard/types/member-dashboard.types';
export {
  MemberMembershipContent,
  MemberMembershipSkeleton,
} from './membership/components/member-membership';
export {
  getMemberMembershipPageData,
  MembershipUnavailableError,
} from './membership/services/membership.service';
export {
  generateMemberQrCredential,
  parseMemberQrString,
  verifyMemberQrPayload,
} from './membership/services/member-qr.service';
export { simulateMembershipRenewal } from './membership/services/membership-renewal.service';
export type * from './membership/types/membership.types';
export {
  MemberTrainingContent,
  MemberTrainingSkeleton,
} from './training/components/member-training';
export {
  buildMemberTrainingData,
  getMemberTrainingPageData,
  MemberTrainingUnavailableError,
  submitWorkoutCompletionLog,
} from './training/services/member-training.service';
export type * from './training/types/member-training.types';
export {
  MemberProgressContent,
  MemberProgressSkeleton,
} from './progress/components/member-progress';
export { computeMemberProgressData } from './progress/lib/progress-calculations';
export {
  buildMemberProgressPageData,
  getMemberProgressPageData,
  MemberProgressUnavailableError,
  recordMemberMeasurement,
} from './progress/services/member-progress.service';
export type * from './progress/types/member-progress.types';
export {
  MemberAppointmentsContent,
  MemberAppointmentsSkeleton,
} from './appointments/components/member-appointments';
export {
  bookMemberAppointment,
  buildMemberAppointmentsData,
  cancelMemberAppointment,
  getMemberAppointmentsPageData,
  MemberAppointmentsUnavailableError,
  rescheduleMemberAppointment,
} from './appointments/services/member-appointments.service';
export type * from './appointments/types/member-appointments.types';
export {
  MemberMessagesContent,
  MemberMessagesSkeleton,
} from './messages/components/member-messages';
export {
  MemberAdaptiveTrainingContent,
  MemberAdaptiveTrainingSkeleton,
  MemberAssistantContent,
  MemberAssistantSkeleton,
} from './assistant/components/member-assistant';
export {
  getMemberChatbotBootstrap,
  sendMemberAssistantQuestion,
} from './assistant/services/member-chatbot.service';
export {
  getMemberKnowledgeMetadata,
  searchMemberGymKnowledge,
} from './assistant/services/member-knowledge-retrieval.service';
export {
  getMemberAssistantPageData,
  getMemberWorkoutRecommendation,
  submitPlanChangeDraftForTrainerApproval,
} from './assistant/services/workout-recommendations.service';
export type * from './assistant/types/member-assistant.types';
