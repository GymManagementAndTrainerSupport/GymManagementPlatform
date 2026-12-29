import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  calculateMembershipEndDate,
  createEmptyRegisterDeskMemberInput,
  validateDeskMemberRegistration,
} from '../lib/desk-member-registration';
import {
  applyDeskMembersQuery,
  DEFAULT_DESK_MEMBERS_QUERY,
  DESK_MEMBERS_PAGE_SIZE,
  isDeskMembersFiltered,
  matchesDeskMemberSearch,
  paginateDeskMembers,
  sortDeskMembers,
} from '../lib/desk-members-query';
import { resetMockDeskMembersForTest } from '../mocks/desk-members.mock';
import {
  DeskMembersUnavailableError,
  getDeskMembers,
  registerDeskMember,
} from '../services/desk-members.service';
import type { DeskMembersQuery, RegisterDeskMemberInput } from '../types/desk-members.types';

const fixedNow = new Date('2026-12-28T10:00:00.000Z');
const q = (overrides: Partial<DeskMembersQuery>): DeskMembersQuery => ({
  ...DEFAULT_DESK_MEMBERS_QUERY,
  ...overrides,
});

describe('receptionist members service and lookup rules', () => {
  beforeEach(() => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
    resetMockDeskMembersForTest();
  });

  afterEach(() => {
    resetMockDeskMembersForTest();
    vi.unstubAllEnvs();
  });

  it('scopes members strictly to the active gym and omits trainer notes / health data', async () => {
    const gymA = await getDeskMembers({ gymId: 'mock-gym-a', referenceDate: fixedNow });
    const gymB = await getDeskMembers({ gymId: 'mock-gym-b', referenceDate: fixedNow });

    expect(gymA.source).toBe('mock');
    expect(gymA.members).toHaveLength(14);
    expect(gymA.members.every((m) => m.gymId === 'mock-gym-a')).toBe(true);
    expect(gymA.branches).toEqual(['Bole Main Branch', 'Kazanchis Branch']);

    expect(gymB.members).toHaveLength(2);
    expect(gymB.members.every((m) => m.gymId === 'mock-gym-b')).toBe(true);

    // Ensure no private fitness/injury/note properties leak onto receptionist records
    const sample = gymA.members[0] as unknown as Record<string, unknown>;
    expect(sample.fitnessGoal).toBeUndefined();
    expect(sample.healthAndInjuryNotes).toBeUndefined();
    expect(sample.privateNotes).toBeUndefined();
  });

  it('searches by full name, phone (+251 or local 0), email, and member code (FR-MEM-05)', async () => {
    const { members } = await getDeskMembers({ gymId: 'mock-gym-a', referenceDate: fixedNow });
    const mekdes = members.find((m) => m.memberCode === 'SGA-4821')!;

    expect(matchesDeskMemberSearch(mekdes, 'mekdes')).toBe(true);
    expect(matchesDeskMemberSearch(mekdes, '0911000206')).toBe(true);
    expect(matchesDeskMemberSearch(mekdes, '+251 911 000 206')).toBe(true);
    expect(matchesDeskMemberSearch(mekdes, 'sga4821')).toBe(true);
    expect(matchesDeskMemberSearch(mekdes, 'SGA-4821')).toBe(true);
    expect(matchesDeskMemberSearch(mekdes, 'member@gmail.com')).toBe(true);
    expect(matchesDeskMemberSearch(mekdes, 'someone-else')).toBe(false);
  });

  it('filters by status and branch, sorts correctly, and paginates deterministically', async () => {
    const { members } = await getDeskMembers({ gymId: 'mock-gym-a', referenceDate: fixedNow });

    const pending = applyDeskMembersQuery(members, q({ status: 'PENDING' }));
    expect(pending.length).toBeGreaterThan(0);
    expect(pending.every((m) => m.membershipStatus === 'PENDING')).toBe(true);
    expect(isDeskMembersFiltered(q({ status: 'PENDING' }))).toBe(true);

    const expired = applyDeskMembersQuery(members, q({ status: 'EXPIRED' }));
    expect(expired.every((m) => m.membershipStatus === 'EXPIRED')).toBe(true);

    const kazanchisActive = applyDeskMembersQuery(
      members,
      q({ status: 'ACTIVE', branch: 'Kazanchis Branch' })
    );
    expect(
      kazanchisActive.every(
        (m) => m.membershipStatus === 'ACTIVE' && m.branchName === 'Kazanchis Branch'
      )
    ).toBe(true);

    const sortedSoonest = sortDeskMembers(members, 'expiry-soonest');
    const expiryValues = sortedSoonest.map((m) => m.daysUntilExpiry ?? Number.POSITIVE_INFINITY);
    expect(expiryValues).toEqual([...expiryValues].sort((a, b) => a - b));

    const page1 = paginateDeskMembers(members, 1, DESK_MEMBERS_PAGE_SIZE);
    const page2 = paginateDeskMembers(members, 2, DESK_MEMBERS_PAGE_SIZE);
    const clamped = paginateDeskMembers(members, 99, DESK_MEMBERS_PAGE_SIZE);
    expect(page1.items).toHaveLength(DESK_MEMBERS_PAGE_SIZE);
    expect(page1.totalPages).toBe(2);
    expect(page2.items).toHaveLength(14 - DESK_MEMBERS_PAGE_SIZE);
    expect(clamped.page).toBe(2);
  });

  it('throws DeskMembersUnavailableError when mock mode is disabled', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(
      getDeskMembers({ gymId: 'mock-gym-a', referenceDate: fixedNow })
    ).rejects.toBeInstanceOf(DeskMembersUnavailableError);
  });

  it('computes monthly (minus 1 day) and yearly membership end dates per FR-MEM-08', () => {
    expect(calculateMembershipEndDate('2026-01-01', 'monthly')).toBe('2026-01-31');
    expect(calculateMembershipEndDate('2026-01-31', 'monthly')).toBe('2026-02-27');
    expect(calculateMembershipEndDate('2026-12-29', 'yearly')).toBe('2027-12-29');
  });

  it('validates all SRS required fields for walk-in member registration', async () => {
    const data = await getDeskMembers({ gymId: 'mock-gym-a', referenceDate: fixedNow });
    const empty = createEmptyRegisterDeskMemberInput(data.branchOptions, fixedNow);

    const errors = validateDeskMemberRegistration(
      { ...empty, inviteMethod: 'EMAIL', sellPlan: true },
      data,
      fixedNow
    );

    expect(errors.fullName).toBeDefined();
    expect(errors.phone).toBeDefined();
    expect(errors.email).toBeDefined();
    expect(errors.gender).toBeDefined();
    expect(errors.dateOfBirth).toBeDefined();
    expect(errors.planId).toBeDefined();
  });

  it('registers a phone-only member with a temporary password and persists within the active gym (FR-MEM-03/04, FR-ACC-06)', async () => {
    const input: RegisterDeskMemberInput = {
      fullName: 'Abebe Bikila',
      phone: '+251 911 55 66 77',
      email: '',
      gender: 'MALE',
      dateOfBirth: '1995-03-10',
      branchId: 'branch-a-bole',
      inviteMethod: 'PHONE',
      assignedTrainerId: 'trainer-a-yonas',
      sellPlan: false,
      planId: '',
      startDate: '2026-12-28',
    };

    const result = await registerDeskMember(
      { gymId: 'mock-gym-a', gymName: 'Sample Gym A', referenceDate: fixedNow },
      input
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.member.memberCode).toMatch(/^SGA-\d{4}$/);
    expect(result.member.phone).toBe('0911556677');
    expect(result.member.email).toBeNull();
    expect(result.member.accountStatus).toBe('PENDING_FIRST_LOGIN');
    expect(result.member.membershipPlanName).toBeNull();
    expect(result.member.assignedTrainerName).toBe('Yonas Trainer');
    expect(result.temporaryPassword).toMatch(/^[A-Za-z]{4}\d{4}$/);

    const updatedA = await getDeskMembers({ gymId: 'mock-gym-a', referenceDate: fixedNow });
    const updatedB = await getDeskMembers({ gymId: 'mock-gym-b', referenceDate: fixedNow });
    expect(updatedA.members).toHaveLength(15);
    expect(updatedA.members[0]?.id).toBe(result.member.id);
    expect(updatedB.members).toHaveLength(2);
  });

  it('registers an email-invited member with a pending initial membership plan and blocks duplicate contacts (FR-MEM-07/08/14)', async () => {
    const saleResult = await registerDeskMember(
      { gymId: 'mock-gym-a', gymName: 'Sample Gym A', referenceDate: fixedNow },
      {
        fullName: 'Kidist Tilahun',
        phone: '0933112233',
        email: 'Kidist.T@example.com',
        gender: 'FEMALE',
        dateOfBirth: '1999-09-09',
        branchId: 'branch-a-kazanchis',
        inviteMethod: 'EMAIL',
        assignedTrainerId: 'trainer-a-tigist',
        sellPlan: true,
        planId: 'plan-a-kazanchis-monthly',
        startDate: '2026-12-28',
      }
    );

    expect(saleResult.ok).toBe(true);
    if (!saleResult.ok) return;
    expect(saleResult.temporaryPassword).toBeNull();
    expect(saleResult.member.membershipPlanName).toBe('Kazanchis Monthly');
    expect(saleResult.member.membershipStatus).toBe('PENDING');
    expect(saleResult.member.membershipStartsAt).toBe('2026-12-28T08:00:00.000Z');
    expect(saleResult.member.membershipExpiresAt).toBe('2027-01-27T23:59:59.000Z');

    const duplicatePhone = await registerDeskMember(
      { gymId: 'mock-gym-a', gymName: 'Sample Gym A', referenceDate: fixedNow },
      {
        fullName: 'Duplicate Check',
        phone: '+251911000206',
        email: '',
        gender: 'FEMALE',
        dateOfBirth: '1996-01-01',
        branchId: 'branch-a-bole',
        inviteMethod: 'PHONE',
        assignedTrainerId: '',
        sellPlan: false,
        planId: '',
        startDate: '2026-12-28',
      }
    );

    expect(duplicatePhone.ok).toBe(false);
    if (!duplicatePhone.ok) {
      expect(duplicatePhone.fieldErrors?.phone).toBeDefined();
    }
  });
});
