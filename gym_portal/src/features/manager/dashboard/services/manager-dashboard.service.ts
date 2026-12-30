import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { createMockManagerDashboardDataset } from '../mocks/manager-dashboard.mock';
import type {
  ManagerAppointmentStatus,
  ManagerDashboardData,
  ManagerDashboardDataset,
  ManagerDashboardStats,
} from '../types/manager-dashboard.types';

// Manager Dashboard data-access layer.
// Replace the mock branch below with authenticated backend requests scoped to the
// manager's active gym once backend dashboard summary APIs are implemented.

const SCHEDULED_TODAY_STATUSES = new Set<ManagerAppointmentStatus>([
  'CONFIRMED',
  'PENDING',
  'COMPLETED',
  'NO_SHOW',
]);

export class ManagerDashboardUnavailableError extends Error {
  constructor(message = 'Manager dashboard is not connected to a live backend API yet.') {
    super(message);
    this.name = 'ManagerDashboardUnavailableError';
  }
}

export function computeManagerDashboardStats(
  dataset: ManagerDashboardDataset,
  referenceDate: Date = new Date()
): ManagerDashboardStats {
  const gymId = dataset.manager.gymId;
  const todayIsoDate = referenceDate.toISOString().slice(0, 10);

  const totalMembersCount = dataset.members.filter((member) => member.gymId === gymId).length;

  const activeMembershipsCount = dataset.memberships.filter(
    (membership) => membership.gymId === gymId && membership.status === 'ACTIVE'
  ).length;

  const totalTrainersCount = dataset.trainers.filter(
    (trainer) => trainer.gymId === gymId && trainer.status === 'ACTIVE'
  ).length;

  const todaysAppointmentsCount = dataset.appointments.filter(
    (appt) =>
      appt.gymId === gymId &&
      appt.startsAt.slice(0, 10) === todayIsoDate &&
      SCHEDULED_TODAY_STATUSES.has(appt.status)
  ).length;

  return {
    totalMembersCount,
    activeMembershipsCount,
    totalTrainersCount,
    todaysAppointmentsCount,
  };
}

export async function getManagerDashboardData(
  options: {
    managerId?: string;
    managerName?: string;
    gymId?: string;
    gymName?: string;
    referenceDate?: Date;
  } = {}
): Promise<ManagerDashboardData> {
  if (!isMockDataEnabled()) {
    throw new ManagerDashboardUnavailableError();
  }

  const now = options.referenceDate ?? new Date();
  const dataset = createMockManagerDashboardDataset({ ...options, referenceDate: now });
  const stats = computeManagerDashboardStats(dataset, now);

  return {
    manager: dataset.manager,
    stats,
    generatedAt: now.toISOString(),
    source: 'mock',
  };
}
