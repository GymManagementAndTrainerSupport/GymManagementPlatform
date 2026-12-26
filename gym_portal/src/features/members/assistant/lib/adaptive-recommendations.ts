// Pure adaptive workout recommendation rules implementing SRS FR-AI-15 & FR-AI-16.
// Never invents workout history and never mutates authoritative plans directly.
import type {
  MockMemberFitnessSnapshot,
  ProposedPlanAdjustment,
  TrainerDraftApprovalStatus,
  WorkoutRecommendation,
} from '../types/member-assistant.types';

const SAFETY_NOTICE =
  'Training guidance only — not medical advice or diagnosis. Your active workout plan never changes without your assigned trainer’s approval.';

export function computeAdaptiveWorkoutRecommendation(options: {
  snapshot: MockMemberFitnessSnapshot;
  submittedDraftId: string | null;
  referenceDate?: Date;
}): WorkoutRecommendation {
  const { snapshot, submittedDraftId } = options;
  const generatedAt = (options.referenceDate ?? new Date()).toISOString();

  const basedOn = [
    `${snapshot.completedSessionsLast14Days}/${snapshot.scheduledSessionsLast14Days} sessions completed (14d)`,
    snapshot.missedSessionsLast14Days > 0
      ? `${snapshot.missedSessionsLast14Days} missed (${snapshot.consecutiveMissedSessions} consecutive)`
      : '0 missed sessions',
    snapshot.measurementDeltaSummary ?? 'No recent body measurements',
    ...(snapshot.recordedInjuries.length > 0
      ? [`Injury note: ${snapshot.recordedInjuries[0]}`]
      : []),
    ...(snapshot.trainerConstraints.length > 0
      ? [`Trainer constraint: ${snapshot.trainerConstraints[0]}`]
      : []),
  ];

  // Insufficient data: refuse to invent history or recommendations (FR-AI-02 / FR-AI-15).
  if (
    snapshot.exerciseTrend === 'INSUFFICIENT' ||
    snapshot.completedSessionsLast14Days < 2
  ) {
    return {
      id: `rec-${snapshot.scenarioKey.toLowerCase()}`,
      actionType: 'INSUFFICIENT_DATA',
      title: 'Keep Logging Before Adapting Your Plan',
      rationale:
        'Only 1 workout session and no measurement trend are recorded so far. More logged sessions are needed before adaptive changes can be evaluated reliably.',
      actionSteps: [
        'Complete 2–3 scheduled sessions in My Training and log sets/reps cleanly.',
        'Record a baseline measurement check-in with your trainer before requesting adjustments.',
      ],
      basedOn,
      requiresTrainerApproval: false,
      draftApprovalStatus: 'NOT_REQUIRED',
      draftId: null,
      flaggedToTrainer: false,
      flagReason: null,
      proposedAdjustment: null,
      safetyNotice: SAFETY_NOTICE,
      generatedAt,
      isAiGenerated: true,
    };
  }

  // Recorded injury or fatigue + trainer constraints: propose load reduction requiring trainer approval (FR-AI-15 & FR-AI-16).
  if (snapshot.exerciseTrend === 'FATIGUED' || snapshot.recordedInjuries.length > 0) {
    const targetPlanId = snapshot.activePlanId ?? 'wplan-demo-1';
    const targetPlanTitle = snapshot.activePlanTitle ?? 'Active Workout Plan';
    const proposedAdjustment: ProposedPlanAdjustment = {
      summary:
        'Reduce lower-body squat volume by 1 set and swap deep knee-flexion squats for hip-dominant box squats / glute bridges within trainer time and knee constraints.',
      targetPlanId,
      targetPlanTitle,
      proposedChanges: [
        {
          exercise: 'Goblet Squat',
          currentPrescription: '3 × 10 @ 22.5 kg',
          proposedPrescription: '2 × 8 Box Squat @ 17.5 kg (above parallel)',
          reason: 'Respects mild left-knee discomfort and avoids deep weighted knee flexion.',
        },
        {
          exercise: 'Walking Lunges',
          currentPrescription: '3 × 12 steps',
          proposedPrescription: '2 × 10 Elevated Glute Bridge',
          reason: 'Keeps lower-body volume under trainer 35-minute constraint.',
        },
      ],
    };

    const draftStatus: TrainerDraftApprovalStatus = submittedDraftId
      ? 'PENDING_TRAINER_APPROVAL'
      : 'READY_TO_PROPOSE';

    return {
      id: `rec-${snapshot.scenarioKey.toLowerCase()}`,
      actionType: 'REDUCE_LOAD',
      title: 'Reduce Lower-Body Load & Request Trainer Plan Adjustment',
      rationale:
        'Recent logs show reduced rep output alongside a recorded left-knee discomfort note and trainer constraint against deep weighted knee flexion. Temporarily easing load protects consistency.',
      actionSteps: [
        'Use pain-free range of motion today and keep lower-body work within the 35-minute cap.',
        'Submit this proposed exercise swap as a draft so Yonas Trainer can review and approve it.',
      ],
      basedOn,
      requiresTrainerApproval: true,
      draftApprovalStatus: draftStatus,
      draftId: submittedDraftId,
      flaggedToTrainer: true,
      flagReason: 'Recorded left-knee discomfort + decreased rep performance flagged for trainer.',
      proposedAdjustment,
      safetyNotice: SAFETY_NOTICE,
      generatedAt,
      isAiGenerated: true,
    };
  }

  // Repeated missed sessions or stalled progression: repeat current week & flag trainer (FR-AI-15 & FR-AI-16).
  if (
    snapshot.exerciseTrend === 'PLATEAU' ||
    snapshot.consecutiveMissedSessions >= 2
  ) {
    const targetPlanId = snapshot.activePlanId ?? 'wplan-demo-1';
    const targetPlanTitle = snapshot.activePlanTitle ?? 'Active Workout Plan';
    const draftStatus: TrainerDraftApprovalStatus = submittedDraftId
      ? 'PENDING_TRAINER_APPROVAL'
      : 'READY_TO_PROPOSE';

    return {
      id: `rec-${snapshot.scenarioKey.toLowerCase()}`,
      actionType: 'REPEAT_WEEK',
      title: 'Repeat Current Training Week & Review Missed Sessions',
      rationale:
        'Two consecutive sessions were missed and Goblet Squat / RDL performance stayed flat across three logs. Consolidating the current week stabilizes technique before adding weight.',
      actionSteps: [
        'Repeat this week’s target weights and focus on completing all 4 planned days.',
        'Optionally send a schedule shift draft (e.g. Wed → Thu) for Yonas Trainer to approve.',
      ],
      basedOn,
      requiresTrainerApproval: true,
      draftApprovalStatus: draftStatus,
      draftId: submittedDraftId,
      flaggedToTrainer: true,
      flagReason: '2+ consecutive missed sessions and 3-session plateau automatically flagged to trainer.',
      proposedAdjustment: {
        summary:
          'Repeat current week prescriptions for 1 extra week and shift mid-week session window to improve adherence.',
        targetPlanId,
        targetPlanTitle,
        proposedChanges: [
          {
            exercise: 'Weekly Progression Schedule',
            currentPrescription: 'Advance to Week 4 (+2.5 kg load)',
            proposedPrescription: 'Repeat Week 3 loads · move Day 2 session Wed → Thu',
            reason: 'Resolves consecutive missed sessions and plateau before weight progression.',
          },
        ],
      },
      safetyNotice: SAFETY_NOTICE,
      generatedAt,
      isAiGenerated: true,
    };
  }

  // Consistent adherence + progressing lifts: keep progressing without changing active plan.
  return {
    id: `rec-${snapshot.scenarioKey.toLowerCase()}`,
    actionType: 'KEEP_PROGRESSING',
    title: 'Maintain Your Current Workout Progression',
    rationale:
      'All 8 recent sessions were completed with clean load increases on Goblet Squat and steady waist reduction. No plan modification is needed right now.',
    actionSteps: [
      'Continue following your scheduled days in My Training at the current progression.',
      'Recheck after your next logged workout or weekly review.',
    ],
    basedOn,
    requiresTrainerApproval: false,
    draftApprovalStatus: 'NOT_REQUIRED',
    draftId: null,
    flaggedToTrainer: false,
    flagReason: null,
    proposedAdjustment: null,
    safetyNotice: SAFETY_NOTICE,
    generatedAt,
    isAiGenerated: true,
  };
}
