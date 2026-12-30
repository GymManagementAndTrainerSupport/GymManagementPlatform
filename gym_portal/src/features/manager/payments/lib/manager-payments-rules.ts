import { matchesMemberCode } from '@/shared/utils/member-code';
import type {
  ManagerPaymentRecord,
  ManagerPaymentStatus,
  ManagerPaymentsQuery,
  ManagerPaymentsSummary,
} from '../types/manager-payments.types';

export const PAYMENTS_PAGE_SIZE = 8;
export const VOID_REASON_MIN_LENGTH = 5;
export const VOID_REASON_MAX_LENGTH = 300;

export const DEFAULT_PAYMENTS_QUERY: ManagerPaymentsQuery = {
  search: '',
  status: 'all',
  method: 'all',
  dateFrom: '',
  dateTo: '',
  page: 1,
};

export function canVoidPayment(status: ManagerPaymentStatus): boolean {
  return status === 'SUCCESSFUL';
}

export function validateVoidReason(rawReason: string): string | null {
  const trimmed = rawReason.trim();
  if (!trimmed) {
    return 'Please provide a reason for voiding this payment.';
  }
  if (trimmed.length < VOID_REASON_MIN_LENGTH) {
    return `Void reason must be at least ${VOID_REASON_MIN_LENGTH} characters.`;
  }
  if (trimmed.length > VOID_REASON_MAX_LENGTH) {
    return `Void reason must be ${VOID_REASON_MAX_LENGTH} characters or fewer.`;
  }
  return null;
}

export function computePaymentsSummary(payments: ManagerPaymentRecord[]): ManagerPaymentsSummary {
  let totalCollectedRevenue = 0;
  let successfulPaymentsCount = 0;
  let pendingPaymentsCount = 0;
  let failedPaymentsCount = 0;

  for (const payment of payments) {
    if (payment.status === 'SUCCESSFUL') {
      totalCollectedRevenue += payment.amount;
      successfulPaymentsCount += 1;
    } else if (payment.status === 'PENDING') {
      pendingPaymentsCount += 1;
    } else if (payment.status === 'FAILED') {
      failedPaymentsCount += 1;
    }
  }

  return {
    totalCollectedRevenue,
    successfulPaymentsCount,
    pendingPaymentsCount,
    failedPaymentsCount,
  };
}

export function filterAndSortPayments(
  payments: ManagerPaymentRecord[],
  query: ManagerPaymentsQuery
): ManagerPaymentRecord[] {
  const term = query.search.trim().toLowerCase();

  return payments
    .filter((payment) => {
      if (query.status !== 'all' && payment.status !== query.status) return false;
      if (query.method !== 'all' && payment.paymentMethod !== query.method) return false;

      const dateKey = payment.createdAt.slice(0, 10);
      if (query.dateFrom && dateKey < query.dateFrom) return false;
      if (query.dateTo && dateKey > query.dateTo) return false;

      if (!term) return true;
      if (payment.memberName.toLowerCase().includes(term)) return true;
      if (payment.reference.toLowerCase().includes(term)) return true;
      return matchesMemberCode(payment.memberCode, term);
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function isPaymentsFiltered(query: ManagerPaymentsQuery): boolean {
  return (
    query.search.trim() !== '' ||
    query.status !== 'all' ||
    query.method !== 'all' ||
    query.dateFrom !== '' ||
    query.dateTo !== ''
  );
}
