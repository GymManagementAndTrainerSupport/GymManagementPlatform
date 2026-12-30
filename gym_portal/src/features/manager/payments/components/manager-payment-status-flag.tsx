import type { ManagerPaymentStatus } from '../types/manager-payments.types';

export const MANAGER_PAYMENT_STATUS_LABELS: Record<ManagerPaymentStatus, string> = {
  SUCCESSFUL: 'Successful',
  PENDING: 'Pending',
  FAILED: 'Failed',
  VOIDED: 'Voided',
};

const STATUS_DOTS: Partial<Record<ManagerPaymentStatus, string>> = {
  PENDING: 'bg-amber-400',
  FAILED: 'bg-red-500',
};

const STATUS_TEXT: Record<ManagerPaymentStatus, string> = {
  SUCCESSFUL: 'text-white/90',
  PENDING: 'text-white/85',
  FAILED: 'text-white/85',
  VOIDED: 'text-white/50 line-through decoration-white/30',
};

/**
 * Unboxed payment status flag consistent with MembershipStatusFlag and PaymentStatusFlag.
 * Pending uses a yellow dot, Failed uses a pure red dot, Successful has no dot, and Voided
 * renders muted struck-through text.
 */
export function ManagerPaymentStatusFlag({ status }: { status: ManagerPaymentStatus }) {
  const dotClass = STATUS_DOTS[status];

  return (
    <span
      className={`inline-flex items-center gap-2 text-sm whitespace-nowrap ${STATUS_TEXT[status]}`}
    >
      {dotClass && (
        <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${dotClass}`} />
      )}
      <span>{MANAGER_PAYMENT_STATUS_LABELS[status]}</span>
    </span>
  );
}
