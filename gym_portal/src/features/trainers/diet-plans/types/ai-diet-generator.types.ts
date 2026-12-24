import type { FitnessProfile } from '../../training-plans/types/ai-generator.types';
import type { DietMeal, DietPlanMemberOption } from './diet-plans.types';

// AI Diet Plan Generator types, aligned with SRS v2.0 (trainer-reviewed AI drafts, package
// permission and quota enforcement, assigned-member isolation).

export type DietAiUsage = { used: number; limit: number } | null;

export type AiDietMemberContext = {
  member: {
    id: string;
    fullName: string;
    branchName: string;
    memberCode: string;
  };
  /** Supported fields from the existing FitnessProfile contract plus member dietary notes. */
  profile: FitnessProfile;
  dietaryPreferences: string[];
  missingProfileFields: ('goal' | 'experienceLevel')[];
  usage: DietAiUsage;
  source: 'mock' | 'api';
};

/** Preferences entered by the trainer for AI diet plan generation. */
export type DietGenerationPreferences = {
  goal: string;
  dietaryPreferences: string;
  mealsPerDay: number;
  durationWeeks: number | null;
  additionalInstructions: string;
};

export type DietPreferenceErrors = Partial<
  Record<
    | 'memberId'
    | 'goal'
    | 'dietaryPreferences'
    | 'mealsPerDay'
    | 'durationWeeks'
    | 'additionalInstructions',
    string
  >
>;

/**
 * Structured AI diet draft returned by the backend (or development sample generator).
 * Always remains an unsaved draft until the assigned trainer explicitly reviews, edits, and
 * confirms saving or activating it.
 */
export type GeneratedDietDraft = {
  id: string;
  memberId: string;
  memberName: string;
  title: string;
  goal: string;
  durationWeeks: number | null;
  dailyCalorieTarget: number | null;
  notes: string | null;
  meals: Omit<DietMeal, 'id'>[];
  rationale: string | null;
  basedOn: string[];
  generatedAt: string;
  state: 'UNSAVED_AI_DRAFT';
};

export type GenerateDietDraftRequest = {
  memberId: string;
  preferences: DietGenerationPreferences;
};

export type GenerateDietErrorCode =
  | 'NOT_ASSIGNED'
  | 'PROFILE_INCOMPLETE'
  | 'VALIDATION'
  | 'QUOTA_EXCEEDED'
  | 'INVALID_OUTPUT'
  | 'AI_UNAVAILABLE';

export type GenerateDietDraftResult =
  | { ok: true; draft: GeneratedDietDraft }
  | { ok: false; code: GenerateDietErrorCode; message: string };

/** Development samples only: simulate how the backend handles AI errors or quota limits. */
export type SimulatedDietOutcome =
  | 'success'
  | 'AI_UNAVAILABLE'
  | 'QUOTA_EXCEEDED'
  | 'INVALID_OUTPUT';

export type DietAiPayloadPreview = {
  feature: 'diet_plan_generator';
  memberRef: string;
  fitnessProfile: {
    goal: string | null;
    experienceLevel: FitnessProfile['experienceLevel'];
    availableDays: number | null;
    limitations: string[];
    dietaryPreferences: string[];
  };
  trainerPreferences: DietGenerationPreferences;
  output: string;
  rules: string[];
};

export type AiDietGeneratorInitialData = {
  members: DietPlanMemberOption[];
  initialMemberId: string | null;
  initialContext:
    | { ok: true; context: AiDietMemberContext; samplePayload: DietAiPayloadPreview | null }
    | { ok: false; message: string }
    | null;
  samples: boolean;
};
