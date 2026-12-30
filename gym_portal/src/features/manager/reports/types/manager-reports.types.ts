export type ReportDateRange = '7d' | '30d' | '90d' | '12m';

export type ReportTabId = 'membership' | 'financial' | 'attendance' | 'trainers' | 'branches';

export interface ReportBranchInfo {
  id: string;
  name: string;
}

export interface ReportDailyRecord {
  /** YYYY-MM-DD */
  date: string;
  branchId: string;
  activeMembers: number;
  newRegistrations: number;
  expiredMemberships: number;
  cashRevenue: number;
  chapaRevenue: number;
  checkIns: number;
  appointments: number;
}

export interface ReportTrainerSnapshot {
  branchId: string;
  activeTrainers: number;
  assignedMembers: number;
}

export interface ManagerReportsDataset {
  gym: { id: string; name: string };
  branches: ReportBranchInfo[];
  dailyRecords: ReportDailyRecord[];
  trainerSnapshots: ReportTrainerSnapshot[];
  referenceDate: string;
  source: 'mock' | 'api';
}

export interface ReportSeriesPoint {
  id: string;
  label: string;
  fullDateLabel: string;
  value: number;
}

export interface BranchComparisonItem {
  branchId: string;
  branchName: string;
  value: number;
  secondaryValue?: number;
}

export interface OverallReportSummary {
  activeMembers: number;
  revenueCollected: number;
  totalCheckIns: number;
  activeTrainers: number;
}

export interface MembershipReportData {
  activeMembers: number;
  newRegistrations: number;
  expiredMemberships: number;
  growthTrend: ReportSeriesPoint[];
  branchComparison: BranchComparisonItem[];
}

export interface FinancialReportData {
  totalRevenue: number;
  cashRevenue: number;
  chapaRevenue: number;
  revenueTrend: ReportSeriesPoint[];
  branchRevenue: BranchComparisonItem[];
}

export interface AttendanceReportData {
  totalCheckIns: number;
  averageDailyAttendance: number;
  attendanceTrend: ReportSeriesPoint[];
  branchAttendance: BranchComparisonItem[];
}

export interface TrainerReportData {
  activeTrainers: number;
  assignedMembers: number;
  appointmentsCount: number;
  branchWorkload: Array<{
    branchId: string;
    branchName: string;
    activeTrainers: number;
    assignedMembers: number;
    membersPerTrainer: number;
    appointments: number;
  }>;
}

export interface BranchPerformanceRow {
  branchId: string;
  branchName: string;
  activeMembers: number;
  revenueCollected: number;
  totalAttendance: number;
  performanceScore: number;
}

export interface ComputedManagerReports {
  overall: OverallReportSummary;
  membership: MembershipReportData;
  financial: FinancialReportData;
  attendance: AttendanceReportData;
  trainers: TrainerReportData;
  branches: BranchPerformanceRow[];
  hasData: boolean;
  dayCount: number;
}
