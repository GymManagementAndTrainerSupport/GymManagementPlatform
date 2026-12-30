import { getManagerReportsDataset } from '@/features/manager/reports/services/manager-reports.service';
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import type { ManagerAssistantData } from '../types/manager-assistant.types';

// Manager Business Assistant data-access layer.
// Replace the mock branch below with authenticated gym-scoped AI & analytics calls
// once backend endpoints are implemented.

export class ManagerAssistantUnavailableError extends Error {
  constructor(message = 'Business Assistant is not connected to a live backend AI service yet.') {
    super(message);
    this.name = 'ManagerAssistantUnavailableError';
  }
}

export async function getManagerAssistantData(context: {
  gymId?: string;
  gymName?: string;
  referenceDate?: Date;
}): Promise<ManagerAssistantData> {
  if (!isMockDataEnabled()) {
    throw new ManagerAssistantUnavailableError();
  }

  const now = context.referenceDate ?? new Date();
  const dataset = await getManagerReportsDataset({
    gymId: context.gymId,
    gymName: context.gymName,
    referenceDate: now,
  });

  return {
    gym: dataset.gym,
    branches: dataset.branches,
    dataset,
    analyzedAt: now.toISOString(),
    source: 'mock',
  };
}
