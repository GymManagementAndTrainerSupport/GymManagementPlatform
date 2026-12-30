export { ManagerReportsContent, ManagerReportsSkeleton } from './components/manager-reports';
export {
  ManagerReportsUnavailableError,
  getManagerReportsDataset,
} from './services/manager-reports.service';
export {
  REPORT_DATE_RANGES,
  REPORT_TABS,
  buildReportCsv,
  computeManagerReports,
  getRangeDayCount,
} from './lib/manager-reports-rules';
export type {
  BranchComparisonItem,
  BranchPerformanceRow,
  ComputedManagerReports,
  ManagerReportsDataset,
  ReportBranchInfo,
  ReportDailyRecord,
  ReportDateRange,
  ReportSeriesPoint,
  ReportTabId,
  ReportTrainerSnapshot,
} from './types/manager-reports.types';
