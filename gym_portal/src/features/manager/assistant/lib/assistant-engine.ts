import { computeManagerReports } from '@/features/manager/reports/lib/manager-reports-rules';
import type { ManagerReportsDataset } from '@/features/manager/reports/types/manager-reports.types';
import type {
  AssistantFocusArea,
  BusinessInsight,
  SimulationScenario,
} from '../types/manager-assistant.types';

export const SUGGESTED_ASSISTANT_QUESTIONS: readonly string[] = [
  'Which branch is performing best?',
  'Why has revenue changed this month?',
  'Which branch needs the most attention?',
  'How is membership growth across branches?',
  'What actions could improve membership renewals?',
];

function formatEtb(amount: number): string {
  return `ETB ${Math.round(amount).toLocaleString('en-US')}`;
}

function addDaysUtc(isoDate: string, delta: number): string {
  const d = new Date(`${isoDate}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

interface PeriodStats {
  branchId: string;
  branchName: string;
  activeMembers: number;
  newRegistrations: number;
  expiredMemberships: number;
  revenue: number;
  prevRevenue: number;
  checkIns: number;
  prevCheckIns: number;
  appointments: number;
  activeTrainers: number;
  assignedMembers: number;
}

function gatherPeriodStats(dataset: ManagerReportsDataset, branchId: string): PeriodStats[] {
  const branches =
    branchId === 'all' ? dataset.branches : dataset.branches.filter((b) => b.id === branchId);

  const curStart = addDaysUtc(dataset.referenceDate, -29);
  const prevEnd = addDaysUtc(dataset.referenceDate, -30);
  const prevStart = addDaysUtc(dataset.referenceDate, -59);

  return branches.map((branch) => {
    let activeMembers = 0;
    let latestDate = '';
    let newRegistrations = 0;
    let expiredMemberships = 0;
    let revenue = 0;
    let prevRevenue = 0;
    let checkIns = 0;
    let prevCheckIns = 0;
    let appointments = 0;

    for (const row of dataset.dailyRecords) {
      if (row.branchId !== branch.id) continue;
      if (row.date >= curStart && row.date <= dataset.referenceDate) {
        newRegistrations += row.newRegistrations;
        expiredMemberships += row.expiredMemberships;
        revenue += row.cashRevenue + row.chapaRevenue;
        checkIns += row.checkIns;
        appointments += row.appointments;
        if (row.date >= latestDate) {
          latestDate = row.date;
          activeMembers = row.activeMembers;
        }
      } else if (row.date >= prevStart && row.date <= prevEnd) {
        prevRevenue += row.cashRevenue + row.chapaRevenue;
        prevCheckIns += row.checkIns;
      }
    }

    const snap = dataset.trainerSnapshots.find((s) => s.branchId === branch.id);
    return {
      branchId: branch.id,
      branchName: branch.name,
      activeMembers,
      newRegistrations,
      expiredMemberships,
      revenue,
      prevRevenue,
      checkIns,
      prevCheckIns,
      appointments,
      activeTrainers: snap?.activeTrainers ?? 0,
      assignedMembers: snap?.assignedMembers ?? 0,
    };
  });
}

function pctChange(current: number, previous: number): number {
  if (previous <= 0) return 0;
  return Math.round(((current - previous) / previous) * 100);
}

const FOCUS_TO_SIMULATION: Record<
  Exclude<AssistantFocusArea, 'all'>,
  BusinessInsight['simulationKind']
> = {
  revenue: 'plan_pricing',
  renewals: 'renewal_followup',
  attendance: 'attendance_campaign',
  trainers: 'trainer_rebalance',
};

/**
 * Generates up to 4 concise, data-grounded insights strictly derived from the gym's
 * 30-day metrics compared against the previous 30-day period.
 */
export function deriveBusinessInsights(
  dataset: ManagerReportsDataset,
  branchId: string,
  focusArea: AssistantFocusArea = 'all'
): BusinessInsight[] {
  const stats = gatherPeriodStats(dataset, branchId);
  if (stats.length === 0) return [];

  const insights: BusinessInsight[] = [];

  // 1. Revenue comparison (30d vs prior 30d)
  const revenueSorted = [...stats].sort(
    (a, b) => pctChange(a.revenue, a.prevRevenue) - pctChange(b.revenue, b.prevRevenue)
  );
  const revTarget = revenueSorted[0];
  const revDelta = pctChange(revTarget.revenue, revTarget.prevRevenue);
  insights.push({
    id: `ins-rev-${revTarget.branchId}`,
    priority: revDelta < -5 ? 'high' : revDelta < 0 ? 'medium' : 'info',
    title:
      revDelta < 0
        ? `Revenue dipped at ${revTarget.branchName}`
        : `Revenue pricing opportunity at ${revTarget.branchName}`,
    branchId: revTarget.branchId,
    branchName: revTarget.branchName,
    observation:
      revDelta < 0
        ? `30-day revenue is ${formatEtb(revTarget.revenue)}, down ${Math.abs(revDelta)}% vs. the previous 30 days (${formatEtb(revTarget.prevRevenue)}).`
        : `30-day revenue reached ${formatEtb(revTarget.revenue)} (${revDelta >= 0 ? '+' : ''}${revDelta}% vs. prior 30 days).`,
    whyItMatters:
      revDelta < 0
        ? 'Sustained revenue dips weaken monthly cash flow and may signal fewer renewals.'
        : 'Testing modest pricing adjustments helps protect margins as operating costs rise.',
    recommendedAction:
      revDelta < 0
        ? 'Review recent membership sales and test a pricing or renewal review before next billing cycle.'
        : 'Compare a conservative +5% plan pricing scenario before adjusting public rates.',
    actionLabel: 'Simulate Pricing Review',
    simulationKind: 'plan_pricing',
    dataPoint: `${formatEtb(revTarget.revenue)} (30d)`,
  });

  // 2. Renewal / expiration follow-up opportunity
  const expiryTarget = [...stats].sort((a, b) => b.expiredMemberships - a.expiredMemberships)[0];
  if (expiryTarget.expiredMemberships > 0) {
    insights.push({
      id: `ins-renewal-${expiryTarget.branchId}`,
      priority: expiryTarget.expiredMemberships >= 12 ? 'high' : 'medium',
      title: `Expired memberships at ${expiryTarget.branchName}`,
      branchId: expiryTarget.branchId,
      branchName: expiryTarget.branchName,
      observation: `${expiryTarget.expiredMemberships} memberships expired over the last 30 days while ${expiryTarget.newRegistrations} new members joined.`,
      whyItMatters:
        'Recovering even a portion of lapsed members costs less than acquiring new sign-ups.',
      recommendedAction:
        'Prioritize receptionist renewal follow-ups for members expired within the last 30 days.',
      actionLabel: 'Simulate Follow-ups',
      simulationKind: 'renewal_followup',
      dataPoint: `${expiryTarget.expiredMemberships} expired (30d)`,
    });
  }

  // 3. Attendance comparison across branches (or period shift for single branch)
  if (stats.length > 1) {
    const byEngagement = [...stats].sort(
      (a, b) =>
        a.checkIns / Math.max(1, a.activeMembers) - b.checkIns / Math.max(1, b.activeMembers)
    );
    const lowest = byEngagement[0];
    const highest = byEngagement[byEngagement.length - 1];
    const lowRate = Math.round((lowest.checkIns / Math.max(1, lowest.activeMembers)) * 10) / 10;
    const highRate = Math.round((highest.checkIns / Math.max(1, highest.activeMembers)) * 10) / 10;
    insights.push({
      id: `ins-att-${lowest.branchId}`,
      priority: lowRate < highRate * 0.85 ? 'medium' : 'info',
      title: `Lower attendance rate at ${lowest.branchName}`,
      branchId: lowest.branchId,
      branchName: lowest.branchName,
      observation: `${lowest.branchName} averaged ${lowRate} visits/member (30d) vs. ${highRate} at ${highest.branchName}.`,
      whyItMatters:
        'Members who visit less frequently are noticeably more likely to lapse at renewal.',
      recommendedAction:
        'Review peak operating hours and launch a targeted member engagement campaign.',
      actionLabel: 'Simulate Engagement',
      simulationKind: 'attendance_campaign',
      dataPoint: `${lowest.checkIns.toLocaleString('en-US')} check-ins`,
    });
  } else {
    const only = stats[0];
    const attDelta = pctChange(only.checkIns, only.prevCheckIns);
    insights.push({
      id: `ins-att-${only.branchId}`,
      priority: attDelta < -5 ? 'medium' : 'info',
      title: `Attendance engagement at ${only.branchName}`,
      branchId: only.branchId,
      branchName: only.branchName,
      observation: `${only.checkIns.toLocaleString('en-US')} check-ins recorded in 30 days (${attDelta >= 0 ? '+' : ''}${attDelta}% vs. prior 30 days).`,
      whyItMatters:
        'Consistent weekly attendance strongly supports long-term membership retention.',
      recommendedAction: 'Test a short engagement campaign aimed at off-peak weekday visits.',
      actionLabel: 'Simulate Engagement',
      simulationKind: 'attendance_campaign',
      dataPoint: `${only.checkIns.toLocaleString('en-US')} check-ins`,
    });
  }

  // 4. Trainer workload capacity
  const byLoad = [...stats]
    .filter((s) => s.activeTrainers > 0)
    .sort((a, b) => b.assignedMembers / b.activeTrainers - a.assignedMembers / a.activeTrainers);
  if (byLoad.length > 0) {
    const busiest = byLoad[0];
    const loadRatio = Math.round((busiest.assignedMembers / busiest.activeTrainers) * 10) / 10;
    insights.push({
      id: `ins-trainer-${busiest.branchId}`,
      priority: loadRatio >= 14 ? 'high' : loadRatio >= 10 ? 'medium' : 'info',
      title: `Trainer workload at ${busiest.branchName}`,
      branchId: busiest.branchId,
      branchName: busiest.branchName,
      observation: `${busiest.activeTrainers} active trainers cover ${busiest.assignedMembers} assigned members (${loadRatio} members/trainer) with ${busiest.appointments} appointments in 30 days.`,
      whyItMatters:
        'High client-to-trainer ratios can reduce appointment availability and coaching quality.',
      recommendedAction:
        stats.length > 1
          ? 'Review shifting 1 trainer allocation toward the higher-load branch.'
          : 'Review scheduling balance across active trainers to keep appointments accessible.',
      actionLabel: 'Simulate Rebalance',
      simulationKind: 'trainer_rebalance',
      dataPoint: `${loadRatio} members/trainer`,
    });
  }

  if (focusArea === 'all') return insights.slice(0, 4);
  const targetKind = FOCUS_TO_SIMULATION[focusArea];
  return insights.filter((insight) => insight.simulationKind === targetKind);
}

/**
 * Builds a concise plain-English manager summary strictly from the returned insights.
 */
export function buildAnalysisSummary(
  insights: BusinessInsight[],
  branchLabel: string,
  focusLabel: string
): string {
  if (insights.length === 0) {
    return `No significant issues were detected for ${branchLabel} (${focusLabel}) based on the available 30-day data.`;
  }
  const urgentCount = insights.filter((item) => item.priority === 'high').length;
  const lead = insights[0];
  if (urgentCount > 0) {
    return `${urgentCount} high-priority ${urgentCount === 1 ? 'area needs' : 'areas need'} attention for ${branchLabel}. Start with: ${lead.title}.`;
  }
  return `Analysis complete for ${branchLabel} (${focusLabel}). ${insights.length} practical ${insights.length === 1 ? 'opportunity' : 'opportunities'} found — starting with ${lead.title}.`;
}

/**
 * Computes conservative, read-only simulated projections for an insight action.
 * Never modifies live or mock gym records.
 */
export function buildSimulationScenario(
  dataset: ManagerReportsDataset,
  insight: BusinessInsight
): SimulationScenario {
  const allStats = gatherPeriodStats(dataset, 'all');
  const target = allStats.find((s) => s.branchId === insight.branchId) ?? allStats[0];
  const disclaimer =
    'Estimate only — simulated projection based on current mock data. Actual results vary and no gym records are changed.';

  if (!target) {
    return {
      kind: insight.simulationKind,
      title: insight.actionLabel,
      branchName: insight.branchName,
      summary: 'No current branch metrics are available to run this simulation.',
      assumptions: [],
      disclaimer,
      currentMetrics: [],
      projectedMetrics: [],
    };
  }

  const avgMemberRevenue =
    target.activeMembers > 0 ? Math.round(target.revenue / target.activeMembers) : 2200;

  if (insight.simulationKind === 'renewal_followup') {
    const recovered = Math.max(1, Math.round(target.expiredMemberships * 0.25));
    const addedRevenue = recovered * avgMemberRevenue;
    return {
      kind: 'renewal_followup',
      title: `Renewal Follow-up Simulation · ${target.branchName}`,
      branchName: target.branchName,
      summary:
        'Estimates the potential impact of contacting recently expired members with structured front-desk renewal follow-ups.',
      assumptions: [
        'Assumes a conservative 25% recovery rate on expired memberships from the last 30 days.',
        `Uses the branch’s current implied 30-day revenue per active member (${formatEtb(avgMemberRevenue)}).`,
      ],
      disclaimer,
      currentMetrics: [
        { label: 'Expired (30d)', value: String(target.expiredMemberships) },
        { label: 'Active Members', value: String(target.activeMembers) },
        { label: '30d Revenue', value: formatEtb(target.revenue) },
      ],
      projectedMetrics: [
        {
          label: 'Est. Renewed Members',
          value: String(recovered),
          delta: `~25% recovered`,
        },
        {
          label: 'Est. Active Members',
          value: String(target.activeMembers + recovered),
          delta: `+${recovered}`,
        },
        {
          label: 'Est. 30d Revenue',
          value: formatEtb(target.revenue + addedRevenue),
          delta: `+${formatEtb(addedRevenue)}`,
        },
      ],
    };
  }

  if (insight.simulationKind === 'trainer_rebalance') {
    const currentRatio =
      target.activeTrainers > 0
        ? Math.round((target.assignedMembers / target.activeTrainers) * 10) / 10
        : 0;
    const simulatedTrainers = target.activeTrainers + 1;
    const newRatio = Math.round((target.assignedMembers / simulatedTrainers) * 10) / 10;
    const estApptLift = Math.round(target.appointments * 0.14);
    return {
      kind: 'trainer_rebalance',
      title: `Trainer Capacity Simulation · ${target.branchName}`,
      branchName: target.branchName,
      summary:
        'Shows how adding one trainer shift allocation would balance coaching load and open additional appointment capacity.',
      assumptions: [
        'Models reassigning +1 active trainer allocation to this branch (no staff account changes made).',
        'Assumes roughly +14% estimated appointment slot availability.',
      ],
      disclaimer,
      currentMetrics: [
        { label: 'Active Trainers', value: String(target.activeTrainers) },
        { label: 'Members / Trainer', value: String(currentRatio) },
        { label: 'Appointments (30d)', value: String(target.appointments) },
      ],
      projectedMetrics: [
        { label: 'Simulated Trainers', value: String(simulatedTrainers), delta: '+1 allocated' },
        {
          label: 'Est. Members / Trainer',
          value: String(newRatio),
          delta: `${(newRatio - currentRatio).toFixed(1)}`,
        },
        {
          label: 'Est. Appointments (30d)',
          value: String(target.appointments + estApptLift),
          delta: `+${estApptLift}`,
        },
      ],
    };
  }

  if (insight.simulationKind === 'attendance_campaign') {
    const liftedCheckIns = Math.round(target.checkIns * 1.12);
    const curDaily = Math.round((target.checkIns / 30) * 10) / 10;
    const nextDaily = Math.round((liftedCheckIns / 30) * 10) / 10;
    return {
      kind: 'attendance_campaign',
      title: `Engagement Campaign Simulation · ${target.branchName}`,
      branchName: target.branchName,
      summary:
        'Estimates attendance lift from running a 30-day off-peak check-in challenge and reminder campaign.',
      assumptions: [
        'Applies a modest +12% estimated lift in total monthly check-ins.',
        'Does not account for seasonal holidays or unexpected closures.',
      ],
      disclaimer,
      currentMetrics: [
        { label: 'Total Check-ins (30d)', value: target.checkIns.toLocaleString('en-US') },
        { label: 'Avg. Daily Check-ins', value: String(curDaily) },
        {
          label: 'Visits / Member',
          value: (target.checkIns / Math.max(1, target.activeMembers)).toFixed(1),
        },
      ],
      projectedMetrics: [
        {
          label: 'Est. Check-ins (30d)',
          value: liftedCheckIns.toLocaleString('en-US'),
          delta: `+${(liftedCheckIns - target.checkIns).toLocaleString('en-US')}`,
        },
        {
          label: 'Est. Avg. Daily',
          value: String(nextDaily),
          delta: `+${(nextDaily - curDaily).toFixed(1)}`,
        },
        {
          label: 'Est. Visits / Member',
          value: (liftedCheckIns / Math.max(1, target.activeMembers)).toFixed(1),
          delta: '+12%',
        },
      ],
    };
  }

  // plan_pricing
  const retainedMembers = Math.round(target.activeMembers * 0.98);
  const projectedRevenue = Math.round(target.revenue * 1.05 * 0.98);
  const netDelta = projectedRevenue - target.revenue;
  return {
    kind: 'plan_pricing',
    title: `Pricing Adjustment Simulation · ${target.branchName}`,
    branchName: target.branchName,
    summary:
      'Compares current 30-day revenue against a hypothetical +5% plan adjustment accounting for modest price sensitivity.',
    assumptions: [
      'Assumes a +5% average price change applied to new sales and renewals.',
      'Models a conservative 2% member churn sensitivity.',
    ],
    disclaimer,
    currentMetrics: [
      { label: 'Active Members', value: String(target.activeMembers) },
      { label: '30d Revenue', value: formatEtb(target.revenue) },
      { label: 'Avg. Rev / Member', value: formatEtb(avgMemberRevenue) },
    ],
    projectedMetrics: [
      {
        label: 'Est. Retained Members',
        value: String(retainedMembers),
        delta: `${retainedMembers - target.activeMembers}`,
      },
      {
        label: 'Est. 30d Revenue',
        value: formatEtb(projectedRevenue),
        delta: `${netDelta >= 0 ? '+' : ''}${formatEtb(netDelta)}`,
      },
      {
        label: 'Est. Rev / Member',
        value: formatEtb(avgMemberRevenue * 1.05),
        delta: '+5%',
      },
    ],
  };
}

/**
 * Answers manager questions strictly from available gym report data without fabricating
 * private details or ungrounded claims.
 */
export function answerAssistantQuestion(
  dataset: ManagerReportsDataset,
  branchId: string,
  question: string
): { answer: string; basis: string } {
  const q = question.trim().toLowerCase();
  const reports = computeManagerReports(dataset, { range: '30d', branchId });
  const stats = gatherPeriodStats(dataset, branchId);
  const branchLabel =
    branchId === 'all'
      ? 'All Branches'
      : (dataset.branches.find((b) => b.id === branchId)?.name ?? 'Selected Branch');

  if (!reports.hasData || stats.length === 0) {
    return {
      answer:
        'There is not enough gym performance data available for this branch selection to answer accurately.',
      basis: `${branchLabel} · No records`,
    };
  }

  if (q.includes('best') || q.includes('top') || q.includes('highest')) {
    const top = reports.branches[0];
    return {
      answer: `${top.branchName} leads with a performance score of ${top.performanceScore}/100 over the last 30 days: ${top.activeMembers} active members, ${formatEtb(top.revenueCollected)} in revenue, and ${top.totalAttendance.toLocaleString('en-US')} check-ins.`,
      basis: `30-day branch metrics · ${branchLabel}`,
    };
  }

  if (q.includes('attention') || q.includes('worst') || q.includes('lag') || q.includes('weak')) {
    const ranked = [...reports.branches].sort((a, b) => a.performanceScore - b.performanceScore);
    const lowest = ranked[0];
    const insight = deriveBusinessInsights(dataset, lowest.branchId)[0];
    return {
      answer: `${lowest.branchName} needs the closest attention (score ${lowest.performanceScore}/100, ${lowest.activeMembers} active members, ${formatEtb(lowest.revenueCollected)} revenue). ${insight ? insight.recommendedAction : 'Review its renewal follow-ups and attendance trend.'}`,
      basis: `30-day comparison · ${branchLabel}`,
    };
  }

  if (q.includes('revenue') || q.includes('money') || q.includes('income') || q.includes('sales')) {
    const totalNow = stats.reduce((sum, s) => sum + s.revenue, 0);
    const totalPrev = stats.reduce((sum, s) => sum + s.prevRevenue, 0);
    const delta = pctChange(totalNow, totalPrev);
    const cashPct = totalNow > 0 ? Math.round((reports.financial.cashRevenue / totalNow) * 100) : 0;
    const chapaPct = 100 - cashPct;
    return {
      answer: `Over the last 30 days, ${branchLabel} collected ${formatEtb(totalNow)} (${delta >= 0 ? '+' : ''}${delta}% vs. ${formatEtb(totalPrev)} in the prior 30 days). Payment mix is ${chapaPct}% Chapa and ${cashPct}% Cash. Recommendation: ${delta < 0 ? 'check expired memberships and test renewal follow-ups.' : 'maintain follow-up discipline to sustain renewal momentum.'}`,
      basis: `30-day vs. prior 30-day revenue · ${branchLabel}`,
    };
  }

  if (q.includes('growth') || q.includes('member')) {
    const summaryLines = stats
      .map(
        (s) =>
          `${s.branchName}: ${s.activeMembers} active (+${s.newRegistrations} new, ${s.expiredMemberships} expired)`
      )
      .join('; ');
    return {
      answer: `Membership snapshot (last 30 days): ${summaryLines}. Total active: ${reports.membership.activeMembers}.`,
      basis: `30-day membership data · ${branchLabel}`,
    };
  }

  if (q.includes('renew') || q.includes('expir') || q.includes('churn') || q.includes('retain')) {
    const expired = reports.membership.expiredMemberships;
    const estRecovered = Math.max(1, Math.round(expired * 0.25));
    return {
      answer: `${expired} memberships expired in the last 30 days across ${branchLabel}. Focus front-desk follow-ups on members whose plans lapsed recently and monitor low-attendance members early. At a conservative 25% recovery estimate, that could retain roughly ${estRecovered} members (use Simulate Follow-ups above to inspect the projection).`,
      basis: `30-day expiration data · ${branchLabel}`,
    };
  }

  if (q.includes('trainer') || q.includes('coach') || q.includes('appointment')) {
    const lines = reports.trainers.branchWorkload
      .map(
        (w) =>
          `${w.branchName}: ${w.activeTrainers} trainers, ${w.assignedMembers} assigned (${w.membersPerTrainer}/trainer), ${w.appointments} appts`
      )
      .join('; ');
    return {
      answer: `Trainer capacity (30 days): ${lines}.`,
      basis: `Trainer snapshot & appointments · ${branchLabel}`,
    };
  }

  if (q.includes('attendance') || q.includes('check-in') || q.includes('visit')) {
    return {
      answer: `${branchLabel} logged ${reports.attendance.totalCheckIns.toLocaleString('en-US')} check-ins over the last 30 days (avg. ${reports.attendance.averageDailyAttendance}/day).`,
      basis: `30-day attendance · ${branchLabel}`,
    };
  }

  return {
    answer: `I can analyze performance using your gym’s 30-day metrics for ${branchLabel} — ask about top branches, revenue changes, membership growth, renewals, attendance, or trainer workload. I do not have access to private member notes or individual payment details here.`,
    basis: `Available scope · ${branchLabel}`,
  };
}
