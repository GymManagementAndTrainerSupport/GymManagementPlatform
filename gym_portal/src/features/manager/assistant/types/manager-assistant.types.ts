import type { ManagerReportsDataset } from '@/features/manager/reports/types/manager-reports.types';

export type AssistantInsightPriority = 'high' | 'medium' | 'info';

export type AssistantFocusArea = 'all' | 'revenue' | 'renewals' | 'attendance' | 'trainers';

export type AssistantSimulationKind =
  'renewal_followup' | 'trainer_rebalance' | 'attendance_campaign' | 'plan_pricing';

export interface BusinessInsight {
  id: string;
  priority: AssistantInsightPriority;
  title: string;
  branchId: string;
  branchName: string;
  observation: string;
  whyItMatters: string;
  recommendedAction: string;
  actionLabel: string;
  simulationKind: AssistantSimulationKind;
  dataPoint: string;
}

export interface SimulationMetricRow {
  label: string;
  value: string;
  delta?: string;
}

export interface SimulationScenario {
  kind: AssistantSimulationKind;
  title: string;
  branchName: string;
  summary: string;
  assumptions: string[];
  disclaimer: string;
  currentMetrics: SimulationMetricRow[];
  projectedMetrics: SimulationMetricRow[];
}

export interface AssistantChatMessage {
  id: string;
  role: 'manager' | 'assistant';
  content: string;
  basis?: string;
  timestamp: string;
}

export interface ManagerAssistantData {
  gym: { id: string; name: string };
  branches: Array<{ id: string; name: string }>;
  dataset: ManagerReportsDataset;
  analyzedAt: string;
  source: 'mock' | 'api';
}
