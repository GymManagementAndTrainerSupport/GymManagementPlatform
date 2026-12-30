'use client';

import { useMemo, useRef, useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { portalFieldSurface } from '@/shared/layout/portal/portal-styles';
import { DownloadIcon } from '@/shared/ui/icons';
import { formatCount, formatPrice } from '@/shared/utils/format-price';
import {
  REPORT_DATE_RANGES,
  REPORT_TABS,
  buildReportCsv,
  computeManagerReports,
} from '../lib/manager-reports-rules';
import type {
  ManagerReportsDataset,
  ReportDateRange,
  ReportTabId,
} from '../types/manager-reports.types';
import { ReportEmptyState, ReportMetricCard } from './report-charts';
import {
  AttendanceReportTab,
  BranchPerformanceTab,
  FinancialReportTab,
  MembershipReportTab,
  TrainerReportTab,
} from './report-tab-panels';

function resolveInitialTab(raw?: string): ReportTabId {
  switch (raw) {
    case 'membership':
    case 'financial':
    case 'attendance':
    case 'trainers':
    case 'branches':
      return raw;
    case 'operational':
      return 'branches';
    default:
      return 'membership';
  }
}

export function ManagerReportsExplorer({
  locale,
  dataset,
  initialTab,
}: {
  locale: Locale;
  dataset: ManagerReportsDataset;
  initialTab?: string;
}) {
  const [range, setRange] = useState<ReportDateRange>('30d');
  const [branchId, setBranchId] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<ReportTabId>(() => resolveInitialTab(initialTab));
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const computed = useMemo(
    () => computeManagerReports(dataset, { range, branchId, locale }),
    [dataset, range, branchId, locale]
  );

  const isAllBranches = branchId === 'all';
  const branchLabel = isAllBranches
    ? 'All Branches'
    : (dataset.branches.find((branch) => branch.id === branchId)?.name ?? 'Selected Branch');

  const activeTabMeta = REPORT_TABS.find((tab) => tab.id === activeTab) ?? REPORT_TABS[0];

  const handleExportCsv = () => {
    const { filename, content } = buildReportCsv(activeTab, computed, { range, branchLabel });
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setExportNotice(`Exported ${activeTabMeta.label} (${branchLabel}, ${range}).`);
  };

  return (
    <div className="space-y-6 py-1 sm:py-2">
      {/* Compact intro + global filters & export */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-base font-semibold text-white">Performance Overview</h2>
          <p className="mt-0.5 text-xs text-white/60">
            Historical trends and branch comparisons across{' '}
            <strong className="font-medium text-white/85">{branchLabel}</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-2.5">
          <div>
            <label
              htmlFor="reports-date-range"
              className="mb-1 block text-[10px] font-semibold tracking-[0.08em] text-white/55 uppercase"
            >
              Date Range
            </label>
            <select
              id="reports-date-range"
              value={range}
              onChange={(event) => {
                setRange(event.target.value as ReportDateRange);
                setExportNotice(null);
              }}
              className={`${portalFieldSurface} h-10 px-3 text-sm`}
            >
              {REPORT_DATE_RANGES.map((option) => (
                <option key={option.value} value={option.value} className="bg-zinc-900">
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="reports-branch-filter"
              className="mb-1 block text-[10px] font-semibold tracking-[0.08em] text-white/55 uppercase"
            >
              Branch
            </label>
            <select
              id="reports-branch-filter"
              value={branchId}
              onChange={(event) => {
                setBranchId(event.target.value);
                setExportNotice(null);
              }}
              className={`${portalFieldSurface} h-10 px-3 text-sm`}
            >
              <option value="all" className="bg-zinc-900">
                All Branches
              </option>
              {dataset.branches.map((branch) => (
                <option key={branch.id} value={branch.id} className="bg-zinc-900">
                  {branch.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            disabled={!computed.hasData}
            onClick={handleExportCsv}
            className="focus-visible:outline-brand-400 inline-flex h-10 items-center justify-center gap-2 border border-white/20 bg-black/30 px-3.5 text-sm font-semibold text-white hover:border-white/40 hover:bg-white/10 focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <DownloadIcon className="size-4" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {exportNotice && (
        <div
          role="status"
          className="border-brand-400/35 bg-brand-400/10 flex items-center justify-between gap-3 border px-4 py-2.5 text-xs text-white"
        >
          <span>{exportNotice}</span>
          <button
            type="button"
            onClick={() => setExportNotice(null)}
            className="shrink-0 font-semibold text-white/75 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Compact overall summary */}
      <section
        aria-label="Overall report summary"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <ReportMetricCard
          label="Active Members"
          value={formatCount(computed.overall.activeMembers, locale)}
        />
        <ReportMetricCard
          label="Revenue Collected"
          value={formatPrice(computed.overall.revenueCollected, 'ETB', locale)}
        />
        <ReportMetricCard
          label="Total Check-ins"
          value={formatCount(computed.overall.totalCheckIns, locale)}
        />
        <ReportMetricCard
          label="Active Trainers"
          value={formatCount(computed.overall.activeTrainers, locale)}
        />
      </section>

      {/* Five report category tabs */}
      <div className="space-y-5">
        <nav aria-label="Report categories" className="overflow-x-auto border-b border-white/15">
          <div
            role="tablist"
            aria-label="Report categories"
            onKeyDown={(event) => {
              const currentIndex = REPORT_TABS.findIndex((tab) => tab.id === activeTab);
              const last = REPORT_TABS.length - 1;
              let nextIndex = currentIndex;
              if (event.key === 'ArrowRight')
                nextIndex = currentIndex === last ? 0 : currentIndex + 1;
              else if (event.key === 'ArrowLeft')
                nextIndex = currentIndex === 0 ? last : currentIndex - 1;
              else if (event.key === 'Home') nextIndex = 0;
              else if (event.key === 'End') nextIndex = last;
              else return;
              event.preventDefault();
              setActiveTab(REPORT_TABS[nextIndex].id);
              setExportNotice(null);
              tabRefs.current[nextIndex]?.focus();
            }}
            className="flex min-w-max gap-1"
          >
            {REPORT_TABS.map((tab, index) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  id={`report-tab-${tab.id}`}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  aria-controls={`report-panel-${tab.id}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setExportNotice(null);
                  }}
                  className={`focus-visible:outline-brand-400 border-b-2 px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 ${
                    selected
                      ? 'border-brand-400 text-white'
                      : 'border-transparent text-white/60 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </nav>

        <div
          id={`report-panel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`report-tab-${activeTab}`}
        >
          {!computed.hasData ? (
            <ReportEmptyState message="No report data is available for the selected branch and date range." />
          ) : (
            <>
              {activeTab === 'membership' && (
                <MembershipReportTab
                  locale={locale}
                  report={computed.membership}
                  range={range}
                  isAllBranches={isAllBranches}
                />
              )}
              {activeTab === 'financial' && (
                <FinancialReportTab
                  locale={locale}
                  report={computed.financial}
                  range={range}
                  isAllBranches={isAllBranches}
                />
              )}
              {activeTab === 'attendance' && (
                <AttendanceReportTab
                  locale={locale}
                  report={computed.attendance}
                  range={range}
                  isAllBranches={isAllBranches}
                />
              )}
              {activeTab === 'trainers' && (
                <TrainerReportTab locale={locale} report={computed.trainers} range={range} />
              )}
              {activeTab === 'branches' && (
                <BranchPerformanceTab locale={locale} branches={computed.branches} range={range} />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
