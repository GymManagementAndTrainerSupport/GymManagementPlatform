import type { ProgressTimeRange } from './member-progress.types';

// Domain types for concise, actionable AI Progress Insights (SRS v2.0 FR-AI-09).
// Insights avoid repeating raw statistics already shown in Progress Details.

export type AttendanceCheckInRecord = {
  id: string;
  trainerId: string;
  gymId: string;
  memberId: string;
  checkedInAt: string;
  branchName: string;
};

export type InsightPriority = 'POSITIVE' | 'ATTENTION' | 'FOLLOW_UP';

export type ActionableProgressInsight = {
  id: string;
  title: string;
  /** Concise interpretation of what the trainer should pay attention to. */
  interpretation: string;
  /** Specific recommended action or follow-up question when relevant. */
  actionOrQuestion?: string | null;
  priority: InsightPriority;
  isPlateau?: boolean;
};

export type AiProgressInsightsReport = {
  id: string;
  memberId: string;
  memberName: string;
  range: ProgressTimeRange;
  generatedAt: string;
  /** Explicitly identifies demo analysis output so it is never mistaken for live AI. */
  isDemo: true;
  insights: ActionableProgressInsight[];
};

export type AiProgressInsightsResponse =
  | { ok: true; status: 'ready'; report: AiProgressInsightsReport }
  | { ok: true; status: 'no_meaningful_insights'; reason: string }
  | { ok: true; status: 'insufficient_data'; reason: string }
  | { ok: false; code: 'NOT_ASSIGNED' | 'UNAVAILABLE'; message: string };
