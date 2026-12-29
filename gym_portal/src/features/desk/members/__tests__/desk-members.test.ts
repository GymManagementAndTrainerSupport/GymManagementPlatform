import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applyDeskMembersQuery,
  DEFAULT_DESK_MEMBERS_QUERY,
  DESK_MEMBERS_PAGE_SIZE,
  isDeskMembersFiltered,
  matchesDeskMemberSearch,
  paginateDeskMembers,
  sortDeskMembers,
} from '../lib/desk-members-query';
import { DeskMembersUnavailableError, getDeskMembers } from '../services/desk-members.service';
import type { DeskMembersQuery } from '../types/desk-members.types';

const fixedNow = new Date('2026-12-28T10:00:00.000Z');
const q = (overrides: Partial<DeskMembersQuery>): DeskMembersQuery => ({
  ...DEFAULT_DESK_MEMBERS_QUERY,
  ...overrides,
});

describe('receptionist members service and lookup rules', () => {
  beforeEach(() => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
  });

  afterEach(() => {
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
});
