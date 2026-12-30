'use client';

import type { Locale } from '@/shared/i18n/config';
import { portalTableClasses } from '@/shared/layout/portal/portal-table-parts';
import { TrendLineChart } from '@/shared/ui/trend-line-chart';
import { formatCount, formatPrice } from '@/shared/utils/format-price';
import type { ComputedManagerReports, ReportDateRange } from '../types/manager-reports.types';
import {
  PaymentMethodSplitBar,
  ReportBarComparison,
  ReportEmptyState,
  ReportMetricCard,
  ReportPanel,
} from './report-charts';

const RANGE_LABELS: Record<ReportDateRange, string> = {
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
  '12m': 'Last 12 months',
};

export function MembershipReportTab({
  locale,
  report,
  range,
  isAllBranches,
}: {
  locale: Locale;
  report: ComputedManagerReports['membership'];
  range: ReportDateRange;
  isAllBranches: boolean;
}) {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <ReportMetricCard
          label="Total Active Members"
          value={formatCount(report.activeMembers, locale)}
        />
        <ReportMetricCard
          label="New Registrations"
          value={formatCount(report.newRegistrations, locale)}
          hint={RANGE_LABELS[range]}
        />
        <ReportMetricCard
          label="Expired Memberships"
          value={formatCount(report.expiredMemberships, locale)}
          hint={RANGE_LABELS[range]}
        />
      </div>

      <div className={`grid gap-5 ${isAllBranches ? 'lg:grid-cols-[1.5fr_1fr]' : ''}`}>
        <ReportPanel
          title="Membership Growth Trend"
          subtitle={`Active members · ${RANGE_LABELS[range]}`}
        >
          {report.growthTrend.length >= 2 ? (
            <TrendLineChart
              points={report.growthTrend}
              unit="members"
              ariaLabel="Membership growth trend chart"
              accent="brand"
              height={210}
              viewWidth={640}
            />
          ) : (
            <ReportEmptyState message="Not enough data points to plot a growth trend." />
          )}
        </ReportPanel>

        {isAllBranches && (
          <ReportPanel title="Active Members by Branch" subtitle="With new sign-ups in period">
            <ReportBarComparison
              items={report.branchComparison.map((branch) => ({
                id: branch.branchId,
                label: branch.branchName,
                value: branch.value,
                secondaryText: `+${formatCount(branch.secondaryValue ?? 0, locale)} new`,
              }))}
              formatValue={(value) => formatCount(value, locale)}
              ariaLabel="Active members by branch"
            />
          </ReportPanel>
        )}
      </div>
    </div>
  );
}

export function FinancialReportTab({
  locale,
  report,
  range,
  isAllBranches,
}: {
  locale: Locale;
  report: ComputedManagerReports['financial'];
  range: ReportDateRange;
  isAllBranches: boolean;
}) {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <ReportMetricCard
          label="Total Revenue Collected"
          value={formatPrice(report.totalRevenue, 'ETB', locale)}
          hint={RANGE_LABELS[range]}
        />
        <ReportMetricCard
          label="Cash Revenue"
          value={formatPrice(report.cashRevenue, 'ETB', locale)}
        />
        <ReportMetricCard
          label="Chapa Revenue"
          value={formatPrice(report.chapaRevenue, 'ETB', locale)}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <ReportPanel title="Revenue Trend" subtitle={`Collected ETB · ${RANGE_LABELS[range]}`}>
          {report.revenueTrend.length >= 2 ? (
            <TrendLineChart
              points={report.revenueTrend}
              unit="ETB"
              ariaLabel="Revenue trend chart"
              accent="brand"
              height={210}
              viewWidth={640}
            />
          ) : (
            <ReportEmptyState message="Not enough data points to plot a revenue trend." />
          )}
        </ReportPanel>

        <ReportPanel
          title="Payment Method Distribution"
          subtitle="Cash vs. Chapa share for selected period"
        >
          <PaymentMethodSplitBar
            cashRevenue={report.cashRevenue}
            chapaRevenue={report.chapaRevenue}
            locale={locale}
          />
        </ReportPanel>
      </div>

      {isAllBranches && (
        <ReportPanel title="Revenue by Branch" subtitle={RANGE_LABELS[range]}>
          <ReportBarComparison
            items={report.branchRevenue.map((branch) => ({
              id: branch.branchId,
              label: branch.branchName,
              value: branch.value,
            }))}
            formatValue={(value) => formatPrice(value, 'ETB', locale)}
            ariaLabel="Revenue by branch"
          />
        </ReportPanel>
      )}
    </div>
  );
}

