// Domain types for the Member Portal Dashboard, aligned with SRS v2.0
// (FR-MEM-04..17, FR-PAY-01..06, FR-ATT-09, FR-APT-02..07, FR-PRG-01..10, FR-RPT-10).

export type MembershipStatus = 'ACTIVE' | 'EXPIRING_SOON' | 'PENDING' | 'EXPIRED' | 'CANCELLED';

export type MembershipPaymentStatus = 'PAID' | 'PENDING' | 'FAILED';

export type MemberAppointmentType = 'TRAINING_SESSION' | 'ASSESSMENT' | 'CONSULTATION';

export type MemberAppointmentStatus = 'PENDING_CONFIRMATION' | 'CONFIRMED';

export type MemberProfileSummary = {
  id: string;
  fullName: string;
  gymId: string;
  gymName: string;
  branchName: string;
  memberCode: string;
};

export type MemberMembershipRecord = {
  id: string;
  memberId: string;
  gymId: string;
  planName: string;
  billingCycle: 'MONTHLY' | 'YEARLY';
  branchCoverage: string;
  status: MembershipStatus;
  startsAt: string;
  expiresAt: string;
  latestPaymentStatus?: MembershipPaymentStatus;
};

export type MemberWorkoutOverviewRecord = {
  id: string;
  memberId: string;
  gymId: string;
  planTitle: string;
  trainerName: string;
  focusLabel: string;
  totalScheduledSessions: number;
  completedSessions: number;
  lastLoggedAt: string | null;
};

export type MemberUpcomingAppointmentRecord = {
  id: string;
  memberId: string;
  gymId: string;
  type: MemberAppointmentType;
  title: string;
  trainerName: string;
  branchName: string;
  /** Date formatted as YYYY-MM-DD for chronological comparison. */
  scheduledDate: string;
  /** 24-hour time formatted as HH:mm. */
  startTime: string;
  endTime: string;
  status: MemberAppointmentStatus;
};

export type MemberRecentProgressRecord = {
  memberId: string;
  gymId: string;
  workoutsCompletedInPeriod: number;
  workoutsScheduledInPeriod: number;
  monthlyVisits: number;
  monthlyVisitTarget: number;
  latestWeightKg: number | null;
  weightChangeKg: number | null;
  measurementPeriodLabel: string | null;
  latestRecordedAt: string | null;
};

export type MemberDashboardDataset = {
  member: MemberProfileSummary;
  membership: MemberMembershipRecord | null;
  activeWorkoutPlan: MemberWorkoutOverviewRecord | null;
  upcomingAppointments: MemberUpcomingAppointmentRecord[];
  recentProgress: MemberRecentProgressRecord | null;
};

export type MemberMembershipSummary = MemberMembershipRecord & {
  daysRemaining: number;
};

export type MemberWorkoutOverview = MemberWorkoutOverviewRecord & {
  completionPercent: number;
};

export type MemberRecentProgressSummary = MemberRecentProgressRecord & {
  workoutCompletionPercent: number;
  visitGoalPercent: number;
};

export type MemberDashboardData = {
  generatedAt: string;
  source: 'mock' | 'api';
  member: MemberProfileSummary;
  membership: MemberMembershipSummary | null;
  activeWorkoutPlan: MemberWorkoutOverview | null;
  nextAppointment: MemberUpcomingAppointmentRecord | null;
  recentProgress: MemberRecentProgressSummary | null;
};
