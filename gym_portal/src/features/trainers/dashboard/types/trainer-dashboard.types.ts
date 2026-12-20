// Domain types for the Trainer Portal Dashboard, aligned with SRS v2.0
// (FR-TRN-03, FR-APT-02..07, FR-RPT-11, FR-RPT-12, FR-AI-08, FR-AI-16, FR-TRN-12).

export type AppointmentType = 'TRAINING_SESSION' | 'ASSESSMENT' | 'CONSULTATION';

export type AppointmentStatus =
  | 'PENDING_CONFIRMATION'
  | 'CONFIRMED'
  | 'COMPLETED'
  | 'DECLINED'
  | 'CANCELLED'
  | 'NO_SHOW';

export type AttentionReasonKind = 'INACTIVE_CHECK_IN' | 'EXPIRING_MEMBERSHIP' | 'MISSED_SESSIONS';

export type PlanReviewStatus = 'PENDING_REVIEW' | 'NEEDS_REVISION';

export type FollowUpStatus = 'OPEN' | 'DONE';

export type TrainerProfileSummary = {
  id: string;
  fullName: string;
  gymId: string;
  gymName: string;
  branchNames: string[];
};

export type AssignedMemberRecord = {
  id: string;
  trainerId: string;
  gymId: string;
  fullName: string;
  initials: string;
  avatarUrl: string | null;
  branchName: string;
  activePlanTitle: string | null;
  membershipStatus: 'ACTIVE' | 'EXPIRING_SOON';
  membershipExpiresAt: string;
  daysUntilExpiry: number;
  lastCheckInAt: string | null;
  daysSinceLastCheckIn: number;
  consecutiveMissedSessions: number;
};

export type AttentionReason = {
  kind: AttentionReasonKind;
  label: string;
  detail: string;
};

export type MemberRequiringAttention = {
  memberId: string;
  fullName: string;
  initials: string;
  avatarUrl: string | null;
  branchName: string;
  reasons: AttentionReason[];
  lastCheckInAt: string | null;
  daysSinceLastCheckIn: number;
  consecutiveMissedSessions: number;
  daysUntilExpiry: number;
};

export type TrainerAppointment = {
  id: string;
  trainerId: string;
  gymId: string;
  memberId: string;
  memberName: string;
  memberInitials: string;
  type: AppointmentType;
  branchName: string;
  /** 24-hour time formatted as HH:mm (e.g. "08:30") for chronological sorting. */
  startTime: string;
  endTime: string;
  status: AppointmentStatus;
  note?: string;
};

export type PendingPlanReview = {
  id: string;
  trainerId: string;
  gymId: string;
  memberId: string;
  memberName: string;
  planTitle: string;
  changeSummary: string;
  sourceLabel: 'AI-Generated Draft' | 'AI-Suggested Plan Change';
  createdAt: string;
  status: PlanReviewStatus;
};

export type TrainerFollowUp = {
  id: string;
  trainerId: string;
  gymId: string;
  memberId: string;
  memberName: string;
  reason: string;
  dueDate: string;
  status: FollowUpStatus;
  isOverdue: boolean;
};

export type MemberProgressHighlight = {
  memberId: string;
  memberName: string;
  completedSessions: number;
  scheduledSessions: number;
  completionRatePercent: number;
  measurementSummary: string | null;
};

export type WorkoutProgressSummary = {
  periodLabel: string;
  overallCompletionRatePercent: number;
  totalCompletedSessions: number;
  totalScheduledSessions: number;
  membersWithMeasurementsCount: number;
  memberHighlights: MemberProgressHighlight[];
};

export type TrainerDashboardStats = {
  assignedMembersCount: number;
  todaysAppointmentsCount: number;
  upcomingAppointmentsTodayCount: number;
  nextAppointmentTime: string | null;
  pendingPlanReviewsCount: number;
  openFollowUpsCount: number;
  overdueFollowUpsCount: number;
};

export type AttentionThresholds = {
  /** Default 14 days without check-in (FR-RPT-12). */
  inactivityDays: number;
  /** Default 7 days until membership expiration (FR-RPT-12). */
  membershipExpiryDays: number;
  /** Default 3 consecutive missed scheduled sessions (FR-RPT-12). */
  consecutiveMissedSessions: number;
};

export type TrainerDashboardDataset = {
  trainer: TrainerProfileSummary;
  assignedMembers: AssignedMemberRecord[];
  todaysAppointments: TrainerAppointment[];
  pendingPlanReviews: PendingPlanReview[];
  followUps: TrainerFollowUp[];
  progressSummary: WorkoutProgressSummary | null;
};

export type TrainerDashboardData = {
  generatedAt: string;
  source: 'mock' | 'api';
  thresholds: AttentionThresholds;
  trainer: TrainerProfileSummary;
  stats: TrainerDashboardStats;
  todaysSchedule: TrainerAppointment[];
  membersRequiringAttention: MemberRequiringAttention[];
  pendingPlanReviews: PendingPlanReview[];
  upcomingFollowUps: TrainerFollowUp[];
  progressSummary: WorkoutProgressSummary | null;
};
