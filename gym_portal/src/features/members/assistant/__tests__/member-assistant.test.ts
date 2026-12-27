import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as mockDataFlag from '@/shared/lib/mock-data';
import { getMemberTrainingPageData } from '@/features/members/training/services/member-training.service';
import { getTrainerDashboardData } from '@/features/trainers/dashboard/services/trainer-dashboard.service';
import { getAiDrafts } from '@/features/trainers/training-plans/services/ai-drafts.service';
import { getWorkoutPlan } from '@/features/trainers/training-plans/services/training-plans.service';
import { resetMockRecommendationDrafts } from '../mocks/member-fitness-context.mock';
import { sendMemberAssistantQuestion } from '../services/member-chatbot.service';
import { searchMemberGymKnowledge } from '../services/member-knowledge-retrieval.service';
import {
  getMemberWorkoutRecommendation,
  submitPlanChangeDraftForTrainerApproval,
} from '../services/workout-recommendations.service';

describe('Member AI Assistant (FR-AI-12, FR-AI-15, FR-AI-16)', () => {
  beforeEach(() => {
    resetMockRecommendationDrafts();
    vi.spyOn(mockDataFlag, 'isMockDataEnabled').mockReturnValue(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('retrieves grounded English answers with approved source titles scoped to the gym', async () => {
    const res = await sendMemberAssistantQuestion({
      memberId: 'demo-user-member',
      gymId: 'mock-gym-a',
      gymName: 'Sample Gym A',
      question: 'What are the gym opening hours on Sunday and weekdays?',
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.assistantMessage.isAiGenerated).toBe(true);
    expect(res.assistantMessage.language).toBe('EN');
    expect(res.assistantMessage.groundStatus).toBe('GROUNDED');
    expect(res.assistantMessage.body).toContain('5:30 AM to 10:00 PM');
    expect(res.assistantMessage.sources?.[0]?.title).toContain('Opening Hours');
  });

  it('retrieves grounded Amharic answers for Amharic gym queries', async () => {
    const res = await sendMemberAssistantQuestion({
      memberId: 'demo-user-member',
      gymId: 'mock-gym-a',
      gymName: 'Sample Gym A',
      question: 'የወርሃዊ እና የአመታዊ አባልነት ዋጋ ስንት ነው?',
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.assistantMessage.language).toBe('AM');
    expect(res.assistantMessage.groundStatus).toBe('GROUNDED');
    expect(res.assistantMessage.body).toContain('2,400 ETB');
    expect(res.assistantMessage.sources?.[0]?.documentId).toBe('mock-gym-a-kb-plans');
  });

  it('refuses to fabricate facts when no approved knowledge source matches', async () => {
    const sources = await searchMemberGymKnowledge({
      gymId: 'mock-gym-a',
      gymName: 'Sample Gym A',
      query: 'Do you have an Olympic swimming pool and sauna?',
      language: 'EN',
    });
    expect(sources).toHaveLength(0);

    const res = await sendMemberAssistantQuestion({
      memberId: 'demo-user-member',
      gymId: 'mock-gym-a',
      gymName: 'Sample Gym A',
      question: 'Do you have an Olympic swimming pool and sauna?',
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.assistantMessage.groundStatus).toBe('UNSUPPORTED');
    expect(res.assistantMessage.sources).toBeUndefined();
    expect(res.assistantMessage.body.toLowerCase()).toContain('front-desk staff');

    const resAm = await sendMemberAssistantQuestion({
      memberId: 'demo-user-member',
      gymId: 'mock-gym-a',
      gymName: 'Sample Gym A',
      question: 'ዋና መዋኛ ገንዳ አላችሁ?',
    });
    expect(resAm.ok).toBe(true);
    if (!resAm.ok) return;
    expect(resAm.assistantMessage.language).toBe('AM');
    expect(resAm.assistantMessage.groundStatus).toBe('UNSUPPORTED');
  });

  it('reports graceful unavailability without failing when simulateUnavailable is enabled', async () => {
    const res = await sendMemberAssistantQuestion({
      memberId: 'demo-user-member',
      gymId: 'mock-gym-a',
      gymName: 'Sample Gym A',
      question: 'What are opening hours?',
      simulateUnavailable: true,
    });

    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.code).toBe('SERVICE_UNAVAILABLE');
  });

  it('produces distinct adaptive recommendations and queues trainer approval drafts without mutating active plans', async () => {
    const trainingBefore = await getMemberTrainingPageData({
      memberId: 'demo-user-member',
      gymId: 'mock-gym-a',
    });

    // Steady progress: no trainer approval or flag needed
    const steady = await getMemberWorkoutRecommendation({
      memberId: 'demo-user-member',
      gymId: 'mock-gym-a',
      gymName: 'Sample Gym A',
      scenarioKey: 'STEADY_PROGRESS',
    });
    expect(steady.ok).toBe(true);
    if (steady.ok) {
      expect(steady.recommendation.actionType).toBe('KEEP_PROGRESSING');
      expect(steady.recommendation.requiresTrainerApproval).toBe(false);
      expect(steady.recommendation.flaggedToTrainer).toBe(false);
    }

    // Missed sessions & plateau: flags trainer (FR-AI-16)
    const plateau = await getMemberWorkoutRecommendation({
      memberId: 'demo-user-member',
      gymId: 'mock-gym-a',
      gymName: 'Sample Gym A',
      scenarioKey: 'MISSED_AND_PLATEAU',
    });
    expect(plateau.ok).toBe(true);
    if (plateau.ok) {
      expect(plateau.recommendation.actionType).toBe('REPEAT_WEEK');
      expect(plateau.recommendation.flaggedToTrainer).toBe(true);
    }

    // Insufficient data: refuses to invent workout history
    const insufficient = await getMemberWorkoutRecommendation({
      memberId: 'demo-user-member',
      gymId: 'mock-gym-a',
      gymName: 'Sample Gym A',
      scenarioKey: 'INSUFFICIENT_DATA',
    });
    expect(insufficient.ok).toBe(true);
    if (insufficient.ok) {
      expect(insufficient.recommendation.actionType).toBe('INSUFFICIENT_DATA');
    }

    // Fatigue & injury constraint: proposes adjustment requiring trainer approval
    const fatigued = await getMemberWorkoutRecommendation({
      memberId: 'demo-user-member',
      gymId: 'mock-gym-a',
      gymName: 'Sample Gym A',
      scenarioKey: 'FATIGUE_AND_INJURY',
    });
    expect(fatigued.ok).toBe(true);
    if (fatigued.ok) {
      expect(fatigued.recommendation.actionType).toBe('REDUCE_LOAD');
      expect(fatigued.recommendation.requiresTrainerApproval).toBe(true);
      expect(fatigued.recommendation.draftApprovalStatus).toBe('READY_TO_PROPOSE');
      expect(fatigued.recommendation.rationale.toLowerCase()).toContain('knee');
    }

    const queued = await submitPlanChangeDraftForTrainerApproval({
      memberId: 'demo-user-member',
      memberName: 'Mekdes Member',
      gymId: 'mock-gym-a',
      gymName: 'Sample Gym A',
      scenarioKey: 'FATIGUE_AND_INJURY',
    });
    expect(queued.ok).toBe(true);
    if (queued.ok) {
      expect(queued.recommendation.draftApprovalStatus).toBe('PENDING_TRAINER_APPROVAL');
      expect(queued.recommendation.draftId).toBeTruthy();

      const trainerDrafts = await getAiDrafts({
        trainerId: 'demo-user-trainer',
        gymId: 'mock-gym-a',
      });
      expect(trainerDrafts.awaiting.some((d) => d.id === queued.recommendation.draftId)).toBe(true);

      const trainerDashboard = await getTrainerDashboardData({
        trainerId: 'demo-user-trainer',
        gymId: 'mock-gym-a',
      });
      expect(
        trainerDashboard.pendingPlanReviews.some((r) => r.id === queued.recommendation.draftId)
      ).toBe(true);

      const trainerTargetPlan = await getWorkoutPlan(
        { trainerId: 'demo-user-trainer', gymId: 'mock-gym-a' },
        'wplan-demo-1'
      );
      expect(trainerTargetPlan.plan?.status).toBe('ACTIVE');
    }

    // Active workout plan in My Training stays completely untouched
    const trainingAfter = await getMemberTrainingPageData({
      memberId: 'demo-user-member',
      gymId: 'mock-gym-a',
    });
    expect(trainingAfter.activePlan?.title).toBe(trainingBefore.activePlan?.title);
    expect(trainingAfter.activePlan?.trainingDaysPerWeek).toBe(
      trainingBefore.activePlan?.trainingDaysPerWeek
    );
  });
});
