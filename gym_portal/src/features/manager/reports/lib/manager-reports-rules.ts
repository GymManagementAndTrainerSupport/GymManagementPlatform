import { formatShortDate } from '@/shared/utils/format-date';
import type { Locale } from '@/shared/i18n/config';
import type {
  BranchComparisonItem,
  BranchPerformanceRow,
  ComputedManagerReports,
  ManagerReportsDataset,
  ReportDailyRecord,
  ReportDateRange,
  ReportSeriesPoint,
  ReportTabId,
} from '../types/manager-reports.types';

export const REPORT_DATE_RANGES: readonly {
  value: ReportDateRange;
  label: string;
  days: number;
}[] = [
  { value: '7d', label: 'Last 7 days', days: 7 },
  { value: '30d', label: 'Last 30 days', days: 30 },
  { value: '90d', label: 'Last 90 days', days: 90 },
  { value: '12m', label: 'Last 12 months', days: 365 },
];

export const REPORT_TABS: readonly { id: ReportTabId; label: string; description: string }[] = [
  {
    id: 'membership',
    label: 'Membership Overview',
    description: 'Active membership base, registrations, expirations, and growth trend.',
  },
  {
    id: 'financial',
    label: 'Financial Performance',
    description: 'Collected revenue across branches, trends, and Cash vs. Chapa split.',
  },
  {
    id: 'attendance',
    label: 'Attendance Overview',
    description: 'Total check-ins, daily averages, trends, and branch comparison.',
  },
  {
    id: 'trainers',
    label: 'Trainer Performance',
    description: 'Active trainers, assigned member load, and appointment activity.',
  },
  {
    id: 'branches',
    label: 'Branch Performance',
    description: 'Side-by-side comparison of members, revenue, and attendance.',
  },
];

export function getRangeDayCount(range: ReportDateRange): number {
  return REPORT_DATE_RANGES.find((entry) => entry.value === range)?.days ?? 30;
}

