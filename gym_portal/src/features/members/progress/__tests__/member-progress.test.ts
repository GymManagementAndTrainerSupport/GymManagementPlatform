import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { computeMemberProgressData } from '../lib/progress-calculations';
import { resetMockMemberProgressStore } from '../mocks/member-measurements.mock';
import {
  buildMemberProgressPageData,
  getMemberProgressPageData,
  MemberProgressUnavailableError,
  recordMemberMeasurement,
} from '../services/member-progress.service';

const REF_DATE = new Date('2026-12-25T12:00:00.000Z');

beforeEach(() => {
  resetMockMemberProgressStore();
});

afterEach(() => {
  vi.unstubAllEnvs();
  resetMockMemberProgressStore();
});

describe('Member Portal — My Progress calculations and service', () => {
  it('enforces member & active gym isolation when building page data', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
    const data = await getMemberProgressPageData(
      {
        memberId: 'demo-user-member',
        memberName: 'Mekdes Member',
        gymId: 'mock-gym-a',
      },
      REF_DATE
    );

    expect(data.measurements.every((m) => m.memberId === 'demo-user-member')).toBe(true);
    expect(data.workoutLogs.every((l) => l.memberId === 'demo-user-member')).toBe(true);
    expect(data.attendance.every((a) => a.memberId === 'demo-user-member')).toBe(true);
    expect(data.measurements.some((m) => m.id === 'mmeas-other')).toBe(false);

    const emptyForOtherGym = buildMemberProgressPageData(
      {
        memberId: 'demo-user-member',
        memberName: 'Mekdes Member',
        gymId: 'mock-gym-b',
        gymName: 'Other Gym',
        activePlanTitle: null,
        initialRange: '30d',
        measurements: data.measurements,
        workoutLogs: data.workoutLogs,
        attendance: data.attendance,
        source: 'mock',
      },
      REF_DATE
    );
    expect(emptyForOtherGym.measurements).toHaveLength(0);
    expect(emptyForOtherGym.workoutLogs).toHaveLength(0);
    expect(emptyForOtherGym.attendance).toHaveLength(0);
  });

  it('derives overview metrics, deltas, and time-range windows strictly from underlying records', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
    const data = await getMemberProgressPageData({ range: '30d' }, REF_DATE);

    const view30 = computeMemberProgressData(
      {
        measurements: data.measurements,
        workoutLogs: data.workoutLogs,
        attendance: data.attendance,
        range: '30d',
      },
      REF_DATE
    );

    expect(view30.overview.completedWorkouts).toBe(8);
    expect(view30.overview.scheduledWorkouts).toBe(11);
    expect(view30.overview.completionRatePercent).toBe(73);
    expect(view30.overview.checkInsCount).toBe(11);
    expect(view30.overview.attendanceRatePercent).toBe(79);
    expect(view30.overview.latestWeightKg).toBe(64.2);
    expect(view30.overview.weightDeltaKg).toBe(-1.3);
    expect(view30.measurementsNewestFirst).toHaveLength(3);

    const viewAll = computeMemberProgressData(
      {
        measurements: data.measurements,
        workoutLogs: data.workoutLogs,
        attendance: data.attendance,
        range: 'all',
      },
      REF_DATE
    );

    expect(viewAll.measurementsNewestFirst).toHaveLength(6);
    expect(viewAll.overview.weightDeltaKg).toBe(-3.2);
    expect(viewAll.overview.completedWorkouts).toBe(13);
    expect(view30.weeklyConsistency.length).toBeGreaterThanOrEqual(2);
    expect(view30.weeklyConsistency[0]?.weekLabel).toMatch(/–/);
  });

  it('flags sparse metrics and single-session exercises cleanly instead of inventing trends', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
    const data = await getMemberProgressPageData({ range: '30d' }, REF_DATE);
    const view30 = computeMemberProgressData(
      {
        measurements: data.measurements,
        workoutLogs: data.workoutLogs,
        attendance: data.attendance,
        range: '30d',
      },
      REF_DATE
    );

    const singleArmRow = view30.exerciseSeries.find(
      (s) => s.exerciseName === 'Single-Arm Row'
    );
    expect(singleArmRow).toBeDefined();
    expect(singleArmRow?.sessionCount).toBe(1);
    expect(singleArmRow?.deltaValue).toBeNull();

    const gobletSquat = view30.exerciseSeries.find(
      (s) => s.exerciseName === 'Goblet Squat'
    );
    expect(gobletSquat).toBeDefined();
    expect(gobletSquat?.sessionCount).toBe(3);
    expect(gobletSquat?.deltaValue).toBe(2); // 26 -> 28 kg inside 30d window
  });

  it('validates and persists self-recorded body measurements (FR-PRG-01/02)', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
    const emptyErr = await recordMemberMeasurement(
      { memberId: 'demo-user-member', memberName: 'Mekdes Member', gymId: 'mock-gym-a' },
      { recordedDate: '2026-12-25' },
      REF_DATE
    );
    expect(emptyErr.ok).toBe(false);

    const invalidWeight = await recordMemberMeasurement(
      { memberId: 'demo-user-member', memberName: 'Mekdes Member', gymId: 'mock-gym-a' },
      { recordedDate: '2026-12-25', weightKg: 999 },
      REF_DATE
    );
    expect(invalidWeight.ok).toBe(false);

    const saved = await recordMemberMeasurement(
      { memberId: 'demo-user-member', memberName: 'Mekdes Member', gymId: 'mock-gym-a' },
      {
        recordedDate: '2026-12-25',
        weightKg: 63.8,
        waistCm: 71.5,
        notes: 'Morning weigh-in',
      },
      REF_DATE
    );
    expect(saved.ok).toBe(true);
    if (saved.ok) {
      expect(saved.record.recordedByRole).toBe('MEMBER');
      expect(saved.record.weightKg).toBe(63.8);
    }

    const updated = await getMemberProgressPageData(undefined, REF_DATE);
    expect(updated.measurements[0]?.weightKg).toBe(63.8);
  });

  it('throws MemberProgressUnavailableError when mock data is disabled', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(getMemberProgressPageData()).rejects.toBeInstanceOf(
      MemberProgressUnavailableError
    );
  });
});
