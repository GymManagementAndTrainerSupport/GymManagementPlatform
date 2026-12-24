// ⚠️ DEVELOPMENT ONLY — stands in for the registration endpoints while the backend has none.
// Loaded only when mock data is enabled, and only through ../registration-api.ts. Delete this
// folder and the isMockDataEnabled() branches there when the API exists. Nothing is stored.
import { ApiError } from '@/shared/lib/api-client';
import type { CodeAvailability, RegistrationRequest, RegistrationResponse } from '../../types';

/** Codes treated as already registered, to exercise the "taken" path. */
const TAKEN_CODES = new Set(['GYM', 'FIT', 'SGA', 'SGB', 'SGC']);
/** Owner e-mail treated as already registered (reserved .example domain). */
const TAKEN_EMAIL = 'taken@owner.example';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function mockCodeAvailability(code: string): Promise<CodeAvailability> {
  await delay(300);
  if (!/^[A-Z]{3}$/.test(code)) return 'invalid';
  return TAKEN_CODES.has(code) ? 'taken' : 'available';
}

export async function mockSubmitRegistration(
  request: RegistrationRequest
): Promise<RegistrationResponse> {
  await delay(900);
  const { getActivePlatformPackages } = await import('@/features/platform-packages');
  const pkg = (await getActivePlatformPackages()).find((p) => p.id === request.packageId);
  if (!pkg) throw new ApiError(422, '/public/gym-registrations', { code: 'PACKAGE_UNAVAILABLE' });
  if (pkg.maxBranches !== null && request.branches.length > pkg.maxBranches)
    throw new ApiError(422, '/public/gym-registrations', { code: 'BRANCH_LIMIT_EXCEEDED' });
  if (TAKEN_CODES.has(request.gym.code))
    throw new ApiError(409, '/public/gym-registrations', { code: 'GYM_CODE_TAKEN' });
  if (request.owner.email.toLowerCase() === TAKEN_EMAIL)
    throw new ApiError(409, '/public/gym-registrations', { code: 'EMAIL_TAKEN' });
  return {
    registrationId: `mock-registration-${Date.now()}`,
    status: 'pending_approval',
    nextStep: null,
  };
}
