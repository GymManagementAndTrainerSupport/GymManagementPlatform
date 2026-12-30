'use client';

import { useEffect, useId, useRef, useState, useTransition } from 'react';
import { PAYMENT_METHOD_LABELS } from '@/features/desk/sales/components/sales-status-flags';
import type { Locale } from '@/shared/i18n/config';
import { portalFieldSurface } from '@/shared/layout/portal/portal-styles';
import { AlertCircleIcon, BanIcon, CloseIcon } from '@/shared/ui/icons';
import { formatShortDate } from '@/shared/utils/format-date';
import { formatPrice } from '@/shared/utils/format-price';
import { voidManagerPaymentAction } from '../actions';
import {
  VOID_REASON_MAX_LENGTH,
  canVoidPayment,
  validateVoidReason,
} from '../lib/manager-payments-rules';
import type {
  ManagerPaymentRecord,
  ManagerPaymentStatus,
  ManagerPaymentsSummary,
} from '../types/manager-payments.types';
import { ManagerPaymentStatusFlag } from './manager-payment-status-flag';

const SECTION_HEADING = 'text-brand-400 text-[11px] font-semibold tracking-[0.12em] uppercase';
const LABEL_CLASS = 'text-[11px] font-semibold tracking-[0.08em] text-white/55 uppercase';

const HISTORY_DOT_CLASSES: Record<ManagerPaymentStatus, string> = {
  SUCCESSFUL: 'bg-brand-400',
  PENDING: 'bg-amber-400',
  FAILED: 'bg-red-500',
  VOIDED: 'bg-white/40',
};

function DetailField({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className={LABEL_CLASS}>{label}</dt>
      <dd className="mt-1 text-sm text-white">{value}</dd>
    </div>
  );
}

/**
 * Manager payment details dialog rendered in the native top layer above the portal header.
 * Displays complete transaction info, associated member and membership details, chronological
 * transaction history, and a two-step void workflow restricted to eligible successful payments.
 */
