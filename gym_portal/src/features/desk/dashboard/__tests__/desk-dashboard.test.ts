import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  computeDeskDashboardStats,
  DeskDashboardUnavailableError,
  getDeskDashboardData,
} from '../services/desk-dashboard.service';
import type { DeskDashboardDataset } from '../types/desk-dashboard.types';

const fixedNow = new Date('2026-12-28T10:00:00.000Z');

describe('receptionist dashboard service', () => {
  beforeEach(() => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('computes the four receptionist stats accurately from underlying branch records', () => {
    const dataset: DeskDashboardDataset = {
      receptionist: {
        id: 'desk-1',
        fullName: 'Hana Receptionist',
        gymId: 'mock-gym-a',
        gymName: 'Sample Gym A',
        branchName: 'Bole Main Branch',
      },
      checkIns: [
        {
          id: 'c1',
          gymId: 'mock-gym-a',
          branchName: 'Bole Main Branch',
          memberId: 'm1',
          checkedInAt: '2026-12-28T07:00:00.000Z',
          status: 'ACCEPTED',
        },
        {
          id: 'c2',
          gymId: 'mock-gym-a',
          branchName: 'Bole Main Branch',
          memberId: 'm2',
          checkedInAt: '2026-12-28T08:15:00.000Z',
          status: 'ACCEPTED',
        },
        {
          id: 'c-denied',
          gymId: 'mock-gym-a',
          branchName: 'Bole Main Branch',
          memberId: 'm3',
          checkedInAt: '2026-12-28T09:00:00.000Z',
          status: 'DENIED',
        },
        {
          id: 'c-yesterday',
          gymId: 'mock-gym-a',
          branchName: 'Bole Main Branch',
          memberId: 'm1',
          checkedInAt: '2026-12-27T09:00:00.000Z',
          status: 'ACCEPTED',
        },
        {
          id: 'c-other-gym',
          gymId: 'mock-gym-b',
          branchName: 'Piassa Branch',
          memberId: 'm9',
          checkedInAt: '2026-12-28T08:30:00.000Z',
          status: 'ACCEPTED',
        },
      ],
      memberships: [
        { id: 'ms1', gymId: 'mock-gym-a', memberId: 'm1', status: 'ACTIVE' },
        { id: 'ms2', gymId: 'mock-gym-a', memberId: 'm2', status: 'ACTIVE' },
        { id: 'ms3', gymId: 'mock-gym-a', memberId: 'm3', status: 'PENDING' },
        { id: 'ms4', gymId: 'mock-gym-a', memberId: 'm4', status: 'EXPIRED' },
        { id: 'ms5', gymId: 'mock-gym-a', memberId: 'm5', status: 'CANCELLED' },
        { id: 'ms6', gymId: 'mock-gym-b', memberId: 'm9', status: 'ACTIVE' },
      ],
      appointments: [
        {
          id: 'a1',
          gymId: 'mock-gym-a',
          branchName: 'Bole Main Branch',
          startsAt: '2026-12-28T11:00:00.000Z',
          status: 'CONFIRMED',
        },
        {
          id: 'a2',
          gymId: 'mock-gym-a',
          branchName: 'Bole Main Branch',
          startsAt: '2026-12-28T13:00:00.000Z',
          status: 'PENDING',
        },
        {
          id: 'a-cancelled',
          gymId: 'mock-gym-a',
          branchName: 'Bole Main Branch',
          startsAt: '2026-12-28T15:00:00.000Z',
          status: 'CANCELLED',
        },
        {
          id: 'a-tomorrow',
          gymId: 'mock-gym-a',
          branchName: 'Bole Main Branch',
          startsAt: '2026-12-29T10:00:00.000Z',
          status: 'CONFIRMED',
        },
      ],
    };

    expect(computeDeskDashboardStats(dataset, fixedNow)).toEqual({
      todaysCheckInsCount: 2,
      activeMembersCount: 2,
      todaysAppointmentsCount: 2,
      pendingMembershipsCount: 1,
    });
  });

  it('scopes mock dashboard statistics per gym', async () => {
    const gymA = await getDeskDashboardData({
      gymId: 'mock-gym-a',
      referenceDate: fixedNow,
    });
    const gymB = await getDeskDashboardData({
      gymId: 'mock-gym-b',
      referenceDate: fixedNow,
    });

    expect(gymA.source).toBe('mock');
    expect(gymA.stats).toEqual({
      todaysCheckInsCount: 18,
      activeMembersCount: 42,
      todaysAppointmentsCount: 6,
      pendingMembershipsCount: 4,
    });
    expect(gymB.stats).toEqual({
      todaysCheckInsCount: 2,
      activeMembersCount: 3,
      todaysAppointmentsCount: 1,
      pendingMembershipsCount: 1,
    });
  });

  it('throws DeskDashboardUnavailableError when mock mode is disabled', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(
      getDeskDashboardData({ gymId: 'mock-gym-a', referenceDate: fixedNow })
    ).rejects.toBeInstanceOf(DeskDashboardUnavailableError);
  });
});
