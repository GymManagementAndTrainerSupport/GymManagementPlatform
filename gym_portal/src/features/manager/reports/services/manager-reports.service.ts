import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { createMockManagerReportsDataset } from '../mocks/manager-reports.mock';
import type { ManagerReportsDataset } from '../types/manager-reports.types';

// Manager Reports data-access layer.
// Replace the mock branch below with authenticated gym-scoped reporting queries
// once backend analytics endpoints are available.

export class ManagerReportsUnavailableError extends Error {
  constructor(message = 'Manager reports are not connected to a live backend API yet.') {
    super(message);
    this.name = 'ManagerReportsUnavailableError';
  }
}

export async function getManagerReportsDataset(context: {
  gymId?: string;
  gymName?: string;
  referenceDate?: Date;
}): Promise<ManagerReportsDataset> {
  if (!isMockDataEnabled()) {
    throw new ManagerReportsUnavailableError();
  }

  return createMockManagerReportsDataset({
    gymId: context.gymId,
    gymName: context.gymName,
    referenceDate: context.referenceDate ?? new Date(),
  });
}
