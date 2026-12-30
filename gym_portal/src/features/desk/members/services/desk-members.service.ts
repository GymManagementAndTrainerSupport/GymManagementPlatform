import { randomInt } from 'node:crypto';
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { normalizePhone } from '@/shared/utils/field-rules';
import {
  calculateMembershipEndDate,
  validateDeskMemberRegistration,
} from '../lib/desk-member-registration';
import { appendMockDeskMember, createMockDeskMembersDataset } from '../mocks/desk-members.mock';
import type {
  DeskMembersData,
  DeskMembersDataset,
  DeskMemberRecord,
  RegisterDeskMemberFieldErrors,
  RegisterDeskMemberInput,
  RegisterDeskMemberResult,
} from '../types/desk-members.types';

// Receptionist Members lookup and walk-in registration data-access layer.
//
// TODO(api): gym_services does not yet expose receptionist member lookup/registration endpoints.
// When Module 4 ships, replace the `isMockDataEnabled()` branches below with authenticated
// `apiClient` calls scoped to the active gym/branch (FR-MEM-03..16, NFR-03):
//   GET  /members?q=...&status=...&branchId=...&page=...
//   POST /members (backend owns memberCode generation FR-MEM-04 and invite dispatch FR-ACC-06).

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
    branchOptions: dataset.branchOptions.filter((branch) => branch.isActive),
    planOptions: dataset.planOptions,
    trainerOptions: dataset.trainerOptions,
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

function mockGymPrefix(gymName: string): string {
  const initials = gymName
    .split(/\s+/)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('')
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 3);
  return initials.padEnd(3, 'X');
}

function nextMockMemberCode(gymName: string, existingCodes: Set<string>): string {
  const prefix = mockGymPrefix(gymName);
  const digitsWidth = existingCodes.size >= 8000 ? 5 : 4;
  const min = digitsWidth === 5 ? 10000 : 1000;
  const max = digitsWidth === 5 ? 100000 : 10000;

  for (let attempt = 0; attempt < 40; attempt += 1) {
    const candidate = `${prefix}-${randomInt(min, max)}`;
    if (!existingCodes.has(candidate)) return candidate;
  }
  return `${prefix}-${Date.now().toString().slice(-digitsWidth)}`;
}

function nextMockTemporaryPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  let letters = '';
  for (let i = 0; i < 4; i += 1) {
    letters += chars[randomInt(0, chars.length)];
  }
  return `${letters}${randomInt(1000, 9999)}`;
}

export async function registerDeskMember(
  context: {
    gymId?: string;
    gymName?: string;
    referenceDate?: Date;
  },
  input: RegisterDeskMemberInput
): Promise<RegisterDeskMemberResult> {
  if (!isMockDataEnabled()) {
    throw new DeskMembersUnavailableError(
      'Member registration is not connected to a live backend API yet.'
    );
  }

  const now = context.referenceDate ?? new Date();
  const data = await getDeskMembers({ ...context, referenceDate: now });
  const fieldErrors = validateDeskMemberRegistration(
    input,
    {
      branchOptions: data.branchOptions,
      planOptions: data.planOptions,
      trainerOptions: data.trainerOptions,
    },
    now
  );
  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      message: 'Please fix the highlighted member registration fields.',
      fieldErrors,
    };
  }

  const normalizedPhone = normalizePhone(input.phone);
  const normalizedEmail = input.email.trim().toLowerCase() || null;
  const duplicateErrors: RegisterDeskMemberFieldErrors = {};

  if (data.members.some((member) => normalizePhone(member.phone) === normalizedPhone)) {
    duplicateErrors.phone = 'A member with this phone number is already registered at this gym.';
  }
  if (
    normalizedEmail &&
    data.members.some((member) => member.email?.toLowerCase() === normalizedEmail)
  ) {
    duplicateErrors.email = 'A member with this email address is already registered at this gym.';
  }

  if (Object.keys(duplicateErrors).length > 0) {
    return {
      ok: false,
      message: 'An existing gym member already uses those contact details.',
      fieldErrors: duplicateErrors,
    };
  }

  const branch = data.branchOptions.find((item) => item.id === input.branchId)!;
  const trainer = input.assignedTrainerId
    ? (data.trainerOptions.find((item) => item.id === input.assignedTrainerId) ?? null)
    : null;
  const plan = input.sellPlan
    ? (data.planOptions.find((item) => item.id === input.planId) ?? null)
    : null;

  const existingCodes = new Set(data.members.map((member) => member.memberCode));
  const memberCode = nextMockMemberCode(data.gym.name, existingCodes);
  const temporaryPassword = input.inviteMethod === 'PHONE' ? nextMockTemporaryPassword() : null;

  const startIso = plan ? `${input.startDate}T08:00:00.000Z` : null;
  const endDate = plan ? calculateMembershipEndDate(input.startDate, plan.period) : null;
  const endIso = endDate ? `${endDate}T23:59:59.000Z` : null;

  const record: DeskMemberRecord = {
    id: `desk-mem-${Date.now()}-${randomInt(100, 999)}`,
    gymId: data.gym.id,
    memberCode,
    fullName: input.fullName.trim(),
    avatarUrl: null,
    phone: normalizedPhone,
    email: normalizedEmail,
    gender: input.gender === 'FEMALE' ? 'FEMALE' : 'MALE',
    dateOfBirth: input.dateOfBirth,
    accountStatus: 'PENDING_FIRST_LOGIN',
    branchName: branch.name,
    membershipPlanName: plan ? plan.name : null,
    membershipStatus: 'PENDING',
    membershipStartsAt: startIso,
    membershipExpiresAt: endIso,
    daysUntilExpiry: null,
    assignedTrainerName: trainer ? trainer.name : null,
  };

  appendMockDeskMember(record);

  return {
    ok: true,
    member: record,
    inviteMethod: input.inviteMethod,
    temporaryPassword,
    source: 'mock',
  };
}
