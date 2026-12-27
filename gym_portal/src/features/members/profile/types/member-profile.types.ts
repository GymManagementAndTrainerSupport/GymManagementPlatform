export type MemberProfileSection = 'overview' | 'personal' | 'fitness' | 'image' | 'security';

export type MemberGender = 'FEMALE' | 'MALE' | 'NOT_SPECIFIED';
export type FitnessExperienceLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';

/** Personal details aligned with SRS FR-ACC-07 & FR-MEM-16. */
export interface MemberPersonalInfo {
  fullName: string;
  email: string | null;
  phone: string;
  dateOfBirth: string | null;
  gender: MemberGender;
  address: string | null;
}

/** Fitness & dietary profile aligned with SRS FR-PRG-08 & FR-PRG-09. */
export interface MemberFitnessProfile {
  fitnessGoal: string;
  experienceLevel: FitnessExperienceLevel;
  availableDaysPerWeek: number | null;
  foodPreferences: string[];
  healthAndInjuryNotes: string;
  /** Trainer-defined safety constraints (read-only for the member per FR-PRG-08). */
  trainerConstraints: string | null;
  assignedTrainerName: string | null;
}

export interface MemberProfileRecord {
  memberId: string;
  memberCode: string;
  gymId: string;
  gymName: string;
  branchName: string;
  avatarUrl: string | null;
  personal: MemberPersonalInfo;
  fitness: MemberFitnessProfile;
  updatedAt: string;
}

export interface MemberProfileData {
  profile: MemberProfileRecord;
  source: 'mock' | 'api';
}

export type MemberPersonalInfoInput = {
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: MemberGender;
  address: string;
};

export type MemberPersonalInfoFieldErrors = Partial<Record<keyof MemberPersonalInfoInput, string>>;

export type MemberFitnessProfileInput = {
  fitnessGoal: string;
  experienceLevel: FitnessExperienceLevel;
  availableDaysPerWeek: string;
  foodPreferences: string[];
  healthAndInjuryNotes: string;
};

export type MemberFitnessProfileFieldErrors = Partial<
  Record<
    | 'fitnessGoal'
    | 'experienceLevel'
    | 'availableDaysPerWeek'
    | 'foodPreferences'
    | 'healthAndInjuryNotes',
    string
  >
>;

export type ProfileMemberContext = {
  memberId: string;
  gymId?: string;
  gymName?: string | null;
  sessionFullName?: string;
  sessionAvatarUrl?: string | null;
};
