export type ManagerPaymentStatus = 'SUCCESSFUL' | 'PENDING' | 'FAILED' | 'VOIDED';
export type ManagerPaymentMethod = 'CASH' | 'CHAPA';

export interface ManagerPaymentHistoryEvent {
  id: string;
  status: ManagerPaymentStatus;
  title: string;
  detail: string;
  actorName: string;
  occurredAt: string;
}

export interface ManagerPaymentVoidInfo {
  voidedAt: string;
  reason: string;
  voidedByName: string;
}

/**
 * Manager-facing gym member payment record (strictly excludes SaaS Platform Subscriptions,
 * which belong in the Owner Portal).
 */
export interface ManagerPaymentRecord {
  id: string;
  gymId: string;
  reference: string;
  memberId: string;
  memberName: string;
  memberCode: string;
  memberPhone: string;
  purpose: string;
  planName: string;
  branchName: string;
  coverageStartDate: string | null;
  coverageEndDate: string | null;
  amount: number;
  currency: 'ETB';
  paymentMethod: ManagerPaymentMethod;
  status: ManagerPaymentStatus;
  receiptNumber: string | null;
  failureReason: string | null;
  createdAt: string;
  paidAt: string | null;
  voidInfo: ManagerPaymentVoidInfo | null;
  history: ManagerPaymentHistoryEvent[];
}

export interface ManagerPaymentsSummary {
  totalCollectedRevenue: number;
  successfulPaymentsCount: number;
  pendingPaymentsCount: number;
  failedPaymentsCount: number;
}

export interface ManagerPaymentsQuery {
  search: string;
  status: 'all' | ManagerPaymentStatus;
  method: 'all' | ManagerPaymentMethod;
  dateFrom: string;
  dateTo: string;
  page: number;
}

export type VoidPaymentResult =
  | {
      ok: true;
      payment: ManagerPaymentRecord;
      summary: ManagerPaymentsSummary;
      source: 'mock' | 'api';
    }
  | {
      ok: false;
      message: string;
      fieldError?: string;
    };

export interface ManagerPaymentsData {
  gym: { id: string; name: string };
  payments: ManagerPaymentRecord[];
  summary: ManagerPaymentsSummary;
  generatedAt: string;
  source: 'mock' | 'api';
}
