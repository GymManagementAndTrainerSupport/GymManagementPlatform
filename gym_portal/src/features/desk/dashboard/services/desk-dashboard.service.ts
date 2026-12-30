import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { createMockDeskDashboardDataset } from '../mocks/desk-dashboard.mock';
import type {
  DeskAppointmentStatus,
  DeskDashboardData,
  DeskDashboardDataset,
  DeskDashboardStats,
} from '../types/desk-dashboard.types';

// Receptionist Dashboard data-access layer.
//
// TODO(api): gym_services does not yet expose receptionist dashboard summary endpoints.
// When the backend implements Modules 4, 6 & 8, replace the `isMockDataEnabled()` branch below
// with authenticated `apiClient.get(...)` calls scoped to the receptionist's active gym/branch:
//   - GET /attendance/check-ins?date=today      (FR-ATT-08, FR-ATT-09: today's accepted check-ins)
//   - GET /memberships?status=ACTIVE,PENDING    (FR-MEM-06, FR-MEM-07, FR-PAY-06: active & pending counts)
//   - GET /appointments?date=today              (FR-APT-07: branch daily appointments)

const SCHEDULED_TODAY_STATUSES = new Set<DeskAppointmentStatus>([
  'CONFIRMED',
  'PENDING',
  'COMPLETED',
  'NO_SHOW',
]);

export class DeskDashboardUnavailableError extends Error {
  constructor(message = 'Receptionist dashboard is not connected to a live backend API yet.') {
    super(message);
    this.name = 'DeskDashboardUnavailableError';
  }
}

export function computeDeskDashboardStats(
  dataset: DeskDashboardDataset,
  referenceDate: Date = new Date()
): DeskDashboardStats {
  const gymId = dataset.receptionist.gymId;
  const todayIsoDate = referenceDate.toISOString().slice(0, 10);

  const todaysCheckInsCount = dataset.checkIns.filter(
    (entry) =>
      entry.gymId === gymId &&
      entry.status === 'ACCEPTED' &&
      entry.checkedInAt.slice(0, 10) === todayIsoDate
  ).length;

  let activeMembersCount = 0;
  let pendingMembershipsCount = 0;
  for (const membership of dataset.memberships) {
    if (membership.gymId !== gymId) continue;
    if (membership.status === 'ACTIVE') activeMembersCount += 1;
    else if (membership.status === 'PENDING') pendingMembershipsCount += 1;
  }

  const todaysAppointmentsCount = dataset.appointments.filter(
    (appt) =>
      appt.gymId === gymId &&
      appt.startsAt.slice(0, 10) === todayIsoDate &&
      SCHEDULED_TODAY_STATUSES.has(appt.status)
  ).length;

  return {
    todaysCheckInsCount,
    activeMembersCount,
    todaysAppointmentsCount,
    pendingMembershipsCount,
  };
}

export async function getDeskDashboardData(
  options: {
    receptionistId?: string;
    receptionistName?: string;
    gymId?: string;
    gymName?: string;
    referenceDate?: Date;
  } = {}
): Promise<DeskDashboardData> {
  if (!isMockDataEnabled()) {
    throw new DeskDashboardUnavailableError();
  }

  const now = options.referenceDate ?? new Date();
  const dataset = createMockDeskDashboardDataset({ ...options, referenceDate: now });
  const stats = computeDeskDashboardStats(dataset, now);

  return {
    receptionist: dataset.receptionist,
    stats,
    generatedAt: now.toISOString(),
    source: 'mock',
  };
}
