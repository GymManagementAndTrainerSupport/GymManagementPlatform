// Contracts for the Member AI Assistant (SRS v2.0 FR-AI-12, FR-AI-15, FR-AI-16, FR-AI-18).

export type AssistantLanguage = 'EN' | 'AM';
export type AssistantLanguagePreference = 'AUTO' | AssistantLanguage;

export type KnowledgeCategory =
  | 'HOURS'
  | 'MEMBERSHIP_PLANS'
  | 'FACILITIES'
  | 'POLICIES'
  | 'FAQ';

export type GymKnowledgeDocument = {
  id: string;
  gymId: string;
  gymName: string;
  category: KnowledgeCategory;
  titleEn: string;
  titleAm: string;
  contentEn: string;
  contentAm: string;
  /** Keywords (English + Amharic) used by mock RAG retrieval; replaced by embeddings in backend. */
  keywords: string[];
  updatedAt: string;
  publishedBy: string;
};

export type RetrievedKnowledgeSource = {
  documentId: string;
  title: string;
  category: KnowledgeCategory;
  snippet: string;
  updatedAt: string;
  score: number;
};

export type AssistantGroundStatus = 'GROUNDED' | 'UNSUPPORTED' | 'UNAVAILABLE';

export type AssistantChatMessage = {
  id: string;
  senderRole: 'MEMBER' | 'ASSISTANT';
  body: string;
  language: AssistantLanguage;
  createdAt: string;
  isAiGenerated: boolean;
  status: 'SENT' | 'ERROR';
  groundStatus?: AssistantGroundStatus;
  sources?: RetrievedKnowledgeSource[];
};

export type SuggestedQuestion = {
  id: string;
  language: AssistantLanguage;
  label: string;
  question: string;
  tag: string;
};

export type ChatbotReplyResult =
  | {
      ok: true;
      memberMessage: AssistantChatMessage;
      assistantMessage: AssistantChatMessage;
    }
  | {
      ok: false;
      code: 'INVALID_INPUT' | 'SERVICE_UNAVAILABLE';
      message: string;
    };

export type RecommendationScenarioKey =
  | 'STEADY_PROGRESS'
  | 'MISSED_AND_PLATEAU'
  | 'FATIGUE_AND_INJURY'
  | 'INSUFFICIENT_DATA'
  | 'AI_UNAVAILABLE';

export type RecommendationActionType =
  | 'KEEP_PROGRESSING'
  | 'REPEAT_WEEK'
  | 'REDUCE_LOAD'
  | 'REVIEW_MISSED'
  | 'INSUFFICIENT_DATA';

export type TrainerDraftApprovalStatus =
  | 'NOT_REQUIRED'
  | 'READY_TO_PROPOSE'
  | 'PENDING_TRAINER_APPROVAL';

export type MockMemberFitnessSnapshot = {
  scenarioKey: RecommendationScenarioKey;
  label: string;
  scenarioDescription: string;
  memberId: string;
  gymId: string;
  gymName: string;
  activePlanId: string | null;
  activePlanTitle: string | null;
  trainerId: string | null;
  trainerName: string | null;
  fitnessGoal: string;
  completedSessionsLast14Days: number;
  scheduledSessionsLast14Days: number;
  missedSessionsLast14Days: number;
  consecutiveMissedSessions: number;
  exerciseTrend: 'IMPROVING' | 'PLATEAU' | 'FATIGUED' | 'INSUFFICIENT';
  recentExercisesSummary: string;
  measurementDeltaSummary: string | null;
  trainerConstraints: string[];
  recordedInjuries: string[];
};

export type ProposedExerciseChange = {
  exercise: string;
  currentPrescription: string;
  proposedPrescription: string;
  reason: string;
};

export type ProposedPlanAdjustment = {
  summary: string;
  targetPlanId: string;
  targetPlanTitle: string;
  proposedChanges: ProposedExerciseChange[];
};

export type WorkoutRecommendation = {
  id: string;
  actionType: RecommendationActionType;
  title: string;
  rationale: string;
  actionSteps: string[];
  basedOn: string[];
  requiresTrainerApproval: boolean;
  draftApprovalStatus: TrainerDraftApprovalStatus;
  draftId: string | null;
  flaggedToTrainer: boolean;
  flagReason: string | null;
  proposedAdjustment: ProposedPlanAdjustment | null;
  safetyNotice: string;
  generatedAt: string;
  isAiGenerated: true;
};

export type WorkoutRecommendationResult =
  | {
      ok: true;
      snapshot: MockMemberFitnessSnapshot;
      recommendation: WorkoutRecommendation;
    }
  | {
      ok: false;
      code: 'AI_UNAVAILABLE' | 'FORBIDDEN';
      snapshot: MockMemberFitnessSnapshot | null;
      message: string;
    };

export type RecommendationScenarioOption = {
  key: RecommendationScenarioKey;
  label: string;
  shortHint: string;
};

export type MemberAssistantPageData = {
  gymId: string;
  gymName: string;
  memberId: string;
  memberName: string;
  suggestedQuestions: SuggestedQuestion[];
  initialMessages: AssistantChatMessage[];
  knowledgeDocCount: number;
  knowledgeLastIndexedAt: string;
  defaultScenarioKey: RecommendationScenarioKey;
  scenarios: RecommendationScenarioOption[];
  initialRecommendation: WorkoutRecommendationResult;
};
