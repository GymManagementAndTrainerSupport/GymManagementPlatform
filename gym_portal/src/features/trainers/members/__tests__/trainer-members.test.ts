import { describe, expect, it } from 'vitest';
import {
  DEFAULT_QUERY,
  activityOf,
  applyMembersQuery,
  matchesSearch,
  sortMembers,
} from '../lib/members-query';
import { createMockTrainerMembersDataset } from '../mocks/trainer-members.mock';
import { buildTrainerMembersData } from '../services/trainer-members.service';

const now = new Date('2026-12-20T09:00:00Z');
const data = buildTrainerMembersData(
  createMockTrainerMembersDataset({
    trainerId: 'demo-user-trainer',
    gymId: 'mock-gym-a',
    referenceDate: now,
  }),
  'mock',
  now
);
const query = (extra: Partial<typeof DEFAULT_QUERY>) => ({ ...DEFAULT_QUERY, ...extra });

describe('trainer members data', () => {
  it('keeps only members assigned to this trainer in this gym', () => {
    expect(data.members).toHaveLength(8);
    expect(
      data.members.every((m) => m.trainerId === 'demo-user-trainer' && m.gymId === 'mock-gym-a')
    ).toBe(true);
    expect(data.members.map((m) => m.id)).not.toContain('mem-901');
    expect(data.members.map((m) => m.id)).not.toContain('mem-902');
  });

  it('lists the branches that its members actually have', () => {
    expect(data.branches).toEqual(['Bole Main Branch', 'Kazanchis Branch']);
  });
});

describe('search', () => {
  const selam = data.members.find((m) => m.id === 'mem-101')!;
  it('matches names and member codes in any case, with or without the hyphen', () => {
    expect(matchesSearch(selam, 'selam')).toBe(true);
    expect(matchesSearch(selam, 'SGA-4821')).toBe(true);
    expect(matchesSearch(selam, 'sga4821')).toBe(true);
    expect(matchesSearch(selam, '4821')).toBe(true);
    expect(matchesSearch(selam, 'dawit')).toBe(false);
    expect(matchesSearch(selam, '   ')).toBe(true);
  });
});

describe('filters and sorting', () => {
  it('combines branch, membership and activity filters', () => {
    const kazanchis = applyMembersQuery(data.members, query({ branch: 'Kazanchis Branch' }), 14);
    expect(kazanchis.every((m) => m.branchName === 'Kazanchis Branch')).toBe(true);
    const expiring = applyMembersQuery(data.members, query({ status: 'EXPIRING_SOON' }), 14);
    expect(expiring.map((m) => m.id).sort()).toEqual(['mem-102', 'mem-105']);
    const inactive = applyMembersQuery(data.members, query({ activity: 'INACTIVE' }), 14);
    expect(inactive.every((m) => activityOf(m, 14) === 'INACTIVE')).toBe(true);
    expect(inactive.map((m) => m.id).sort()).toEqual(['mem-103', 'mem-105']);
    expect(applyMembersQuery(data.members, query({ search: 'nobody' }), 14)).toEqual([]);
  });

  it('sorts by name, assignment date and last check-in', () => {
    expect(sortMembers(data.members, 'name')[0].fullName).toBe('Biniyam Tadesse');
    expect(sortMembers(data.members, 'recently-assigned')[0].id).toBe('mem-107');
    const byCheckIn = sortMembers(data.members, 'last-check-in').map((m) => m.daysSinceLastCheckIn);
    expect(byCheckIn).toEqual([...byCheckIn].sort((a, b) => (a ?? Infinity) - (b ?? Infinity)));
  });
});
