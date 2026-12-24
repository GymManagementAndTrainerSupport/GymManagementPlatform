// ⚠️ DEVELOPMENT SAMPLE DATA — branch check-in history for the demo trainer's assigned
// members so AI Progress Insights (FR-AI-09) can analyze attendance consistency alongside
// workout logs and body measurements.
import type { AttendanceCheckInRecord } from '../types/ai-progress-insights.types';

function daysAgo(now: Date, days: number, hour = 17): string {
  const copy = new Date(now);
  copy.setUTCHours(hour, 0, 0, 0);
  copy.setUTCDate(copy.getUTCDate() - days);
  return copy.toISOString();
}

export function createMockMemberAttendance(
  options: { trainerId?: string; gymId?: string; referenceDate?: Date } = {}
): AttendanceCheckInRecord[] {
  const now = options.referenceDate ?? new Date();
  const trainerId = options.trainerId ?? 'demo-user-trainer';
  const gymId = options.gymId ?? 'mock-gym-a';

  const visits = (
    memberId: string,
    branchName: string,
    daysList: number[],
    owner = trainerId
  ): AttendanceCheckInRecord[] =>
    daysList.map((d, idx) => ({
      id: `att-${memberId}-${idx + 1}`,
      trainerId: owner,
      gymId,
      memberId,
      branchName,
      checkedInAt: daysAgo(now, d, 17),
    }));

  return [
    // Selamawit Bekele (mem-101) — clear improvement: 3 visits in prior 14d -> 6 visits in latest 14d
    ...visits('mem-101', 'Bole Main Branch', [1, 3, 5, 8, 10, 12, 18, 23, 27]),

    // Dawit Tesfaye (mem-102) — steady attendance: 5 visits in prior 14d -> 5 visits in latest 14d
    ...visits('mem-102', 'Bole Main Branch', [2, 4, 7, 9, 13, 16, 19, 21, 24, 27]),

    // Hanna Girma (mem-103) — older activity (outside 30d)
    ...visits('mem-103', 'Kazanchis Branch', [34, 38, 45, 52]),

    // Biniyam Tadesse (mem-104) — single visit only (insufficient historical data)
    ...visits('mem-104', 'Bole Main Branch', [19]),

    // Ruth Alemayehu (mem-105) — inconsistent drop: 4 visits in prior 14d -> 1 visit in latest 14d
    ...visits('mem-105', 'Kazanchis Branch', [14, 17, 21, 24, 27]),

    // Natnael Kebede (mem-106) — steady high attendance
    ...visits('mem-106', 'Bole Main Branch', [1, 4, 6, 9, 11, 16, 20, 24, 28]),

    // Liya Hailu (mem-107) — good fat-loss adherence
    ...visits('mem-107', 'Kazanchis Branch', [2, 5, 9, 12, 17, 22, 26]),

    // Ermias Desta (mem-108) — minimal activity (2 visits)
    ...visits('mem-108', 'Bole Main Branch', [4, 15]),

    // Excluded out-of-scope member
    ...visits('mem-901', 'Bole Main Branch', [1, 5, 10], 'demo-user-other-trainer'),
  ];
}