export function ManagerPaymentDetailsModal({
  locale,
  payment,
  onClose,
  onPaymentVoided,
}: {
  locale: Locale;
  payment: ManagerPaymentRecord;
  onClose: () => void;
  onPaymentVoided: (
    updatedPayment: ManagerPaymentRecord,
    updatedSummary: ManagerPaymentsSummary,
    notice: string
  ) => void;
}) {
  const titleId = useId();
  const reasonId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [confirmingVoid, setConfirmingVoid] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  const voidEligible = canVoidPayment(payment.status);

  const handleConfirmVoid = (event: React.FormEvent) => {
    event.preventDefault();
    const error = validateVoidReason(reason);
    if (error) {
      setReasonError(error);
      return;
    }

    setReasonError(null);
    setSubmitError(null);
    startTransition(async () => {
      const result = await voidManagerPaymentAction(locale, payment.id, reason);
      if (!result.ok) {
        if (result.fieldError) setReasonError(result.fieldError);
        else setSubmitError(result.message);
        return;
      }

      setConfirmingVoid(false);
      setReason('');
      onPaymentVoided(
        result.payment,
        result.summary,
        `Payment ${result.payment.reference} has been voided and deducted from collected revenue.`
      );
    });
  };

  const coverageText =
    payment.coverageStartDate && payment.coverageEndDate
      ? `${formatShortDate(payment.coverageStartDate, locale)} – ${formatShortDate(payment.coverageEndDate, locale)}`
      : null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current && !pending) onClose();
      }}
      className="font-display border-t-brand-400 m-auto mb-0 flex max-h-[92dvh] w-full max-w-none flex-col border border-t-2 border-white/15 bg-zinc-950 p-0 text-white shadow-[0_24px_60px_rgba(0,0,0,0.65)] backdrop:bg-black/70 backdrop:backdrop-blur-sm sm:mb-auto sm:max-h-[88dvh] sm:w-[calc(100%-2rem)] sm:max-w-lg"
    >
      {/* Header */}
      <div className="flex shrink-0 items-start justify-between gap-4 border-b border-white/10 p-5">
        <div className="min-w-0">
          <p className="font-mono text-xs text-white/55">{payment.reference}</p>
          <h2 id={titleId} className="mt-1 text-xl font-semibold text-white tabular-nums">
            {formatPrice(payment.amount, payment.currency, locale)}
          </h2>
          <div className="mt-2">
            <ManagerPaymentStatusFlag status={payment.status} />
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={pending}
          aria-label="Close payment details"
          className="focus-visible:outline-brand-400 grid size-9 shrink-0 place-items-center border border-white/15 bg-white/5 text-white/75 hover:border-white/35 hover:text-white focus-visible:outline-2 disabled:opacity-40"
        >
          <CloseIcon className="size-4" />
        </button>
      </div>

      {/* Scrollable body */}
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5">
        {/* Voided banner */}
        {payment.voidInfo && (
          <div className="border border-white/20 bg-white/5 p-3.5 text-sm">
            <div className="flex items-center gap-2 font-semibold text-white">
              <BanIcon className="size-4 shrink-0 text-white/70" />
              <span>Payment voided</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-white/75">
              {payment.voidInfo.reason}
            </p>
            <p className="mt-1.5 text-xs text-white/50">
              By {payment.voidInfo.voidedByName} on{' '}
              {formatShortDate(payment.voidInfo.voidedAt, locale)}
            </p>
          </div>
        )}

        {/* Failure banner */}
        {payment.status === 'FAILED' && payment.failureReason && (
          <div className="border border-red-400/30 bg-red-500/10 p-3.5 text-sm text-red-100">
            <div className="flex items-center gap-2 font-semibold">
              <AlertCircleIcon className="size-4 shrink-0 text-red-400" />
              <span>Failure reason</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-red-100/85">
              {payment.failureReason}
            </p>
          </div>
        )}

        {/* Transaction details */}
        <section aria-label="Transaction details">
          <h3 className={SECTION_HEADING}>Transaction Information</h3>
          <dl className="mt-3 grid grid-cols-2 gap-4">
            <DetailField label="Method" value={PAYMENT_METHOD_LABELS[payment.paymentMethod]} />
            <DetailField
              label="Transaction Date"
              value={formatShortDate(payment.createdAt, locale)}
            />
            {payment.paidAt && (
              <DetailField label="Confirmed Date" value={formatShortDate(payment.paidAt, locale)} />
            )}
            {payment.receiptNumber && (
              <DetailField
                label="Receipt Reference"
                value={<span className="font-mono text-xs">{payment.receiptNumber}</span>}
              />
            )}
          </dl>
        </section>

        {/* Member & Membership details */}
        <section
          aria-label="Member and membership details"
          className="border-t border-white/10 pt-5"
        >
          <h3 className={SECTION_HEADING}>Member &amp; Membership</h3>
          <dl className="mt-3 grid grid-cols-2 gap-4">
            <DetailField label="Member" value={payment.memberName} />
            <DetailField
              label="Member Code"
              value={<span className="font-mono text-xs">{payment.memberCode}</span>}
            />
            <DetailField label="Phone" value={payment.memberPhone} />
            <DetailField label="Branch" value={payment.branchName} />
            <DetailField label="Purpose" value={payment.purpose} />
            <DetailField label="Plan" value={payment.planName} />
            {coverageText && (
              <div className="col-span-2">
                <DetailField label="Coverage Period" value={coverageText} />
              </div>
            )}
          </dl>
        </section>

        {/* History timeline */}
        <section aria-label="Transaction history" className="border-t border-white/10 pt-5">
          <h3 className={SECTION_HEADING}>Transaction History</h3>
          <ol className="mt-3 space-y-3">
            {payment.history.map((event, index) => (
              <li key={event.id} className="relative flex gap-3 pb-1">
                <div className="flex flex-col items-center">
                  <span
                    aria-hidden="true"
                    className={`mt-1.5 size-2 shrink-0 rounded-full ${HISTORY_DOT_CLASSES[event.status]}`}
                  />
                  {index < payment.history.length - 1 && (
                    <span aria-hidden="true" className="mt-1 w-px flex-1 bg-white/15" />
                  )}
                </div>
                <div className="min-w-0 flex-1 pb-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-medium text-white">{event.title}</p>
                    <span className="text-xs text-white/50">
                      {formatShortDate(event.occurredAt, locale)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-white/70">{event.detail}</p>
                  <p className="mt-0.5 text-[11px] text-white/45">{event.actorName}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Void confirmation form */}
        {voidEligible && confirmingVoid && (
          <form
            onSubmit={handleConfirmVoid}
            className="space-y-3 border border-red-400/35 bg-red-950/30 p-4"
            noValidate
          >
            <div className="flex items-start gap-2 text-red-100">
              <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-red-400" />
              <div className="text-xs leading-relaxed">
                <p className="font-semibold text-white">Confirm Void Payment</p>
                <p className="mt-1 text-red-100/85">
                  Voiding this transaction marks it as{' '}
                  <strong className="text-white">Voided</strong> and subtracts{' '}
                  <strong className="text-white">
                    {formatPrice(payment.amount, payment.currency, locale)}
                  </strong>{' '}
                  from Total Collected Revenue. The original record and history remain preserved for
                  audit purposes. This action cannot be undone.
                </p>
              </div>
            </div>

            <div>
              <label
                htmlFor={reasonId}
                className="mb-1.5 block text-[11px] font-semibold tracking-[0.08em] text-white/75 uppercase"
              >
                Void Reason *
              </label>
              <textarea
                id={reasonId}
                value={reason}
                onChange={(event) => {
                  setReason(event.target.value);
                  if (reasonError) setReasonError(null);
                }}
                maxLength={VOID_REASON_MAX_LENGTH}
                rows={3}
                disabled={pending}
                placeholder="Explain why this payment is being voided (e.g., duplicate entry or billing error)."
                className={`${portalFieldSurface} w-full resize-none p-3 text-sm`}
              />
              <div className="mt-1 flex items-center justify-between gap-2">
                {reasonError ? (
                  <p role="alert" className="text-xs text-red-300">
                    {reasonError}
                  </p>
                ) : (
                  <span className="text-[11px] text-white/45">Minimum 5 characters</span>
                )}
                <span className="text-[11px] text-white/45 tabular-nums">
                  {reason.length}/{VOID_REASON_MAX_LENGTH}
                </span>
              </div>
            </div>

            {submitError && (
              <p role="alert" className="text-xs text-red-300">
                {submitError}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  setConfirmingVoid(false);
                  setReason('');
                  setReasonError(null);
                  setSubmitError(null);
                }}
                className="focus-visible:outline-brand-400 inline-flex h-9 items-center justify-center border border-white/20 bg-black/30 px-3.5 text-xs font-semibold text-white hover:border-white/40 hover:bg-white/10 focus-visible:outline-2 disabled:opacity-40"
              >
                Keep Payment
              </button>
              <button
                type="submit"
                disabled={pending}
                className="inline-flex h-9 items-center justify-center border border-red-400/50 bg-red-600 px-3.5 text-xs font-semibold text-white hover:bg-red-500 focus-visible:outline-2 focus-visible:outline-red-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {pending ? 'Voiding…' : 'Confirm Void'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Footer */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-black/30 px-5 py-3.5">
        {voidEligible && !confirmingVoid ? (
          <button
            type="button"
            onClick={() => setConfirmingVoid(true)}
            className="inline-flex h-9 items-center justify-center gap-1.5 border border-red-400/40 bg-red-500/10 px-3.5 text-xs font-semibold text-red-200 hover:border-red-400/65 hover:bg-red-500/20 focus-visible:outline-2 focus-visible:outline-red-400"
          >
            <BanIcon className="size-3.5" />
            <span>Void Payment</span>
          </button>
        ) : (
          <span className="text-xs text-white/45">
            {payment.status === 'VOIDED'
              ? 'This payment is already voided.'
              : payment.status === 'SUCCESSFUL'
                ? ''
                : 'Only successful payments can be voided.'}
          </span>
        )}
        <button
          type="button"
          disabled={pending}
          onClick={onClose}
          className="focus-visible:outline-brand-400 inline-flex h-9 items-center justify-center border border-white/20 bg-black/30 px-4 text-xs font-semibold text-white hover:border-white/40 hover:bg-white/10 focus-visible:outline-2 disabled:opacity-40"
        >
          Close
        </button>
      </div>
    </dialog>
  );
}