export function AttendanceReportTab({
  locale,
  report,
  range,
  isAllBranches,
}: {
  locale: Locale;
  report: ComputedManagerReports['attendance'];
  range: ReportDateRange;
  isAllBranches: boolean;
}) {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <ReportMetricCard
          label="Total Check-ins"
          value={formatCount(report.totalCheckIns, locale)}
          hint={RANGE_LABELS[range]}
        />
        <ReportMetricCard
          label="Average Daily Attendance"
          value={formatCount(report.averageDailyAttendance, locale)}
          hint="Check-ins per day"
        />
      </div>

      <div className={`grid gap-5 ${isAllBranches ? 'lg:grid-cols-[1.5fr_1fr]' : ''}`}>
        <ReportPanel title="Attendance Trend" subtitle={`Check-ins · ${RANGE_LABELS[range]}`}>
          {report.attendanceTrend.length >= 2 ? (
            <TrendLineChart
              points={report.attendanceTrend}
              unit="visits"
              ariaLabel="Attendance trend chart"
              accent="sky"
              height={210}
              viewWidth={640}
            />
          ) : (
            <ReportEmptyState message="Not enough data points to plot an attendance trend." />
          )}
        </ReportPanel>

        {isAllBranches && (
          <ReportPanel title="Branch Attendance Comparison" subtitle={RANGE_LABELS[range]}>
            <ReportBarComparison
              items={report.branchAttendance.map((branch) => ({
                id: branch.branchId,
                label: branch.branchName,
                value: branch.value,
              }))}
              formatValue={(value) => `${formatCount(value, locale)} check-ins`}
              accentClass="bg-sky-400"
              ariaLabel="Branch attendance comparison"
            />
          </ReportPanel>
        )}
      </div>
    </div>
  );
}

export function TrainerReportTab({
  locale,
  report,
  range,
}: {
  locale: Locale;
  report: ComputedManagerReports['trainers'];
  range: ReportDateRange;
}) {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <ReportMetricCard
          label="Total Active Trainers"
          value={formatCount(report.activeTrainers, locale)}
        />
        <ReportMetricCard
          label="Members Assigned to Trainers"
          value={formatCount(report.assignedMembers, locale)}
        />
        <ReportMetricCard
          label="Appointment Activity"
          value={formatCount(report.appointmentsCount, locale)}
          hint={RANGE_LABELS[range]}
        />
      </div>

      <ReportPanel
        title="Trainer Workload by Branch"
        subtitle="Assigned members per trainer and appointment activity"
      >
        <ReportBarComparison
          items={report.branchWorkload.map((branch) => ({
            id: branch.branchId,
            label: branch.branchName,
            value: branch.assignedMembers,
            secondaryText: `${branch.activeTrainers} trainers · ${branch.membersPerTrainer}/trainer · ${formatCount(branch.appointments, locale)} appts`,
          }))}
          formatValue={(value) => `${formatCount(value, locale)} assigned`}
          accentClass="bg-purple-400"
          ariaLabel="Trainer workload comparison across branches"
        />
      </ReportPanel>
    </div>
  );
}

export function BranchPerformanceTab({
  locale,
  branches,
  range,
}: {
  locale: Locale;
  branches: ComputedManagerReports['branches'];
  range: ReportDateRange;
}) {
  if (branches.length === 0) {
    return <ReportEmptyState message="No branch performance data available for this selection." />;
  }

  return (
    <div className="space-y-5">
      <ReportPanel
        title="Overall Branch Performance Comparison"
        subtitle={`Composite score across members, revenue, and attendance · ${RANGE_LABELS[range]}`}
      >
        <ReportBarComparison
          items={branches.map((branch) => ({
            id: branch.branchId,
            label: branch.branchName,
            value: branch.performanceScore,
            secondaryText: `${formatCount(branch.activeMembers, locale)} members`,
          }))}
          formatValue={(value) => `${value}/100`}
          ariaLabel="Overall branch performance comparison"
        />
      </ReportPanel>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px] border-separate border-spacing-y-2 text-left text-sm">
          <thead>
            <tr className="text-[11px] tracking-[0.08em] text-white/60 uppercase">
              <th scope="col" className={`${portalTableClasses.headCell} pl-5`}>
                Branch
              </th>
              <th scope="col" className={`${portalTableClasses.headCell} px-3 text-right`}>
                Active Members
              </th>
              <th scope="col" className={`${portalTableClasses.headCell} px-3 text-right`}>
                Revenue Collected
              </th>
              <th scope="col" className={`${portalTableClasses.headCell} px-3 text-right`}>
                Total Attendance
              </th>
              <th scope="col" className={`${portalTableClasses.headCell} pr-5 text-right`}>
                Performance
              </th>
            </tr>
          </thead>
          <tbody>
            {branches.map((branch) => (
              <tr key={branch.branchId}>
                <td className={`${portalTableClasses.bodyCell} py-3.5 pl-5 font-medium text-white`}>
                  {branch.branchName}
                </td>
                <td
                  className={`${portalTableClasses.bodyCell} px-3 py-3.5 text-right text-white/90 tabular-nums`}
                >
                  {formatCount(branch.activeMembers, locale)}
                </td>
                <td
                  className={`${portalTableClasses.bodyCell} px-3 py-3.5 text-right font-semibold text-white tabular-nums`}
                >
                  {formatPrice(branch.revenueCollected, 'ETB', locale)}
                </td>
                <td
                  className={`${portalTableClasses.bodyCell} px-3 py-3.5 text-right text-white/90 tabular-nums`}
                >
                  {formatCount(branch.totalAttendance, locale)}
                </td>
                <td
                  className={`${portalTableClasses.bodyCell} py-3.5 pr-5 text-right font-semibold tabular-nums`}
                >
                  <span className="text-brand-300">{branch.performanceScore}/100</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
