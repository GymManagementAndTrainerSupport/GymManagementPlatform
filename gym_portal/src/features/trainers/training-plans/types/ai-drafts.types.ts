// AI workout drafts waiting for the assigned trainer (SRS v2.0): a new plan generated from the
// member's fitness profile and the branch equipment (FR-AI-07), or a suggested change to an
// existing plan after the member's logs (FR-AI-16). The trainer can edit, approve or reject a
// draft; only an approved draft becomes a plan or changes one (FR-AI-08).
import type { WorkoutExercise, WorkoutPlanInput } from './training-plans.types';

export type AiDraftKind = 'NEW_PLAN' | 'PLAN_CHANGE';

/** `NEEDS_REVISION`: the trainer edited the draft and hasn't decided yet. Both await a decision. */
export type AiDraftState = 'PENDING_REVIEW' | 'NEEDS_REVISION' | 'APPROVED' | 'REJECTED';

export type AiDraft = {
  id: string;
  trainerId: string;
  gymId: string;
  kind: AiDraftKind;
  memberId: string;
  memberName: string;
  title: string;
  goal: string;
  /** Why the AI proposes this, in plain words. */
  rationale: string;
  /** What the draft was generated from (profile fields, equipment, logs). No personal data. */
  basedOn: string[];
  /** For a plan change: the plan it would change. */
  targetPlanId: string | null;
  exercises: WorkoutExercise[];
  state: AiDraftState;
  createdAt: string;
  updatedAt: string;
  decidedAt: string | null;
  rejectionReason: string | null;
  /** The plan created or changed by approving it. */
  resultPlanId: string | null;
};

export const isAwaitingDecision = (draft: Pick<AiDraft, 'state'>) =>
  draft.state === 'PENDING_REVIEW' || draft.state === 'NEEDS_REVISION';

export type AiDraftEdit = Pick<WorkoutPlanInput, 'title' | 'goal' | 'exercises'>;

/** How a plan change differs from the current plan, exercise by exercise. */
export type ExerciseChange =
  | { type: 'added'; proposed: WorkoutExercise }
  | { type: 'removed'; current: WorkoutExercise }
  | { type: 'changed'; current: WorkoutExercise; proposed: WorkoutExercise }
  | { type: 'same'; proposed: WorkoutExercise };
