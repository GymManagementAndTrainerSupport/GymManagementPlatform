// The trainer's "My Members" list, aligned with SRS v2.0: members assigned to the trainer only
// (FR-TRN-02, FR-TRN-03), member code (FR-MEM-04), fitness goal from the fitness profile the
// assigned trainer may view (FR-PRG-08), last check-in (FR-ATT) and membership state
// (FR-MEM-07, FR-MEM-11, FR-MEM-12). No phone, email or health details: the list doesn't need them.

/** Membership state as the list shows it. `EXPIRING_SOON` is an active membership near its end. */
export type MemberListStatus = 'ACTIVE' | 'EXPIRING_SOON' | 'EXPIRED' | 'PENDING';

/** Check-in activity, from the follow-up alert threshold (FR-RPT-12, default 14 days). */
export type MemberActivity = 'RECENT' | 'INACTIVE' | 'NEVER';

/** One member assigned to the trainer, as the list needs it. */
export type TrainerMemberListItem = {
  id: string;
  trainerId: string;
  gymId: string;
  fullName: string;
  initials: string;
  avatarUrl: string | null;
  /** Gym code, hyphen, digits (FR-MEM-04), e.g. "SGA-4821". */
  memberCode: string;
  /** Branch of the assignment (FR-TRN-02). */
  branchName: string;
  /** Primary goal from the member's fitness profile; null until the member fills it in. */
  fitnessGoal: string | null;
  /** When the member was assigned to this trainer (ISO date-time). */
  assignedAt: string;
  /** Most recent branch check-in (ISO date-time); null if never. */
  lastCheckInAt: string | null;
  daysSinceLastCheckIn: number | null;
  membershipStatus: MemberListStatus;
  /** End of the current membership (ISO date); null for a pending one. */
  membershipEndsAt: string | null;
  daysUntilExpiry: number | null;
};

/** What the data source returns for the signed-in trainer. */
export type TrainerMembersDataset = {
  trainer: { id: string; gymId: string };
  members: TrainerMemberListItem[];
};

export type TrainerMembersData = TrainerMembersDataset & {
  /** Branch names present in the trainer's members, for the branch filter. */
  branches: string[];
  /** Days without a check-in after which a member counts as inactive. */
  inactivityDays: number;
  source: 'mock' | 'api';
  generatedAt: string;
};

export type MemberSort = 'name' | 'recently-assigned' | 'last-check-in';

export type MembersQuery = {
  search: string;
  branch: string | 'all';
  status: MemberListStatus | 'all';
  activity: MemberActivity | 'all';
  sort: MemberSort;
};
