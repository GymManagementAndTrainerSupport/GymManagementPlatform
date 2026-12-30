import type {
  DeskSalesPaymentMethod,
  DeskSalesPaymentStatus,
  DeskSalesTransactionType,
} from '../types/desk-sales.types';

const STATUS_DOTS: Partial<Record<DeskSalesPaymentStatus, string>> = {
  PENDING: 'bg-amber-400',
  FAILED: 'bg-red-500',
};

const STATUS_LABELS: Record<DeskSalesPaymentStatus, string> = {
  PENDING: 'Pending',
  PAID: 'Paid',
  FAILED: 'Failed',
};

export const PAYMENT_METHOD_LABELS: Record<DeskSalesPaymentMethod, string> = {
  CASH: 'Cash',
  CHAPA: 'Chapa',
};

export const TRANSACTION_TYPE_LABELS: Record<DeskSalesTransactionType, string> = {
  NEW_SALE: 'New Sale',
  RENEWAL: 'Renewal',
};

/**
 * Unboxed payment status flag matching MembershipStatusFlag across Receptionist tables.
 */
export function PaymentStatusFlag({ status }: { status: DeskSalesPaymentStatus }) {
  const dotClass = STATUS_DOTS[status];
  return (
    <span className="inline-flex items-center gap-2 text-sm whitespace-nowrap text-white/85">
      {dotClass && (
        <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${dotClass}`} />
      )}
      <span>{STATUS_LABELS[status]}</span>
    </span>
  );
}

/**
 * Clearly distinguishes New Membership Sale vs Membership Renewal transactions.
 */
export function TransactionTypeBadge({ type }: { type: DeskSalesTransactionType }) {
  const isRenewal = type === 'RENEWAL';
  return (
    <span
      className={`inline-flex items-center border px-1.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase ${
        isRenewal
          ? 'border-sky-300/35 bg-sky-400/10 text-sky-200'
          : 'border-brand-400/35 bg-brand-400/10 text-brand-300'
      }`}
    >
      {TRANSACTION_TYPE_LABELS[type]}
    </span>
  );
}
