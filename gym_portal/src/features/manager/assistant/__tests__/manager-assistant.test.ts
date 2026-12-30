import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  answerAssistantQuestion,
  buildSimulationScenario,
  deriveBusinessInsights,
} from '../lib/assistant-engine';
import {
  ManagerAssistantUnavailableError,
  getManagerAssistantData,
} from '../services/manager-assistant.service';

const REF_DATE = new Date('2026-12-30T12:00:00Z');

describe('manager business assistant', () => {
  beforeEach(() => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('throws ManagerAssistantUnavailableError when mock mode is disabled', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(
      getManagerAssistantData({ gymId: 'mock-gym-a', referenceDate: REF_DATE })
    ).rejects.toBeInstanceOf(ManagerAssistantUnavailableError);
  });

  it('generates concise data-grounded insights scoped by branch', async () => {
    const data = await getManagerAssistantData({
      gymId: 'mock-gym-a',
      referenceDate: REF_DATE,
    });

    const allInsights = deriveBusinessInsights(data.dataset, 'all');
    expect(allInsights.length).toBeGreaterThanOrEqual(2);
    expect(allInsights.length).toBeLessThanOrEqual(4);
    for (const insight of allInsights) {
      expect(insight.observation.length).toBeGreaterThan(10);
      expect(insight.whyItMatters.length).toBeGreaterThan(10);
      expect(insight.recommendedAction.length).toBeGreaterThan(10);
    }

    const singleBranchId = data.branches[0].id;
    const singleInsights = deriveBusinessInsights(data.dataset, singleBranchId);
    expect(singleInsights.length).toBeGreaterThanOrEqual(2);
    expect(singleInsights.every((insight) => insight.branchId === singleBranchId)).toBe(true);

    const focusedRevenue = deriveBusinessInsights(data.dataset, 'all', 'revenue');
    expect(focusedRevenue.every((insight) => insight.simulationKind === 'plan_pricing')).toBe(true);
    const focusedTrainers = deriveBusinessInsights(data.dataset, singleBranchId, 'trainers');
    expect(
      focusedTrainers.every(
        (insight) =>
          insight.branchId === singleBranchId && insight.simulationKind === 'trainer_rebalance'
      )
    ).toBe(true);
  });

  it('builds read-only simulation scenarios without mutating dataset records', async () => {
    const data = await getManagerAssistantData({
      gymId: 'mock-gym-a',
      referenceDate: REF_DATE,
    });
    const beforeSnapshot = JSON.stringify(data.dataset);
    const insights = deriveBusinessInsights(data.dataset, 'all');

    for (const insight of insights) {
      const scenario = buildSimulationScenario(data.dataset, insight);
      expect(scenario.currentMetrics.length).toBeGreaterThan(0);
      expect(scenario.projectedMetrics.length).toBeGreaterThan(0);
      expect(scenario.disclaimer.toLowerCase()).toContain('estimate');
      expect(scenario.disclaimer.toLowerCase()).toContain('no gym records');
    }

    expect(JSON.stringify(data.dataset)).toBe(beforeSnapshot);
  });

  it('answers common manager questions from data and declines out-of-scope requests honestly', async () => {
    const data = await getManagerAssistantData({
      gymId: 'mock-gym-a',
      referenceDate: REF_DATE,
    });

    const best = answerAssistantQuestion(data.dataset, 'all', 'Which branch is performing best?');
    expect(best.answer).toContain('Bole Main Branch');

    const revenue = answerAssistantQuestion(
      data.dataset,
      'all',
      'Why has revenue decreased this month?'
    );
    expect(revenue.answer).toContain('ETB');

    const renewals = answerAssistantQuestion(
      data.dataset,
      'all',
      'What actions could improve membership renewals?'
    );
    expect(renewals.answer).toContain('expired');

    const unknown = answerAssistantQuestion(
      data.dataset,
      'all',
      'Tell me the private medical notes for Abel.'
    );
    expect(unknown.answer.toLowerCase()).toContain('do not have access');
  });
});
