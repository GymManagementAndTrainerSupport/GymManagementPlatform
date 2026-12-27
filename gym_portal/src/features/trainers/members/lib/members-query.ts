import type {
  MemberActivity,
  MemberListStatus,
  MembersQuery,
  TrainerMemberListItem,
} from '../types/trainer-members.types';

// Search, filters and sorting for the trainer's own members. All of it runs in the browser over
// the list the service returned (which holds assigned members only); nothing here is server-side.

export const DEFAULT_QUERY: MembersQuery = {
  search: '',
  branch: 'all',
  status: 'all',
  activity: 'all',
  sort: 'name',
};

export function activityOf(member: TrainerMemberListItem, inactivityDays: number): MemberActivity {
  if (member.daysSinceLastCheckIn === null) return 'NEVER';
  return member.daysSinceLastCheckIn >= inactivityDays ? 'INACTIVE' : 'RECENT';
}

/** Letters and digits only, lower case: member codes match in any case and without the hyphen (FR-MEM-05). */
const compact = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');

export function matchesSearch(member: TrainerMemberListItem, search: string): boolean {
  const term = search.trim().toLowerCase();
  if (!term) return true;
  if (member.fullName.toLowerCase().includes(term)) return true;
  const code = compact(term);
  return code.length > 0 && compact(member.memberCode).includes(code);
}

export function applyMembersQuery(
  members: TrainerMemberListItem[],
  query: MembersQuery,
  inactivityDays: number
): TrainerMemberListItem[] {
  const filtered = members.filter(
    (member) =>
      matchesSearch(member, query.search) &&
      (query.branch === 'all' || member.branchName === query.branch) &&
      (query.status === 'all' || member.membershipStatus === query.status) &&
      (query.activity === 'all' || activityOf(member, inactivityDays) === query.activity)
  );
  return sortMembers(filtered, query.sort);
}

const byName = (a: TrainerMemberListItem, b: TrainerMemberListItem) =>
  a.fullName.localeCompare(b.fullName);

export function sortMembers(
  members: TrainerMemberListItem[],
  sort: MembersQuery['sort']
): TrainerMemberListItem[] {
  const list = [...members];
  if (sort === 'recently-assigned')
    return list.sort((a, b) => b.assignedAt.localeCompare(a.assignedAt) || byName(a, b));
  if (sort === 'last-check-in')
    // Most recent first; members who never checked in go last.
    return list.sort(
      (a, b) =>
        (a.daysSinceLastCheckIn ?? Infinity) - (b.daysSinceLastCheckIn ?? Infinity) || byName(a, b)
    );
  return list.sort(byName);
}

/** How many members have each value, for filter options that only show real choices. */
export function countBy<T extends string>(
  members: TrainerMemberListItem[],
  key: (member: TrainerMemberListItem) => T
): Map<T, number> {
  const counts = new Map<T, number>();
  for (const member of members) counts.set(key(member), (counts.get(key(member)) ?? 0) + 1);
  return counts;
}

export const isFiltered = (query: MembersQuery) =>
  query.search.trim() !== '' ||
  query.branch !== 'all' ||
  query.status !== 'all' ||
  query.activity !== 'all';

export const STATUS_ORDER: MemberListStatus[] = ['ACTIVE', 'EXPIRING_SOON', 'PENDING', 'EXPIRED'];
export const ACTIVITY_ORDER: MemberActivity[] = ['RECENT', 'INACTIVE', 'NEVER'];
