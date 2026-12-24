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
export {
  PlanFormContent,
  PlanViewContent,
  TrainingPlansContent,
  TrainingPlansSkeleton,
} from './training-plans/components/training-plans';
export {
  createWorkoutPlan,
  getTrainingPlans,
  getWorkoutPlan,
  setWorkoutPlanStatus,
  TrainingPlansUnavailableError,
  updateWorkoutPlan,
} from './training-plans/services/training-plans.service';
export type * from './training-plans/types/training-plans.types';
export {
  AiDraftEditContent,
  AiDraftReviewContent,
  AiDraftsContent,
  AiGeneratorContent,
} from './training-plans/components/ai-drafts';
export {
  buildAiPayload,
  generateWorkoutDraft,
  getGeneratorContext,
} from './training-plans/services/ai-generator.service';
export type * from './training-plans/types/ai-generator.types';
export {
  approveAiDraft,
  editAiDraft,
  getAiDraft,
  getAiDrafts,
  rejectAiDraft,
} from './training-plans/services/ai-drafts.service';
export type * from './training-plans/types/ai-drafts.types';
export {
  AiDietGeneratorContent,
  DietPlanFormContent,
  DietPlansContent,
  DietPlansSkeleton,
  DietPlanViewContent,
} from './diet-plans/components/diet-plans';
export {
  createDietPlan,
  DietPlansUnavailableError,
  getDietPlan,
  getDietPlans,
  setDietPlanStatus,
  updateDietPlan,
} from './diet-plans/services/diet-plans.service';
export type * from './diet-plans/types/diet-plans.types';
export {
  AiDietGeneratorUnavailableError,
  buildDietAiPayload,
  generateAiDietDraft,
  getAiDietGeneratorMembers,
  getAiDietMemberContext,
  saveAiDietDraftAsPlan,
  validateDietGenerationPreferences,
} from './diet-plans/services/ai-diet-generator.service';
export type * from './diet-plans/types/ai-diet-generator.types';
export {
  MemberProgressContent,
  MemberProgressSkeleton,
} from './progress/components/member-progress';
export {
  getAssignedProgressMembers,
  getMemberProgressDetail,
  MemberProgressUnavailableError,
} from './progress/services/member-progress.service';
export type * from './progress/types/member-progress.types';
export {
  AiProgressInsightsUnavailableError,
  generateDemoProgressInsights,
} from './progress/services/ai-progress-insights.service';
export type * from './progress/types/ai-progress-insights.types';
export {
  TrainerScheduleContent,
  TrainerScheduleSkeleton,
} from './schedule/components/trainer-schedule';
export {
  changeAppointmentStatus,
  createScheduledAppointment,
  deleteAvailabilitySlot,
  getTrainerScheduleData,
  ScheduleUnavailableError,
  updateScheduledAppointment,
  upsertAvailabilitySlot,
} from './schedule/services/trainer-schedule.service';
export type * from './schedule/types/trainer-schedule.types';
export {
  ClientNoteDetailContent,
  NewClientNoteContent,
  NotesFollowUpsContent,
  NotesFollowUpsSkeleton,
} from './notes-followups/components/notes-followups';
export {
  createClientNote,
  createFollowUpTask,
  deleteClientNote,
  getClientNote,
  getNotesFollowUpsData,
  NotesFollowUpsUnavailableError,
  setFollowUpTaskStatus,
  updateClientNote,
  updateFollowUpTask,
} from './notes-followups/services/notes-followups.service';
export type * from './notes-followups/types/notes-followups.types';
export {
  TrainerMessagesContent,
  TrainerMessagesSkeleton,
} from './messages/components/trainer-messages';
export {
  getConversationMessages,
  getTrainerMessagesInbox,
  markConversationRead,
  sendTrainerMessage,
  TrainerMessagesUnavailableError,
} from './messages/services/trainer-messages.service';
export type * from './messages/types/trainer-messages.types';
export {
  TrainerProfileDialog,
  TrainerProfileModalSkeleton,
} from './profile/components/trainer-profile';
export {
  getTrainerProfileData,
  TrainerProfileUnavailableError,
  updateTrainerPersonalInfo,
  updateTrainerProfessionalInfo,
  updateTrainerProfileImage,
} from './profile/services/trainer-profile.service';
export type * from './profile/types/trainer-profile.types';
