// ⚠️ DEVELOPMENT MOCK DATA — strictly for local development and demonstration while
// backend Receptionist Dashboard summary endpoints are not yet implemented in gym_services.
// Never imported directly by UI components; consumed only via desk-dashboard.service.ts.
import type { DeskDashboardDataset } from '../types/desk-dashboard.types';

function isoAtHour(baseDate: Date, dayOffset: number, hourUtc: number, minute = 0): string {
  const copy = new Date(baseDate);
  copy.setUTCDate(copy.getUTCDate() + dayOffset);
  copy.setUTCHours(hourUtc, minute, 0, 0);
  return copy.toISOString();
}

export function createMockDeskDashboardDataset(
  options: {
    receptionistId?: string;
    receptionistName?: string;
    gymId?: string;
    gymName?: string;
    referenceDate?: Date;
  } = {}
): DeskDashboardDataset {
  const now = options.referenceDate ?? new Date();
  const receptionistId = options.receptionistId ?? 'demo-user-receptionist';
  const receptionistName = options.receptionistName ?? 'Hana Receptionist';
  const gymId = options.gymId ?? 'mock-gym-a';
  const isSecondaryGym = gymId === 'mock-gym-b';
  const gymName = options.gymName ?? (isSecondaryGym ? 'Sample Gym B' : 'Sample Gym A');
  const branchName = isSecondaryGym ? 'Piassa Branch' : 'Bole Main Branch';

  if (isSecondaryGym) {
    return {
      receptionist: { id: receptionistId, fullName: receptionistName, gymId, gymName, branchName },
      checkIns: [
        {
          id: 'ci-b-1',
          gymId,
          branchName,
          memberId: 'mb-1',
          checkedInAt: isoAtHour(now, 0, 6, 30),
          status: 'ACCEPTED',
        },
        {
          id: 'ci-b-2',
          gymId,
          branchName,
          memberId: 'mb-2',
          checkedInAt: isoAtHour(now, 0, 7, 15),
          status: 'ACCEPTED',
        },
        {
          id: 'ci-b-3',
          gymId,
          branchName,
          memberId: 'mb-3',
          checkedInAt: isoAtHour(now, -1, 8, 0),
          status: 'ACCEPTED',
        },
      ],
      memberships: [
        { id: 'ms-b-1', gymId, memberId: 'mb-1', status: 'ACTIVE' },
        { id: 'ms-b-2', gymId, memberId: 'mb-2', status: 'ACTIVE' },
        { id: 'ms-b-3', gymId, memberId: 'mb-3', status: 'ACTIVE' },
        { id: 'ms-b-4', gymId, memberId: 'mb-4', status: 'PENDING' },
      ],
      appointments: [
        {
          id: 'ap-b-1',
          gymId,
          branchName,
          startsAt: isoAtHour(now, 0, 10, 0),
          status: 'CONFIRMED',
        },
      ],
    };
  }

  // Primary mock gym (Sample Gym A): realistic branch counts for front-desk verification
  const todayCheckInHours = [6, 6, 7, 7, 8, 8, 9, 9, 10, 11, 11, 12, 14, 15, 16, 17, 17, 18];
  const checkIns = [
    ...todayCheckInHours.map((hour, idx) => ({
      id: `ci-a-today-${idx + 1}`,
      gymId,
      branchName,
      memberId: `mem-a-${idx + 1}`,
      checkedInAt: isoAtHour(now, 0, hour, (idx * 7) % 60),
      status: 'ACCEPTED' as const,
    })),
    // Denied check-ins and previous-day check-ins should NOT inflate Today's Check-ins count
    {
      id: 'ci-a-denied-1',
      gymId,
      branchName,
      memberId: 'mem-a-denied',
      checkedInAt: isoAtHour(now, 0, 9, 25),
      status: 'DENIED' as const,
    },
    {
      id: 'ci-a-prev-1',
      gymId,
      branchName,
      memberId: 'mem-a-1',
      checkedInAt: isoAtHour(now, -1, 8, 10),
      status: 'ACCEPTED' as const,
    },
  ];

  const memberships = [
    ...Array.from({ length: 42 }, (_, idx) => ({
      id: `ms-a-active-${idx + 1}`,
      gymId,
      memberId: `mem-a-${idx + 1}`,
      status: 'ACTIVE' as const,
    })),
    ...Array.from({ length: 4 }, (_, idx) => ({
      id: `ms-a-pending-${idx + 1}`,
      gymId,
      memberId: `mem-a-pend-${idx + 1}`,
      status: 'PENDING' as const,
    })),
    { id: 'ms-a-exp-1', gymId, memberId: 'mem-a-exp-1', status: 'EXPIRED' as const },
    { id: 'ms-a-can-1', gymId, memberId: 'mem-a-can-1', status: 'CANCELLED' as const },
  ];

  const appointments = [
    {
      id: 'ap-a-1',
      gymId,
      branchName,
      startsAt: isoAtHour(now, 0, 8, 0),
      status: 'COMPLETED' as const,
    },
    {
      id: 'ap-a-2',
      gymId,
      branchName,
      startsAt: isoAtHour(now, 0, 9, 30),
      status: 'CONFIRMED' as const,
    },
    {
      id: 'ap-a-3',
      gymId,
      branchName,
      startsAt: isoAtHour(now, 0, 11, 0),
      status: 'CONFIRMED' as const,
    },
    {
      id: 'ap-a-4',
      gymId,
      branchName,
      startsAt: isoAtHour(now, 0, 14, 0),
      status: 'PENDING' as const,
    },
    {
      id: 'ap-a-5',
      gymId,
      branchName,
      startsAt: isoAtHour(now, 0, 16, 30),
      status: 'CONFIRMED' as const,
    },
    {
      id: 'ap-a-6',
      gymId,
      branchName,
      startsAt: isoAtHour(now, 0, 17, 30),
      status: 'PENDING' as const,
    },
    // Cancelled & tomorrow appointments should NOT be counted in Today's Appointments
    {
      id: 'ap-a-can',
      gymId,
      branchName,
      startsAt: isoAtHour(now, 0, 13, 0),
      status: 'CANCELLED' as const,
    },
    {
      id: 'ap-a-tom',
      gymId,
      branchName,
      startsAt: isoAtHour(now, 1, 9, 0),
      status: 'CONFIRMED' as const,
    },
  ];

  return {
    receptionist: {
      id: receptionistId,
      fullName: receptionistName,
      gymId,
      gymName,
      branchName,
    },
    checkIns,
    memberships,
    appointments,
  };
}
