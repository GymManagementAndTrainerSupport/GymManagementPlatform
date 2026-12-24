'use server';

import { checkGymCodeAvailability, submitRegistration } from './api/registration-api';
import { GYM_CODE, passwordOk, validateBranch, validateGym, validateOwner } from './lib/validation';
import type { CodeAvailability, RegistrationRequest, SubmitResult } from './types';

/** Availability of a gym code (FR-GYM-02). Advisory only: submission is checked again. */
export async function checkCode(code: string): Promise<CodeAvailability> {
  const normalized = code.trim().toUpperCase();
  if (!GYM_CODE.test(normalized)) return 'invalid';
  return checkGymCodeAvailability(normalized);
}

/**
 * Submits a registration (FR-GYM-01). Re-validates everything on the server before sending it on;
 * the backend remains the authority (code uniqueness, branch limit, accounts).
 */
export async function registerGym(request: RegistrationRequest): Promise<SubmitResult> {
  const branches = request.branches ?? [];
  const invalid =
    Object.keys(
      validateGym({
        ...request.gym,
        codeEdited: true,
        contactEmail: request.gym.contactEmail ?? '',
        contactPhone: request.gym.contactPhone ?? '',
      })
    ).length > 0 ||
    Object.keys(validateOwner({ ...request.owner, confirmPassword: request.owner.password }))
      .length > 0 ||
    !passwordOk(request.owner.password) ||
    !request.packageId ||
    branches.length === 0 ||
    branches.some(
      (b) =>
        Object.keys(validateBranch({ key: '', ...b, area: b.area ?? '', phone: b.phone ?? '' }))
          .length > 0
    );
  if (invalid) return { ok: false, code: 'VALIDATION' };
  return submitRegistration({
    ...request,
    gym: { ...request.gym, code: request.gym.code.toUpperCase() },
  });
}
