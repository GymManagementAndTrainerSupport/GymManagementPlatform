import { beforeAll, describe, expect, it, vi } from 'vitest';
import {
  AiProgressInsightsUnavailableError,
  generateDemoProgressInsights,
} from '../services/ai-progress-insights.service';

const ctx = { trainerId: 'demo-user-trainer', gymId: 'mock-gym-a' };
const fixedNow = new Date('2026-12-24T12:00:00Z');

describe('AI progress insights demo service', () => {
  beforeAll(() => vi.stubEnv('USE_MOCK_DATA', 'true'));

  it('produces at most 4 concise, prioritized insights for clear progress without raw stat dumps', async () => {
    const res = await generateDemoProgressInsights(ctx, 'mem-101', '30d', {
      simulateDelayMs: 0,
      referenceDate: fixedNow,
    });
    expect(res.ok).toBe(true);
    if (!res.ok || res.status !== 'ready') return;

    expect(res.report.isDemo).toBe(true);
    expect(res.report.insights.length).toBeGreaterThanOrEqual(2);
    expect(res.report.insights.length).toBeLessThanOrEqual(4);
    expect(res.report.insights.some((i) => i.priority === 'POSITIVE')).toBe(true);
    expect(res.report.insights.every((i) => !i.isPlateau)).toBe(true);
  });

  it('flags a possible plateau only across 3+ multi-week stable records', async () => {
    const res = await generateDemoProgressInsights(ctx, 'mem-102', '30d', {
      simulateDelayMs: 0,
      referenceDate: fixedNow,
    });
    expect(res.ok).toBe(true);
    if (!res.ok || res.status !== 'ready') return;

    const plateau = res.report.insights.find((i) => i.isPlateau);
    expect(plateau).toBeTruthy();
    expect(plateau?.priority).toBe('ATTENTION');
    expect(plateau?.actionOrQuestion).toBeTruthy();
    expect(res.report.insights.length).toBeLessThanOrEqual(4);
  });

  it('highlights declining consistency and missing measurement baseline concisely', async () => {
    const res = await generateDemoProgressInsights(ctx, 'mem-105', '30d', {
      simulateDelayMs: 0,
      referenceDate: fixedNow,
    });
    expect(res.ok).toBe(true);
    if (!res.ok || res.status !== 'ready') return;

    expect(res.report.insights.some((i) => i.priority === 'ATTENTION')).toBe(true);
    expect(res.report.insights.some((i) => i.id === 'insight-measurement-baseline')).toBe(true);
    expect(res.report.insights.length).toBeLessThanOrEqual(4);
  });

  it('returns insufficient_data without inventing insights when records are scarce', async () => {
    const res = await generateDemoProgressInsights(ctx, 'mem-104', '30d', {
      simulateDelayMs: 0,
      referenceDate: fixedNow,
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.status).toBe('insufficient_data');
  });

  it('enforces assigned-member scope and throws explicitly when mock data is disabled', async () => {
    const foreign = await generateDemoProgressInsights(ctx, 'mem-901', '30d', {
      simulateDelayMs: 0,
      referenceDate: fixedNow,
    });
    expect(foreign).toEqual({
      ok: false,
      code: 'NOT_ASSIGNED',
      message: 'This member is not assigned to you.',
    });

    await expect(
      generateDemoProgressInsights(ctx, 'mem-101', '30d', {
        simulateDelayMs: 0,
        simulateError: true,
        referenceDate: fixedNow,
      })
    ).rejects.toThrow(AiProgressInsightsUnavailableError);

    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(
      generateDemoProgressInsights(ctx, 'mem-101', '30d', { simulateDelayMs: 0 })
    ).rejects.toThrow(AiProgressInsightsUnavailableError);
    vi.stubEnv('USE_MOCK_DATA', 'true');
  });
});
