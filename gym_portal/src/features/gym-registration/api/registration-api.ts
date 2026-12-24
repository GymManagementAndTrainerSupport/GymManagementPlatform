import { ApiError, apiClient } from '@/shared/lib/api-client';
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import type {
  CodeAvailability,
  RegistrationErrorCode,
  RegistrationRequest,
  RegistrationResponse,
  SubmitResult,
} from '../types';

// Gym registration API (server only; called through ../actions.ts).
//
// TODO(api): the backend has no registration module yet. The page is built against this expected
// contract, which the backend team needs to confirm or adjust:
//
//   GET  /public/gym-codes/{code}/availability   -> { available: boolean }        (FR-GYM-02)
//   POST /public/gym-registrations               <- RegistrationRequest           (FR-GYM-01)
//        201 -> RegistrationResponse  (status pending_approval: Admin approval, then Chapa payment)
//        409 -> { code: 'GYM_CODE_TAKEN' | 'EMAIL_TAKEN' | 'PHONE_TAKEN' }
//        422 -> { code: 'BRANCH_LIMIT_EXCEEDED' | 'PACKAGE_UNAVAILABLE' }        (FR-PKG-03)
//        400 -> { code: 'VALIDATION', fieldErrors: { 'owner.email': 'email', ... } }
// The backend must enforce code uniqueness, the package's branch limit, password rules and
// account uniqueness; the page only checks them early for a better experience.
// Packages come from the pricing feature (GET /public/platform-packages).
//
// Mock responses (dev only) live in mock/; delete that folder and the isMockDataEnabled()
// branches below when the API exists.

export async function checkGymCodeAvailability(code: string): Promise<CodeAvailability> {
  if (isMockDataEnabled())
    return (await import('./mock/mock-registration')).mockCodeAvailability(code);
  try {
    const { available } = await apiClient.get<{ available: boolean }>(
      `/public/gym-codes/${encodeURIComponent(code)}/availability`,
      { cache: 'no-store' }
    );
    return available ? 'available' : 'taken';
  } catch {
    return 'unknown'; // The check is a convenience; submission still validates.
  }
}

const KNOWN: RegistrationErrorCode[] = [
  'GYM_CODE_TAKEN',
  'EMAIL_TAKEN',
  'PHONE_TAKEN',
  'BRANCH_LIMIT_EXCEEDED',
  'PACKAGE_UNAVAILABLE',
  'VALIDATION',
];

export async function submitRegistration(request: RegistrationRequest): Promise<SubmitResult> {
  try {
    const response = isMockDataEnabled()
      ? await (await import('./mock/mock-registration')).mockSubmitRegistration(request)
      : await apiClient.post<RegistrationResponse>('/public/gym-registrations', request);
    return { ok: true, response };
  } catch (error) {
    if (error instanceof ApiError) {
      const body = (error.body ?? {}) as { code?: string; fieldErrors?: Record<string, string> };
      const code = KNOWN.find((known) => known === body.code) ?? 'UNKNOWN';
      // Never log the request: it contains the owner's password.
      console.error(`Gym registration rejected: ${error.status} ${code}`);
      return { ok: false, code, fieldErrors: body.fieldErrors };
    }
    console.error('Gym registration failed: backend unreachable');
    return { ok: false, code: 'NETWORK' };
  }
}
