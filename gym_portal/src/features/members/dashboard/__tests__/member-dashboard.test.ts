import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMockMemberDashboardDataset } from '../mocks/member-dashboard.mock';
import {
  buildMemberDashboardData,
  getMemberDashboardData,
  MemberDashboardUnavailableError,
} from '../services/member-dashboard.service';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('member dashboard service', () => {
  it('derives membership days remaining, chronological next appointment, and progress percentages from dataset records', () => {
    const referenceDate = new Date('2026-12-25T09:00:00Z');
    const dataset = createMockMemberDashboardDataset({ referenceDate });
    const data = buildMemberDashboardData(dataset, 'mock', referenceDate);

    expect(data.member.id).toBe('demo-user-member');
    expect(data.membership?.daysRemaining).toBe(22);
    expect(data.activeWorkoutPlan?.completionPercent).toBe(67);
    expect(data.nextAppointment?.id).toBe('mapt-1');
    expect(data.recentProgress?.workoutCompletionPercent).toBe(73);
    expect(data.recentProgress?.visitGoalPercent).toBe(79);
  });

  it('strictly filters out records belonging to another member or gym', () => {
    const referenceDate = new Date('2026-12-25T09:00:00Z');
    const dataset = createMockMemberDashboardDataset({ referenceDate });

    const data = buildMemberDashboardData(
      {
        ...dataset,
        membership: dataset.membership ? { ...dataset.membership, memberId: 'other-member' } : null,
        activeWorkoutPlan: dataset.activeWorkoutPlan
          ? { ...dataset.activeWorkoutPlan, gymId: 'other-gym' }
          : null,
        upcomingAppointments: dataset.upcomingAppointments.map((apt) => ({
          ...apt,
          memberId: 'other-member',
        })),
        recentProgress: dataset.recentProgress
          ? { ...dataset.recentProgress, gymId: 'other-gym' }
          : null,
      },
      'mock',
      referenceDate
    );

    expect(data.membership).toBeNull();
    expect(data.activeWorkoutPlan).toBeNull();
    expect(data.nextAppointment).toBeNull();
    expect(data.recentProgress).toBeNull();
  });

  it('handles empty records cleanly and picks earliest upcoming appointment when out of order', () => {
    const referenceDate = new Date('2026-12-25T09:00:00Z');
    const dataset = createMockMemberDashboardDataset({ referenceDate });

    const data = buildMemberDashboardData(
      {
        ...dataset,
        membership: null,
        activeWorkoutPlan: null,
        upcomingAppointments: [...dataset.upcomingAppointments].reverse(),
        recentProgress: null,
      },
      'mock',
      referenceDate
    );

    expect(data.membership).toBeNull();
    expect(data.activeWorkoutPlan).toBeNull();
    expect(data.nextAppointment?.id).toBe('mapt-1');
    expect(data.recentProgress).toBeNull();
  });

  it('throws explicit unavailable error instead of falling back to mock data when USE_MOCK_DATA is false', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(getMemberDashboardData({ memberId: 'demo-user-member' })).rejects.toBeInstanceOf(
      MemberDashboardUnavailableError
    );

    vi.stubEnv('USE_MOCK_DATA', 'true');
    const loaded = await getMemberDashboardData({
      memberId: 'mem-custom',
      memberName: 'Abebe Bikila',
      gymId: 'gym-1',
      gymName: 'Peak Gym',
    });
    expect(loaded.source).toBe('mock');
    expect(loaded.member.fullName).toBe('Abebe Bikila');
    expect(loaded.membership?.memberId).toBe('mem-custom');
  });
});
