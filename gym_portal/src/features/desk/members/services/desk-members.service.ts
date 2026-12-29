import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { createMockDeskMembersDataset } from '../mocks/desk-members.mock';
import type { DeskMembersData, DeskMembersDataset } from '../types/desk-members.types';

// Receptionist Members lookup data-access layer.
//
// TODO(api): gym_services does not yet expose receptionist member lookup endpoints.
// When Module 4 ships, replace the `isMockDataEnabled()` branch below with an authenticated
// `apiClient.get(...)` call scoped to the active gym/branch (FR-MEM-06, NFR-03):
//   GET /members?q=...&status=...&branchId=...&page=...
// Returning only front-desk safe fields (no trainer notes FR-TRN-11 or health limits FR-PRG-09).

export class DeskMembersUnavailableError extends Error {
  constructor(message = 'Gym members list is not connected to a live backend API yet.') {
    super(message);
    this.name = 'DeskMembersUnavailableError';
  }
}

/**
 * Filters records strictly to the active gym and derives available branch filter options.
 */
export function buildDeskMembersData(
  dataset: DeskMembersDataset,
  source: DeskMembersData['source'],
  referenceDate: Date = new Date()
): DeskMembersData {
  const members = dataset.members.filter((member) => member.gymId === dataset.gym.id);
  return {
    gym: dataset.gym,
    members,
    branches: [...new Set(members.map((member) => member.branchName))].sort(),
    source,
    generatedAt: referenceDate.toISOString(),
  };
}

export async function getDeskMembers(context: {
  gymId?: string;
  gymName?: string;
  referenceDate?: Date;
}): Promise<DeskMembersData> {
  if (!isMockDataEnabled()) {
    throw new DeskMembersUnavailableError();
  }

  const now = context.referenceDate ?? new Date();
  const dataset = createMockDeskMembersDataset({
    gymId: context.gymId,
    gymName: context.gymName,
    referenceDate: now,
  });
  return buildDeskMembersData(dataset, 'mock', now);
}
