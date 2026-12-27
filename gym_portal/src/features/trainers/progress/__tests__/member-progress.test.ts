import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  computeMeasurementDeltas,
  computeProgressOverview,
  formatDelta,
} from '../lib/progress-metrics';
import { resetMockTrainerProgressStore } from '../mocks/member-progress.mock';
import {
  correctTrainerMemberMeasurement,
  getAssignedProgressMembers,
  getMemberProgressDetail,
  recordTrainerMemberMeasurement,
} from '../services/member-progress.service';

const ctx = { trainerId: 'demo-user-trainer', gymId: 'mock-gym-a' };
const fixedNow = new Date('2026-12-24T12:00:00Z');

describe('member progress metrics & service (sample data)', () => {
  beforeAll(() => vi.stubEnv('USE_MOCK_DATA', 'true'));
  afterEach(() => resetMockTrainerProgressStore());

  it('lists only members assigned to the trainer and enriches goal + active workout plan', async () => {
    const { members } = await getAssignedProgressMembers(ctx);
    expect(members.length).toBeGreaterThan(0);
    expect(members.map((m) => m.id)).not.toContain('mem-901');
    expect(members.map((m) => m.id)).not.toContain('mem-902');

    const selamawit = members.find((m) => m.id === 'mem-101');
    expect(selamawit?.fitnessGoal).toBe('Build strength');
    expect(selamawit?.activePlanTitle).toBe('Upper/Lower Strength Split');
  });

  it('rejects unassigned members and filters progress by time range accurately', async () => {
    const foreign = await getMemberProgressDetail(ctx, 'mem-901', 'all', fixedNow);
    expect(foreign).toBeNull();

    // mem-103 has records older than 30 days (34-72 days ago)
    const last30 = await getMemberProgressDetail(ctx, 'mem-103', '30d', fixedNow);
    expect(last30?.measurements).toHaveLength(0);
    expect(last30?.workoutLogs).toHaveLength(0);

    const last90 = await getMemberProgressDetail(ctx, 'mem-103', '90d', fixedNow);
    expect(last90?.measurements).toHaveLength(2);
    expect(last90?.workoutLogs).toHaveLength(2);
    expect(last90?.overview.measurementDeltas.weightKg).toBe(-0.8);
    expect(last90?.overview.completionRatePercent).toBe(50);
    expect(last90?.aiInsightsAvailable).toBe(false);
  });

  it('handles members with no recorded progress or single measurements without fabricating metrics', async () => {
    const biniyam = await getMemberProgressDetail(ctx, 'mem-104', 'all', fixedNow);
    expect(biniyam?.measurements).toHaveLength(0);
    expect(biniyam?.workoutLogs).toHaveLength(0);
    expect(biniyam?.overview.completionRatePercent).toBeNull();
    expect(biniyam?.overview.sessionsPerWeek).toBeNull();
    expect(biniyam?.overview.latestWeightKg).toBeNull();

    const ruth = await getMemberProgressDetail(ctx, 'mem-105', 'all', fixedNow);
    expect(ruth?.measurements).toHaveLength(1);
    expect(computeMeasurementDeltas(ruth?.measurements ?? [])).toEqual({
      weightKg: null,
      bodyFatPercent: null,
      waistCm: null,
    });
  });

  it('formats measurement deltas cleanly', () => {
    expect(formatDelta(-1.6, 'kg')).toBe('-1.6 kg');
    expect(formatDelta(1.2, 'kg')).toBe('+1.2 kg');
    expect(formatDelta(0, 'cm')).toBe('0 cm');
    expect(formatDelta(null, 'kg')).toBeNull();

    const emptyOverview = computeProgressOverview([], [], '30d', fixedNow);
    expect(emptyOverview.completionRatePercent).toBeNull();
    expect(emptyOverview.sessionsPerWeek).toBeNull();
  });

  it('throws instead of silently falling back to mock data when mock data is disabled', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(getAssignedProgressMembers(ctx)).rejects.toThrow(
      /not connected to a live backend API/i
    );
    await expect(getMemberProgressDetail(ctx, 'mem-101', '30d', fixedNow)).rejects.toThrow(
      /not connected to a live backend API/i
    );
    vi.stubEnv('USE_MOCK_DATA', 'true');
  });

  it('lets a trainer add and correct measurements while preserving historical audit entries (FR-PRG-01/07)', async () => {
    // Rejects recording for an unassigned member
    const forbidden = await recordTrainerMemberMeasurement(
      ctx,
      'mem-901',
      { recordedDate: '2026-12-24', weightKg: 70 },
      '30d',
      fixedNow
    );
    expect(forbidden.ok).toBe(false);

    // Records new measurement for assigned member mem-101
    const added = await recordTrainerMemberMeasurement(
      ctx,
      'mem-101',
      { recordedDate: '2026-12-24', weightKg: 63.9, bodyFatPercent: 22.5, notes: 'Morning check' },
      '30d',
      fixedNow
    );
    expect(added.ok).toBe(true);
    if (!added.ok) return;
    expect(added.detail.overview.latestWeightKg).toBe(63.9);

    // Corrects the newly added measurement while keeping the old record superseded in history
    const corrected = await correctTrainerMemberMeasurement(
      ctx,
      'mem-101',
      added.record.id,
      {
        recordedDate: '2026-12-24',
        weightKg: 64.1,
        bodyFatPercent: 22.6,
        notes: 'Corrected scale',
      },
      '30d',
      fixedNow
    );
    expect(corrected.ok).toBe(true);
    if (!corrected.ok) return;

    expect(corrected.detail.overview.latestWeightKg).toBe(64.1);
    const oldRow = corrected.detail.measurements.find((m) => m.id === added.record.id);
    expect(oldRow?.supersededById).toBe(corrected.record.id);
    expect(corrected.record.correctedFromId).toBe(added.record.id);
  });
});
