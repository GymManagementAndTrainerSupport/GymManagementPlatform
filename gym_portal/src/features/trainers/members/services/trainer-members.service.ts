import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { DEFAULT_ATTENTION_THRESHOLDS } from '../../dashboard/services/trainer-dashboard.service';
import { createMockTrainerMembersDataset } from '../mocks/trainer-members.mock';
import type { TrainerMembersData, TrainerMembersDataset } from '../types/trainer-members.types';

// Trainer "My Members" data-access layer.
//
// TODO(api): gym_services has no trainer or member endpoints yet (no OpenAPI contract, no
// trainer-assignment model in Prisma). The page expects, scoped by the backend to the signed-in
// trainer and the active gym from the access token (never from the browser):
//   GET /trainer/members -> TrainerMembersDataset['members'] (FR-TRN-03: assigned members only)
// with, per member: id, full name, avatar, member code, assignment branch, fitness goal (FR-PRG-08),
// assignment date, last check-in and current membership status/end date. Search, filters and
// sorting currently run in the browser; for large lists the endpoint would need search/branch/
// status/sort parameters and paging.

export class TrainerMembersUnavailableError extends Error {
  constructor(message = 'Your members could not be loaded.') {
    super(message);
    this.name = 'TrainerMembersUnavailableError';
  }
}

/**
 * Keeps only this trainer's members in this gym, whatever the source returned, and derives the
 * branch list from them.
 */
export function buildTrainerMembersData(
  dataset: TrainerMembersDataset,
  source: TrainerMembersData['source'],
  referenceDate: Date = new Date()
): TrainerMembersData {
  const members = dataset.members.filter(
    (member) => member.trainerId === dataset.trainer.id && member.gymId === dataset.trainer.gymId
  );
  return {
    trainer: dataset.trainer,
    members,
    branches: [...new Set(members.map((member) => member.branchName))].sort(),
    inactivityDays: DEFAULT_ATTENTION_THRESHOLDS.inactivityDays,
    source,
    generatedAt: referenceDate.toISOString(),
  };
}

export async function getTrainerMembers(context: {
  trainerId: string;
  gymId?: string;
}): Promise<TrainerMembersData> {
  if (!isMockDataEnabled()) {
    // No live endpoint yet: say so instead of showing sample members.
    throw new TrainerMembersUnavailableError(
      'Your members list is not connected to a live backend API yet.'
    );
  }
  const dataset = createMockTrainerMembersDataset({
    trainerId: context.trainerId,
    gymId: context.gymId,
  });
  return buildTrainerMembersData(dataset, 'mock');
}
