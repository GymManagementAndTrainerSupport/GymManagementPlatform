import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ManagerDashboardUnavailableError,
  computeManagerDashboardStats,
  getManagerDashboardData,
} from '../services/manager-dashboard.service';
import type { ManagerDashboardDataset } from '../types/manager-dashboard.types';

const fixedNow = new Date('2026-12-30T12:00:00.000Z');

describe('manager dashboard service', () => {
  beforeEach(() => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('computes the four manager metrics scoped strictly to the current gym', () => {
    const dataset: ManagerDashboardDataset = {
      manager: {
        id: 'mgr-1',
        fullName: 'Sara Manager',
        gymId: 'mock-gym-a',
        gymName: 'Sample Gym A',
      },
      members: [
        { id: 'm1', gymId: 'mock-gym-a', status: 'ACTIVE' },
        { id: 'm2', gymId: 'mock-gym-a', status: 'ACTIVE' },
        { id: 'm3', gymId: 'mock-gym-a', status: 'INACTIVE' },
        { id: 'm-other', gymId: 'mock-gym-b', status: 'ACTIVE' },
      ],
      memberships: [
        { id: 'ms1', gymId: 'mock-gym-a', memberId: 'm1', status: 'ACTIVE' },
        { id: 'ms2', gymId: 'mock-gym-a', memberId: 'm2', status: 'ACTIVE' },
        { id: 'ms3', gymId: 'mock-gym-a', memberId: 'm3', status: 'PENDING' },
        { id: 'ms4', gymId: 'mock-gym-a', memberId: 'm4', status: 'EXPIRED' },
        { id: 'ms5', gymId: 'mock-gym-a', memberId: 'm5', status: 'CANCELLED' },
        { id: 'ms-other', gymId: 'mock-gym-b', memberId: 'm-other', status: 'ACTIVE' },
      ],
      trainers: [
        { id: 't1', gymId: 'mock-gym-a', status: 'ACTIVE' },
        { id: 't2', gymId: 'mock-gym-a', status: 'ACTIVE' },
        { id: 't-inactive', gymId: 'mock-gym-a', status: 'INACTIVE' },
        { id: 't-other', gymId: 'mock-gym-b', status: 'ACTIVE' },
      ],
      appointments: [
        {
          id: 'a1',
          gymId: 'mock-gym-a',
          startsAt: '2026-12-30T08:00:00.000Z',
          status: 'CONFIRMED',
        },
        {
          id: 'a2',
          gymId: 'mock-gym-a',
          startsAt: '2026-12-30T10:30:00.000Z',
          status: 'PENDING',
        },
        {
          id: 'a3',
          gymId: 'mock-gym-a',
          startsAt: '2026-12-30T14:00:00.000Z',
          status: 'COMPLETED',
        },
        {
          id: 'a-cancelled',
          gymId: 'mock-gym-a',
          startsAt: '2026-12-30T15:00:00.000Z',
          status: 'CANCELLED',
        },
        {
          id: 'a-declined',
          gymId: 'mock-gym-a',
          startsAt: '2026-12-30T16:00:00.000Z',
          status: 'DECLINED',
        },
        {
          id: 'a-tomorrow',
          gymId: 'mock-gym-a',
          startsAt: '2026-12-31T09:00:00.000Z',
          status: 'CONFIRMED',
        },
        {
          id: 'a-other-gym',
          gymId: 'mock-gym-b',
          startsAt: '2026-12-30T11:00:00.000Z',
          status: 'CONFIRMED',
        },
      ],
    };

    const stats = computeManagerDashboardStats(dataset, fixedNow);
    expect(stats).toEqual({
      totalMembersCount: 3,
      activeMembershipsCount: 2,
      totalTrainersCount: 2,
      todaysAppointmentsCount: 3,
    });
  });

  it('returns gym-scoped mock dashboard data for both mock gyms', async () => {
    const primary = await getManagerDashboardData({
      managerId: 'demo-user-manager',
      managerName: 'Sara Manager',
      gymId: 'mock-gym-a',
      gymName: 'Sample Gym A',
      referenceDate: fixedNow,
    });

    expect(primary.source).toBe('mock');
    expect(primary.manager.gymId).toBe('mock-gym-a');
    expect(primary.stats).toEqual({
      totalMembersCount: 248,
      activeMembershipsCount: 196,
      totalTrainersCount: 14,
      todaysAppointmentsCount: 12,
    });

    const secondary = await getManagerDashboardData({
      gymId: 'mock-gym-b',
      referenceDate: fixedNow,
    });

    expect(secondary.manager.gymId).toBe('mock-gym-b');
    expect(secondary.stats).toEqual({
      totalMembersCount: 12,
      activeMembershipsCount: 9,
      totalTrainersCount: 3,
      todaysAppointmentsCount: 2,
    });
  });

  it('throws ManagerDashboardUnavailableError when mock data mode is disabled', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(getManagerDashboardData({ referenceDate: fixedNow })).rejects.toThrow(
      ManagerDashboardUnavailableError
    );
  });
});