function addDaysUtc(isoDate: string, delta: number): string {
  const date = new Date(`${isoDate}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + delta);
  return date.toISOString().slice(0, 10);
}

function shortAxisLabel(isoDate: string, locale: Locale): string {
  return formatShortDate(isoDate, locale).replace(/,\s*\d{4}$/, '');
}

function monthAxisLabel(monthKey: string, locale: Locale): string {
  const date = new Date(`${monthKey}-15T12:00:00Z`);
  return new Intl.DateTimeFormat(locale === 'am' ? 'am-ET' : 'en-US', {
    month: 'short',
    year: '2-digit',
    timeZone: 'UTC',
  }).format(date);
}

function bucketRecords(
  records: ReportDailyRecord[],
  range: ReportDateRange,
  locale: Locale,
  metric: 'activeMembers' | 'revenue' | 'checkIns'
): ReportSeriesPoint[] {
  if (records.length === 0) return [];

  // Aggregate by date first (so All Branches sums cleanly across locations).
  const byDate = new Map<string, { activeMembers: number; revenue: number; checkIns: number }>();
  for (const row of records) {
    const prev = byDate.get(row.date) ?? { activeMembers: 0, revenue: 0, checkIns: 0 };
    byDate.set(row.date, {
      activeMembers: prev.activeMembers + row.activeMembers,
      revenue: prev.revenue + row.cashRevenue + row.chapaRevenue,
      checkIns: prev.checkIns + row.checkIns,
    });
  }

  const orderedDates = [...byDate.keys()].sort((a, b) => a.localeCompare(b));

  // Daily series for 7d, weekly buckets for 30d & 90d, monthly buckets for 12m.
  if (range === '7d') {
    return orderedDates.map((date) => ({
      id: date,
      label: shortAxisLabel(date, locale),
      fullDateLabel: formatShortDate(date, locale),
      value: byDate.get(date)![metric],
    }));
  }

  if (range === '12m') {
    const byMonth = new Map<string, { activeMembers: number; revenue: number; checkIns: number }>();
    for (const date of orderedDates) {
      const month = date.slice(0, 7);
      const dayVal = byDate.get(date)!;
      const prev = byMonth.get(month) ?? { activeMembers: 0, revenue: 0, checkIns: 0 };
      byMonth.set(month, {
        // Active members is a snapshot: take latest day in month.
        activeMembers: dayVal.activeMembers,
        revenue: prev.revenue + dayVal.revenue,
        checkIns: prev.checkIns + dayVal.checkIns,
      });
    }
    return [...byMonth.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, vals]) => ({
        id: month,
        label: monthAxisLabel(month, locale),
        fullDateLabel: monthAxisLabel(month, locale),
        value: vals[metric],
      }));
  }

  const bucketSize = range === '30d' ? 5 : 10;
  const buckets: ReportSeriesPoint[] = [];
  for (let i = 0; i < orderedDates.length; i += bucketSize) {
    const slice = orderedDates.slice(i, i + bucketSize);
    const start = slice[0];
    const end = slice[slice.length - 1];
    let revenue = 0;
    let checkIns = 0;
    let latestActive = 0;
    for (const date of slice) {
      const dayVal = byDate.get(date)!;
      revenue += dayVal.revenue;
      checkIns += dayVal.checkIns;
      latestActive = dayVal.activeMembers;
    }
    buckets.push({
      id: `${start}-${end}`,
      label: shortAxisLabel(end, locale),
      fullDateLabel: `${shortAxisLabel(start, locale)} – ${shortAxisLabel(end, locale)}`,
      value: metric === 'activeMembers' ? latestActive : metric === 'revenue' ? revenue : checkIns,
    });
  }
  return buckets;
}

/**
 * Computes all five Manager Report categories deterministically for a given date range
 * and optional branch filter (`'all'` or a specific branch ID).
 */
export function computeManagerReports(
  dataset: ManagerReportsDataset,
  options: { range: ReportDateRange; branchId: string; locale?: Locale }
): ComputedManagerReports {
  const locale = options.locale ?? 'en';
  const dayCount = getRangeDayCount(options.range);
  const startDate = addDaysUtc(dataset.referenceDate, -(dayCount - 1));
  const selectedBranchIds =
    options.branchId === 'all'
      ? new Set(dataset.branches.map((branch) => branch.id))
      : new Set([options.branchId]);

  const filteredBranches = dataset.branches.filter((branch) => selectedBranchIds.has(branch.id));
  const filteredRecords = dataset.dailyRecords.filter(
    (record) =>
      selectedBranchIds.has(record.branchId) &&
      record.date >= startDate &&
      record.date <= dataset.referenceDate
  );
  const filteredTrainerSnapshots = dataset.trainerSnapshots.filter((snap) =>
    selectedBranchIds.has(snap.branchId)
  );

  const hasData = filteredRecords.length > 0;

  let newRegistrations = 0;
  let expiredMemberships = 0;
  let cashRevenue = 0;
  let chapaRevenue = 0;
  let totalCheckIns = 0;
  let totalAppointments = 0;

  const branchAgg = new Map<
    string,
    {
      activeMembers: number;
      newRegistrations: number;
      revenue: number;
      checkIns: number;
      appointments: number;
      latestDate: string;
    }
  >();

  for (const branch of filteredBranches) {
    branchAgg.set(branch.id, {
      activeMembers: 0,
      newRegistrations: 0,
      revenue: 0,
      checkIns: 0,
      appointments: 0,
      latestDate: '',
    });
  }

  for (const record of filteredRecords) {
    const rev = record.cashRevenue + record.chapaRevenue;
    newRegistrations += record.newRegistrations;
    expiredMemberships += record.expiredMemberships;
    cashRevenue += record.cashRevenue;
    chapaRevenue += record.chapaRevenue;
    totalCheckIns += record.checkIns;
    totalAppointments += record.appointments;

    const current = branchAgg.get(record.branchId);
    if (current) {
      current.newRegistrations += record.newRegistrations;
      current.revenue += rev;
      current.checkIns += record.checkIns;
      current.appointments += record.appointments;
      if (record.date >= current.latestDate) {
        current.latestDate = record.date;
        current.activeMembers = record.activeMembers;
      }
    }
  }

  const totalRevenue = cashRevenue + chapaRevenue;
  let activeMembers = 0;
  for (const item of branchAgg.values()) {
    activeMembers += item.activeMembers;
  }

  const activeTrainers = filteredTrainerSnapshots.reduce((sum, s) => sum + s.activeTrainers, 0);
  const assignedMembers = filteredTrainerSnapshots.reduce((sum, s) => sum + s.assignedMembers, 0);

  const uniqueDates = new Set(filteredRecords.map((record) => record.date)).size;
  const averageDailyAttendance =
    uniqueDates > 0 ? Math.round((totalCheckIns / uniqueDates) * 10) / 10 : 0;

  const branchMembershipComparison: BranchComparisonItem[] = filteredBranches.map((branch) => ({
    branchId: branch.id,
    branchName: branch.name,
    value: branchAgg.get(branch.id)?.activeMembers ?? 0,
    secondaryValue: branchAgg.get(branch.id)?.newRegistrations ?? 0,
  }));

  const branchRevenue: BranchComparisonItem[] = filteredBranches.map((branch) => ({
    branchId: branch.id,
    branchName: branch.name,
    value: branchAgg.get(branch.id)?.revenue ?? 0,
  }));

  const branchAttendance: BranchComparisonItem[] = filteredBranches.map((branch) => ({
    branchId: branch.id,
    branchName: branch.name,
    value: branchAgg.get(branch.id)?.checkIns ?? 0,
  }));

  const trainerWorkload = filteredBranches.map((branch) => {
    const snap = filteredTrainerSnapshots.find((s) => s.branchId === branch.id);
    const trainersCount = snap?.activeTrainers ?? 0;
    const assigned = snap?.assignedMembers ?? 0;
    return {
      branchId: branch.id,
      branchName: branch.name,
      activeTrainers: trainersCount,
      assignedMembers: assigned,
      membersPerTrainer: trainersCount > 0 ? Math.round((assigned / trainersCount) * 10) / 10 : 0,
      appointments: branchAgg.get(branch.id)?.appointments ?? 0,
    };
  });

  // Relative 0–100 composite performance index weighted equally across members, revenue, and attendance.
  const maxMembers = Math.max(
    1,
    ...filteredBranches.map((b) => branchAgg.get(b.id)?.activeMembers ?? 0)
  );
  const maxRevenue = Math.max(1, ...filteredBranches.map((b) => branchAgg.get(b.id)?.revenue ?? 0));
  const maxAttendance = Math.max(
    1,
    ...filteredBranches.map((b) => branchAgg.get(b.id)?.checkIns ?? 0)
  );

  const branches: BranchPerformanceRow[] = filteredBranches
    .map((branch) => {
      const stats = branchAgg.get(branch.id)!;
      const score = hasData
        ? Math.round(
            ((stats.activeMembers / maxMembers +
              stats.revenue / maxRevenue +
              stats.checkIns / maxAttendance) /
              3) *
              100
          )
        : 0;
      return {
        branchId: branch.id,
        branchName: branch.name,
        activeMembers: stats.activeMembers,
        revenueCollected: stats.revenue,
        totalAttendance: stats.checkIns,
        performanceScore: score,
      };
    })
    .sort((a, b) => b.performanceScore - a.performanceScore);

  return {
    overall: {
      activeMembers,
      revenueCollected: totalRevenue,
      totalCheckIns,
      activeTrainers,
    },
    membership: {
      activeMembers,
      newRegistrations,
      expiredMemberships,
      growthTrend: bucketRecords(filteredRecords, options.range, locale, 'activeMembers'),
      branchComparison: branchMembershipComparison,
    },
    financial: {
      totalRevenue,
      cashRevenue,
      chapaRevenue,
      revenueTrend: bucketRecords(filteredRecords, options.range, locale, 'revenue'),
      branchRevenue,
    },
    attendance: {
      totalCheckIns,
      averageDailyAttendance,
      attendanceTrend: bucketRecords(filteredRecords, options.range, locale, 'checkIns'),
      branchAttendance,
    },
    trainers: {
      activeTrainers,
      assignedMembers,
      appointmentsCount: totalAppointments,
      branchWorkload: trainerWorkload,
    },
    branches,
    hasData,
    dayCount,
  };
}

function csvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Builds a clean CSV string for the currently selected report tab, date range, and branch filter.
 */
export function buildReportCsv(
  tab: ReportTabId,
  computed: ComputedManagerReports,
  context: { range: ReportDateRange; branchLabel: string }
): { filename: string; content: string } {
  const slugBranch = context.branchLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const filename = `report-${tab}-${slugBranch}-${context.range}.csv`;
  const rows: (string | number)[][] = [];

  if (tab === 'membership') {
    rows.push(['Branch', 'Active Members', 'New Registrations']);
    for (const row of computed.membership.branchComparison) {
      rows.push([row.branchName, row.value, row.secondaryValue ?? 0]);
    }
    rows.push(['', '', '']);
    rows.push(['Period', 'Active Members Trend']);
    for (const pt of computed.membership.growthTrend) {
      rows.push([pt.fullDateLabel, pt.value]);
    }
  } else if (tab === 'financial') {
    rows.push(['Branch', 'Revenue Collected (ETB)']);
    for (const row of computed.financial.branchRevenue) {
      rows.push([row.branchName, row.value]);
    }
    rows.push(['', '']);
    rows.push(['Payment Method', 'Revenue (ETB)']);
    rows.push(['Cash', computed.financial.cashRevenue]);
    rows.push(['Chapa', computed.financial.chapaRevenue]);
    rows.push(['', '']);
    rows.push(['Period', 'Revenue Trend (ETB)']);
    for (const pt of computed.financial.revenueTrend) {
      rows.push([pt.fullDateLabel, pt.value]);
    }
  } else if (tab === 'attendance') {
    rows.push(['Branch', 'Total Check-ins']);
    for (const row of computed.attendance.branchAttendance) {
      rows.push([row.branchName, row.value]);
    }
    rows.push(['', '']);
    rows.push(['Period', 'Check-ins Trend']);
    for (const pt of computed.attendance.attendanceTrend) {
      rows.push([pt.fullDateLabel, pt.value]);
    }
  } else if (tab === 'trainers') {
    rows.push([
      'Branch',
      'Active Trainers',
      'Assigned Members',
      'Members per Trainer',
      'Appointments',
    ]);
    for (const row of computed.trainers.branchWorkload) {
      rows.push([
        row.branchName,
        row.activeTrainers,
        row.assignedMembers,
        row.membersPerTrainer,
        row.appointments,
      ]);
    }
  } else {
    rows.push([
      'Branch',
      'Active Members',
      'Revenue Collected (ETB)',
      'Total Attendance',
      'Performance Score',
    ]);
    for (const row of computed.branches) {
      rows.push([
        row.branchName,
        row.activeMembers,
        row.revenueCollected,
        row.totalAttendance,
        row.performanceScore,
      ]);
    }
  }

  const content = rows.map((row) => row.map(csvCell).join(',')).join('\n');
  return { filename, content };
}
