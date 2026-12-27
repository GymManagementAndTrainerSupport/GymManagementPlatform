// AI Workout Plan Generator (SRS v2.0 §7.1, FR-AI-07): a draft plan from the member's fitness
// profile (FR-PRG-08), the equipment of their branch (FR-EQP-01, FR-EQP-03) and the trainer's
// constraints, in the plan format of FR-TRN-04, saved as a draft for review (FR-AI-08).
//
// Who sends what: the browser sends only the member's internal id and the trainer's constraints.
// The backend loads the profile and equipment itself, filtered by the trainer's gym (FR-AI-02),
// calls the AI provider (the browser never does: NFR-19), sends it no names, phones, emails or
// member codes (NFR-18), validates the structured output (FR-AI-03) and saves a draft (FR-AI-04).

export type ExperienceLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';

/** The member's fitness profile, as the assigned trainer may view it (FR-PRG-08). */
export type FitnessProfile = {
  goal: string | null;
  experienceLevel: ExperienceLevel | null;
  availableDays: number | null;
  minutesPerSession: number | null;
  /** Injuries and health limitations the member recorded; respected by the AI (NFR-20). */
  limitations: string[];
  updatedAt: string | null;
};

export type EquipmentCategory =
  'FREE_WEIGHTS' | 'MACHINES' | 'CARDIO' | 'BODYWEIGHT' | 'FUNCTIONAL';

/** One piece of branch equipment (FR-EQP-01). Out-of-order items are not used for drafts. */
export type BranchEquipment = {
  id: string;
  name: string;
  category: EquipmentCategory;
  muscleGroups: string[];
  status: 'WORKING' | 'OUT_OF_ORDER';
};

/** What the trainer sees before generating: the inputs the backend will use. */
export type GeneratorContext = {
  member: { id: string; fullName: string; branchName: string };
  profile: FitnessProfile;
  /** Profile fields the generator needs but the member hasn't filled in. */
  missing: ('goal' | 'experienceLevel' | 'availableDays')[];
  equipment: BranchEquipment[];
  /** The gym's AI requests this month and its package limit (FR-AI-17). */
  usage: { used: number; limit: number };
};

/** Limits the trainer sets for this draft (the trainer's constraints in FR-AI-07). */
export type TrainerConstraints = {
  /** Training days for the plan; never more than the member's available days. */
  trainingDays: number;
  /** Longest session in minutes; null keeps the member's own time per session. */
  maxMinutes: number | null;
  intensity: 'LIGHT' | 'MODERATE' | 'HARD';
  /** Anything to emphasise, in the trainer's words. */
  focus: string;
  /** Exercises or movements to leave out, in the trainer's words. */
  avoid: string;
};

/** What the browser sends to the backend. Nothing else. */
export type GenerateDraftRequest = { memberId: string; constraints: TrainerConstraints };

export type GenerateErrorCode =
  | 'PROFILE_INCOMPLETE'
  | 'NOT_ASSIGNED'
  | 'AI_UNAVAILABLE'
  | 'QUOTA_EXCEEDED'
  | 'INVALID_OUTPUT'
  | 'VALIDATION';

export type GenerateDraftResult =
  { ok: true; draftId: string } | { ok: false; code: GenerateErrorCode; message: string };

/** Development samples only: make the sample backend answer like a failing one. */
export type SimulatedOutcome = 'success' | 'AI_UNAVAILABLE' | 'QUOTA_EXCEEDED' | 'INVALID_OUTPUT';
