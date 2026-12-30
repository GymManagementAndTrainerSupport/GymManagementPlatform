import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { createMockDeskGymInformationDataset } from '../mocks/desk-gym-info.mock';
import type { DeskGymInformationData } from '../types/desk-gym-info.types';

// Receptionist Gym & Assigned Branch Information data-access service.
//
// TODO(api): gym_services does not yet expose receptionist gym/branch reference endpoints.
// When Modules 2 & 3 ship, replace the `isMockDataEnabled()` branch below with authenticated
// `apiClient.get(...)` calls scoped to the receptionist's gym and assigned branch
// (FR-GYM-04, FR-GYM-07, FR-GYM-08, FR-EQP-02, FR-RPT-01):
//   GET /gyms/current
//   GET /branches/:assignedBranchId

export class DeskGymInfoUnavailableError extends Error {
  constructor(message = 'Gym information service is not connected to a live backend API yet.') {
    super(message);
    this.name = 'DeskGymInfoUnavailableError';
  }
}

export async function getDeskGymInformation(context: {
  receptionistId?: string;
  receptionistName?: string;
  gymId?: string;
  gymName?: string;
  branchId?: string;
  referenceDate?: Date;
}): Promise<DeskGymInformationData> {
  if (!isMockDataEnabled()) {
    throw new DeskGymInfoUnavailableError();
  }

  return createMockDeskGymInformationDataset({
    receptionistId: context.receptionistId,
    receptionistName: context.receptionistName,
    gymId: context.gymId,
    gymName: context.gymName,
    branchId: context.branchId,
    referenceDate: context.referenceDate,
  });
}
