// ⚠️ DEVELOPMENT MOCK DATA — attendance check-ins coherent with Member Dashboard
// (`11 monthlyVisits` over the last 30 days) and spanning ~110 days.
import type { MemberAttendanceRecord } from '../types/member-progress.types';

function daysAgoCheckIn(now: Date, daysBack: number, hour = 8): string {
  const copy = new Date(now);
  copy.setUTCHours(hour, 15, 0, 0);
  copy.setUTCDate(copy.getUTCDate() - daysBack);
  return copy.toISOString();
}

const CHECK_IN_DAY_OFFSETS: readonly number[] = [
  // Last 30 days: 11 check-ins (coherent with Member Dashboard monthlyVisits = 11)
  1, 3, 5, 7, 10, 12, 15, 18, 21, 24, 27,
  // 31–90 days ago: 18 check-ins
  31, 34, 37, 40, 44, 47, 50, 54, 57, 61, 64, 68, 72, 75, 79, 82, 85, 88,
  // 91–112 days ago: 6 check-ins
  93, 96, 100, 104, 108, 111,
];

export function createMockAttendanceRecords(
  options: {
    memberId?: string;
    gymId?: string;
    branchName?: string;
    referenceDate?: Date;
  } = {}
): MemberAttendanceRecord[] {
  const now = options.referenceDate ?? new Date();
  const memberId = options.memberId ?? 'demo-user-member';
  const gymId = options.gymId ?? 'mock-gym-a';
  const branchName = options.branchName ?? 'Bole Main Branch';

  const records: MemberAttendanceRecord[] = CHECK_IN_DAY_OFFSETS.map((daysBack, idx) => ({
    id: `matt-${idx + 1}`,
    memberId,
    gymId,
    checkInAt: daysAgoCheckIn(now, daysBack, idx % 2 === 0 ? 8 : 17),
    branchName: idx % 5 === 0 ? 'Kazanchis Branch' : branchName,
  }));

  // Out-of-scope check-in to validate strict member/gym isolation
  records.push({
    id: 'matt-other-member',
    memberId: 'other-member-901',
    gymId,
    checkInAt: daysAgoCheckIn(now, 2, 9),
    branchName,
  });

  return records;
}
