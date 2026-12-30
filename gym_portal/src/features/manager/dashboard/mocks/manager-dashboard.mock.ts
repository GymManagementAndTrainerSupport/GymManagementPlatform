// Development mock data for the Manager Dashboard while backend APIs are not yet implemented.
// Consumed only via manager-dashboard.service.ts (never imported directly by UI components).
import type { ManagerDashboardDataset } from '../types/manager-dashboard.types';

function isoAtHour(baseDate: Date, dayOffset: number, hourUtc: number, minute = 0): string {
  const copy = new Date(baseDate);
  copy.setUTCDate(copy.getUTCDate() + dayOffset);
  copy.setUTCHours(hourUtc, minute, 0, 0);
  return copy.toISOString();
}

export function createMockManagerDashboardDataset(
  options: {
    managerId?: string;
    managerName?: string;
    gymId?: string;
    gymName?: string;
    referenceDate?: Date;
  } = {}
): ManagerDashboardDataset {
  const now = options.referenceDate ?? new Date();
  const managerId = options.managerId ?? 'demo-user-manager';
  const managerName = options.managerName ?? 'Sara Manager';
  const gymId = options.gymId ?? 'mock-gym-a';
  const isSecondaryGym = gymId === 'mock-gym-b';
  const gymName = options.gymName ?? (isSecondaryGym ? 'Sample Gym B' : 'Sample Gym A');

  if (isSecondaryGym) {
    return {
      manager: { id: managerId, fullName: managerName, gymId, gymName },
      members: Array.from({ length: 12 }, (_, idx) => ({
        id: `mgr-b-mem-${idx + 1}`,
        gymId,
        status: 'ACTIVE' as const,
      })),
      memberships: [
        ...Array.from({ length: 9 }, (_, idx) => ({
          id: `mgr-b-ms-active-${idx + 1}`,
          gymId,
          memberId: `mgr-b-mem-${idx + 1}`,
          status: 'ACTIVE' as const,
        })),
        { id: 'mgr-b-ms-pending-1', gymId, memberId: 'mgr-b-mem-10', status: 'PENDING' },
        { id: 'mgr-b-ms-expired-1', gymId, memberId: 'mgr-b-mem-11', status: 'EXPIRED' },
      ],
      trainers: Array.from({ length: 3 }, (_, idx) => ({
        id: `mgr-b-tr-${idx + 1}`,
        gymId,
        status: 'ACTIVE' as const,
      })),
      appointments: [
        {
          id: 'mgr-b-ap-1',
          gymId,
          startsAt: isoAtHour(now, 0, 9, 0),
          status: 'CONFIRMED',
        },
        {
          id: 'mgr-b-ap-2',
          gymId,
          startsAt: isoAtHour(now, 0, 14, 0),
          status: 'PENDING',
        },
        {
          id: 'mgr-b-ap-cancel',
          gymId,
          startsAt: isoAtHour(now, 0, 16, 0),
          status: 'CANCELLED',
        },
      ],
    };
  }

  // Primary mock gym (Sample Gym A) — includes cross-gym and excluded-status records
  // to verify strict gym scoping and count calculation rules.
  const members = [
    ...Array.from({ length: 248 }, (_, idx) => ({
      id: `mgr-a-mem-${idx + 1}`,
      gymId,
      status: 'ACTIVE' as const,
    })),
    // Different gym record — must NOT be counted
    { id: 'mgr-other-mem-1', gymId: 'mock-gym-b', status: 'ACTIVE' as const },
  ];

  const memberships = [
    ...Array.from({ length: 196 }, (_, idx) => ({
      id: `mgr-a-ms-active-${idx + 1}`,
      gymId,
      memberId: `mgr-a-mem-${idx + 1}`,
      status: 'ACTIVE' as const,
    })),
    ...Array.from({ length: 14 }, (_, idx) => ({
      id: `mgr-a-ms-pending-${idx + 1}`,
      gymId,
      memberId: `mgr-a-mem-${197 + idx}`,
      status: 'PENDING' as const,
    })),
    ...Array.from({ length: 28 }, (_, idx) => ({
      id: `mgr-a-ms-expired-${idx + 1}`,
      gymId,
      memberId: `mgr-a-mem-${211 + idx}`,
      status: 'EXPIRED' as const,
    })),
    ...Array.from({ length: 10 }, (_, idx) => ({
      id: `mgr-a-ms-cancelled-${idx + 1}`,
      gymId,
      memberId: `mgr-a-mem-${239 + idx}`,
      status: 'CANCELLED' as const,
    })),
    // Different gym record — must NOT be counted
    {
      id: 'mgr-other-ms-1',
      gymId: 'mock-gym-b',
      memberId: 'mgr-other-mem-1',
      status: 'ACTIVE' as const,
    },
  ];

  const trainers = [
    ...Array.from({ length: 14 }, (_, idx) => ({
      id: `mgr-a-tr-${idx + 1}`,
      gymId,
      status: 'ACTIVE' as const,
    })),
    // Inactive trainer and other-gym trainer — must NOT be counted
    { id: 'mgr-a-tr-inactive-1', gymId, status: 'INACTIVE' as const },
    { id: 'mgr-other-tr-1', gymId: 'mock-gym-b', status: 'ACTIVE' as const },
  ];

  const appointmentSlots = [
    { hour: 7, minute: 0, status: 'COMPLETED' as const },
    { hour: 8, minute: 30, status: 'COMPLETED' as const },
    { hour: 9, minute: 0, status: 'NO_SHOW' as const },
    { hour: 10, minute: 0, status: 'CONFIRMED' as const },
    { hour: 11, minute: 30, status: 'CONFIRMED' as const },
    { hour: 13, minute: 0, status: 'PENDING' as const },
    { hour: 14, minute: 30, status: 'CONFIRMED' as const },
    { hour: 15, minute: 30, status: 'PENDING' as const },
    { hour: 17, minute: 0, status: 'CONFIRMED' as const },
    { hour: 18, minute: 0, status: 'CONFIRMED' as const },
    { hour: 19, minute: 0, status: 'CONFIRMED' as const },
    { hour: 20, minute: 0, status: 'PENDING' as const },
  ];

  const appointments = [
    ...appointmentSlots.map((slot, idx) => ({
      id: `mgr-a-ap-today-${idx + 1}`,
      gymId,
      startsAt: isoAtHour(now, 0, slot.hour, slot.minute),
      status: slot.status,
    })),
    // Cancelled, declined, other-day, and other-gym appointments — must NOT be counted
    {
      id: 'mgr-a-ap-cancelled',
      gymId,
      startsAt: isoAtHour(now, 0, 12, 0),
      status: 'CANCELLED' as const,
    },
    {
      id: 'mgr-a-ap-declined',
      gymId,
      startsAt: isoAtHour(now, 0, 16, 0),
      status: 'DECLINED' as const,
    },
    {
      id: 'mgr-a-ap-tomorrow',
      gymId,
      startsAt: isoAtHour(now, 1, 10, 0),
      status: 'CONFIRMED' as const,
    },
    {
      id: 'mgr-other-ap-today',
      gymId: 'mock-gym-b',
      startsAt: isoAtHour(now, 0, 10, 0),
      status: 'CONFIRMED' as const,
    },
  ];

  return {
    manager: { id: managerId, fullName: managerName, gymId, gymName },
    members,
    memberships,
    trainers,
    appointments,
  };
}
