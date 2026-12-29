import type {
  DeskBranchOption,
  DeskMemberRecord,
  DeskPlanOption,
  DeskTrainerOption,
} from '@/features/desk/members';

export type DeskSalesTransactionType = 'NEW_SALE' | 'RENEWAL';
export type DeskSalesPaymentMethod = 'CASH' | 'CHAPA';
export type DeskSalesPaymentStatus = 'PENDING' | 'PAID' | 'FAILED';

export interface DeskSalesReceipt {
  receiptNumber: string;
  issuedAt: string;
  memberName: string;
  memberCode: string;
  planName: string;
  transactionType: DeskSalesTransactionType;
  branchName: string;
  period: DeskPlanOption['period'];
  coverageStartDate: string;
  coverageEndDate: string;
  amount: number;
  currency: string;
  paymentMethod: DeskSalesPaymentMethod;
  reference: string;
  recordedBy: string;
}

export interface DeskSalesTransactionRecord {
  id: string;
  gymId: string;
  memberId: string;
  memberName: string;
  memberCode: string;
  memberPhone: string;
  transactionType: DeskSalesTransactionType;
  branchId: string;
  branchName: string;
  planId: string;
  planName: string;
  period: DeskPlanOption['period'];
  coverageStartDate: string;
  coverageEndDate: string;
  amount: number;
  currency: string;
  paymentMethod: DeskSalesPaymentMethod;
  paymentStatus: DeskSalesPaymentStatus;
  reference: string;
  receipt: DeskSalesReceipt | null;
  failureReason: string | null;
  createdAt: string;
  paidAt: string | null;
}

export interface DeskSalesTransactionsQuery {
  search: string;
  status: 'all' | DeskSalesPaymentStatus;
  type: 'all' | DeskSalesTransactionType;
  page: number;
}

export interface DeskSalesRenewalEligibility {
  eligible: boolean;
  reason: string | null;
  /** YYYY-MM-DD */
  suggestedStartDate: string;
}

export interface InitiateDeskSaleInput {
  memberId: string;
  transactionType: DeskSalesTransactionType;
  branchId: string;
  planId: string;
  /** YYYY-MM-DD; optional override for NEW_SALE (defaults to today); derived by FR-MEM-09 for RENEWAL. */
  startDate?: string;
  paymentMethod: DeskSalesPaymentMethod;
  idempotencyKey?: string;
}

export type InitiateDeskSaleResult =
  | {
      ok: true;
      transaction: DeskSalesTransactionRecord;
      updatedMember: DeskMemberRecord;
      source: 'mock' | 'api';
    }
  | {
      ok: false;
      message: string;
    };

export type CollectDeskPaymentOutcome = 'PAID' | 'FAILED' | 'PENDING';

export type CollectDeskPaymentResult =
  | {
      ok: true;
      transaction: DeskSalesTransactionRecord;
      updatedMember: DeskMemberRecord | null;
      message: string;
      source: 'mock' | 'api';
    }
  | {
      ok: false;
      message: string;
    };

export interface DeskSalesPageData {
  gym: {
    id: string;
    name: string;
  };
  receptionistName: string;
  members: DeskMemberRecord[];
  branchOptions: DeskBranchOption[];
  planOptions: DeskPlanOption[];
  trainerOptions: DeskTrainerOption[];
  transactions: DeskSalesTransactionRecord[];
  generatedAt: string;
  source: 'mock' | 'api';
}
