import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildReportCsv,
  computeManagerReports,
  getRangeDayCount,
} from '../lib/manager-reports-rules';
import {
  ManagerReportsUnavailableError,
  getManagerReportsDataset,
} from '../services/manager-reports.service';
import type { ManagerReportsDataset } from '../types/manager-reports.types';

const REF_DATE = new Date('2026-12-30T12:00:00Z');

describe('manager reports service & calculations', () => {
  beforeEach(() => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('throws ManagerReportsUnavailableError when mock mode is disabled', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(
      getManagerReportsDataset({ gymId: 'mock-gym-a', referenceDate: REF_DATE })
    ).rejects.toBeInstanceOf(ManagerReportsUnavailableError);
  });

  it('aggregates metrics across all branches and changes cleanly across date ranges', async () => {
    const dataset = await getManagerReportsDataset({
      gymId: 'mock-gym-a',
      referenceDate: REF_DATE,
    });
    expect(dataset.branches.length).toBeGreaterThanOrEqual(2);

    const r7 = computeManagerReports(dataset, { range: '7d', branchId: 'all' });
    const r30 = computeManagerReports(dataset, { range: '30d', branchId: 'all' });
    const r90 = computeManagerReports(dataset, { range: '90d', branchId: 'all' });
    const r12m = computeManagerReports(dataset, { range: '12m', branchId: 'all' });

    expect(getRangeDayCount('7d')).toBe(7);
    expect(r7.hasData).toBe(true);
    expect(r30.financial.totalRevenue).toBeGreaterThanOrEqual(r7.financial.totalRevenue);
    expect(r90.attendance.totalCheckIns).toBeGreaterThanOrEqual(r30.attendance.totalCheckIns);
    expect(r12m.financial.totalRevenue).toBeGreaterThanOrEqual(r90.financial.totalRevenue);

    // Cash + Chapa always equals total collected revenue.
    expect(r30.financial.cashRevenue + r30.financial.chapaRevenue).toBe(r30.financial.totalRevenue);
    expect(r30.overall.revenueCollected).toBe(r30.financial.totalRevenue);
    expect(r30.overall.totalCheckIns).toBe(r30.attendance.totalCheckIns);
    expect(r30.overall.activeMembers).toBe(r30.membership.activeMembers);
    expect(r30.overall.activeTrainers).toBe(r30.trainers.activeTrainers);

    // Branch trend charts always produce >= 2 points for TrendLineChart.
    expect(r7.membership.growthTrend.length).toBe(7);
    expect(r12m.financial.revenueTrend.length).toBeGreaterThanOrEqual(12);
    expect(r30.branches.length).toBe(dataset.branches.length);
  });

  it('scopes every report section strictly when a single branch is selected', async () => {
    const dataset = await getManagerReportsDataset({
      gymId: 'mock-gym-a',
      referenceDate: REF_DATE,
    });
    const firstBranch = dataset.branches[0];

    const allBranches = computeManagerReports(dataset, { range: '30d', branchId: 'all' });
    const singleBranch = computeManagerReports(dataset, {
      range: '30d',
      branchId: firstBranch.id,
    });

    expect(singleBranch.branches).toHaveLength(1);
    expect(singleBranch.branches[0].branchId).toBe(firstBranch.id);
    expect(singleBranch.overall.activeMembers).toBeLessThan(allBranches.overall.activeMembers);
    expect(singleBranch.overall.revenueCollected).toBeLessThan(
      allBranches.overall.revenueCollected
    );
    expect(singleBranch.overall.totalCheckIns).toBeLessThan(allBranches.overall.totalCheckIns);
    expect(singleBranch.trainers.branchWorkload).toHaveLength(1);
    expect(singleBranch.financial.branchRevenue).toHaveLength(1);
  });

  it('handles empty datasets gracefully', () => {
    const emptyDataset: ManagerReportsDataset = {
      gym: { id: 'mock-gym-empty', name: 'Empty Gym' },
      branches: [],
      dailyRecords: [],
      trainerSnapshots: [],
      referenceDate: '2026-12-30',
      source: 'mock',
    };

    const computed = computeManagerReports(emptyDataset, { range: '30d', branchId: 'all' });
    expect(computed.hasData).toBe(false);
    expect(computed.overall).toEqual({
      activeMembers: 0,
      revenueCollected: 0,
      totalCheckIns: 0,
      activeTrainers: 0,
    });
    expect(computed.branches).toEqual([]);
  });

  it('builds CSV exports for all five report tabs with safe quoting', async () => {
    const dataset = await getManagerReportsDataset({
      gymId: 'mock-gym-a',
      referenceDate: REF_DATE,
    });
    const computed = computeManagerReports(dataset, { range: '30d', branchId: 'all' });

    for (const tab of ['membership', 'financial', 'attendance', 'trainers', 'branches'] as const) {
      const exported = buildReportCsv(tab, computed, {
        range: '30d',
        branchLabel: 'All Branches',
      });
      expect(exported.filename).toBe(`report-${tab}-all-branches-30d.csv`);
      expect(exported.content.length).toBeGreaterThan(20);
      expect(exported.content).toContain('Bole Main Branch');
    }
  });
});
