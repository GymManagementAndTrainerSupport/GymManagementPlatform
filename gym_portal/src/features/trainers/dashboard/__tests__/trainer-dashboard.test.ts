import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMockTrainerDashboardDataset } from '../mocks/trainer-dashboard.mock';
import {
  buildTrainerDashboardData,
  DEFAULT_ATTENTION_THRESHOLDS,
  deriveMembersRequiringAttention,
  getTrainerDashboardData,
  TrainerDashboardUnavailableError,
} from '../services/trainer-dashboard.service';

describe('trainer dashboard service', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('derives all overview statistics strictly from the underlying mock records', () => {
    const dataset = createMockTrainerDashboardDataset({
      referenceDate: new Date('2026-12-20T09:00:00Z'),
    });
    const data = buildTrainerDashboardData(
      dataset,
      'mock',
      DEFAULT_ATTENTION_THRESHOLDS,
      new Date('2026-12-20T09:00:00Z')
    );

    expect(data.stats.assignedMembersCount).toBe(dataset.assignedMembers.length);
    expect(data.stats.todaysAppointmentsCount).toBe(5);
    expect(data.stats.upcomingAppointmentsTodayCount).toBe(3);
    expect(data.stats.nextAppointmentTime).toBe('10:30');
    expect(data.stats.pendingPlanReviewsCount).toBe(dataset.pendingPlanReviews.length);
    expect(data.stats.openFollowUpsCount).toBe(4);
    expect(data.stats.overdueFollowUpsCount).toBe(2);

    // Chronological order check
    const times = data.todaysSchedule.map((apt) => apt.startTime);
    expect(times).toEqual(['07:30', '09:00', '10:30', '14:00', '16:30']);
  });

  it('flags assigned members matching SRS FR-RPT-12 attention thresholds only', () => {
    const dataset = createMockTrainerDashboardDataset();
    const attention = deriveMembersRequiringAttention(dataset.assignedMembers);

    const byId = new Map(attention.map((entry) => [entry.memberId, entry]));

    // Ruth: 15d inactive + 6d to expiry + 4 missed sessions -> all 3 reasons
    expect(byId.get('mem-105')?.reasons.map((r) => r.kind)).toEqual([
      'INACTIVE_CHECK_IN',
      'EXPIRING_MEMBERSHIP',
      'MISSED_SESSIONS',
    ]);
    // Dawit: 4d to expiry only
    expect(byId.get('mem-102')?.reasons.map((r) => r.kind)).toEqual(['EXPIRING_MEMBERSHIP']);
    // Hanna: 17d inactive only
    expect(byId.get('mem-103')?.reasons.map((r) => r.kind)).toEqual(['INACTIVE_CHECK_IN']);
    // Biniyam: 3 consecutive missed sessions only
    expect(byId.get('mem-104')?.reasons.map((r) => r.kind)).toEqual(['MISSED_SESSIONS']);
    // Selamawit: active, recent check-in, 0 missed -> not flagged
    expect(byId.has('mem-101')).toBe(false);
  });

  it('enforces trainer and gym scoping when building dashboard data', () => {
    const dataset = createMockTrainerDashboardDataset({
      trainerId: 'trainer-1',
      gymId: 'gym-1',
    });

    // Inject foreign-gym and other-trainer records to confirm scoping filters them out.
    dataset.assignedMembers.push({
      ...dataset.assignedMembers[0],
      id: 'mem-foreign-trainer',
      trainerId: 'other-trainer',
    });
    dataset.assignedMembers.push({
      ...dataset.assignedMembers[0],
      id: 'mem-foreign-gym',
      gymId: 'other-gym',
    });
    dataset.pendingPlanReviews.push({
      ...dataset.pendingPlanReviews[0],
      id: 'draft-foreign',
      trainerId: 'other-trainer',
    });

    const data = buildTrainerDashboardData(dataset, 'mock');
    expect(data.stats.assignedMembersCount).toBe(8);
    expect(data.stats.pendingPlanReviewsCount).toBe(3);
  });

  it('loads mock data when mock mode is enabled and throws unavailable error when disabled', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
    const mockResult = await getTrainerDashboardData({
      trainerId: 'demo-user-trainer',
      trainerName: 'Yonas Trainer',
      gymId: 'mock-gym-a',
      gymName: 'Sample Gym A',
    });
    expect(mockResult.source).toBe('mock');
    expect(mockResult.trainer.fullName).toBe('Yonas Trainer');

    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(getTrainerDashboardData()).rejects.toBeInstanceOf(
      TrainerDashboardUnavailableError
    );
  });
});
