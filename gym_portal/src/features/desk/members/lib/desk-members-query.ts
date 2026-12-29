import type { SharedMembershipStatus } from '@/shared/layout/portal/portal-status-pill';
import { matchesMemberCode, matchesMemberPhone } from '@/shared/utils/member-code';
import type {
  DeskMemberRecord,
  DeskMemberSort,
  DeskMembersQuery,
} from '../types/desk-members.types';

export const DESK_MEMBERS_PAGE_SIZE = 8;

export const DEFAULT_DESK_MEMBERS_QUERY: DeskMembersQuery = {
  search: '',
  status: 'all',
  branch: 'all',
  sort: 'name',
  page: 1,
};

export const DESK_STATUS_ORDER: SharedMembershipStatus[] = [
  'ACTIVE',
  'EXPIRING_SOON',
  'PENDING',
  'EXPIRED',
  'CANCELLED',
];

export function matchesDeskMemberSearch(member: DeskMemberRecord, rawSearch: string): boolean {
  const term = rawSearch.trim().toLowerCase();
  if (!term) return true;
  if (member.fullName.toLowerCase().includes(term)) return true;
  if (member.email && member.email.toLowerCase().includes(term)) return true;
  if (matchesMemberPhone(member.phone, term)) return true;
  return matchesMemberCode(member.memberCode, term);
}

const byName = (a: DeskMemberRecord, b: DeskMemberRecord) => a.fullName.localeCompare(b.fullName);

export function sortDeskMembers(
  members: DeskMemberRecord[],
  sort: DeskMemberSort
): DeskMemberRecord[] {
  const copy = [...members];
  if (sort === 'code') {
    return copy.sort((a, b) => a.memberCode.localeCompare(b.memberCode) || byName(a, b));
  }
  if (sort === 'expiry-soonest') {
    return copy.sort(
      (a, b) =>
        (a.daysUntilExpiry ?? Number.POSITIVE_INFINITY) -
          (b.daysUntilExpiry ?? Number.POSITIVE_INFINITY) || byName(a, b)
    );
  }
  return copy.sort(byName);
}

export function applyDeskMembersQuery(
  members: DeskMemberRecord[],
  query: DeskMembersQuery
): DeskMemberRecord[] {
  const filtered = members.filter(
    (member) =>
      matchesDeskMemberSearch(member, query.search) &&
      (query.status === 'all' || member.membershipStatus === query.status) &&
      (query.branch === 'all' || member.branchName === query.branch)
  );
  return sortDeskMembers(filtered, query.sort);
}

export function paginateDeskMembers(
  members: DeskMemberRecord[],
  requestedPage: number,
  pageSize: number = DESK_MEMBERS_PAGE_SIZE
): {
  items: DeskMemberRecord[];
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
} {
  const totalItems = members.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const page = Math.min(Math.max(1, Math.floor(requestedPage) || 1), totalPages);
  const start = (page - 1) * pageSize;
  return {
    items: members.slice(start, start + pageSize),
    page,
    totalPages,
    totalItems,
    pageSize,
  };
}

export function countDeskMembersByStatus(
  members: DeskMemberRecord[]
): Map<SharedMembershipStatus, number> {
  const counts = new Map<SharedMembershipStatus, number>();
  for (const member of members) {
    counts.set(member.membershipStatus, (counts.get(member.membershipStatus) ?? 0) + 1);
  }
  return counts;
}

export function isDeskMembersFiltered(query: DeskMembersQuery): boolean {
  return query.search.trim() !== '' || query.status !== 'all' || query.branch !== 'all';
}
