'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import {
  portalField,
  portalGlassPanel,
  portalPrimaryButton,
  portalQuietButton,
} from '@/shared/layout/portal/portal-styles';
import {
  CheckIcon,
  ChevronLeftIcon,
  CloseIcon,
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  ReceiptIcon,
  RefreshCwIcon,
} from '@/shared/ui/icons';
import { formatShortDate } from '@/shared/utils/format-date';
import { formatPrice } from '@/shared/utils/format-price';
import type {
  CollectDeskPaymentOutcome,
  DeskSalesPaymentMethod,
  DeskSalesReceipt,
  DeskSalesTransactionRecord,
} from '../types/desk-sales.types';
import {
  PAYMENT_METHOD_LABELS,
  PaymentStatusFlag,
  TransactionTypeBadge,
} from './sales-status-flags';

function formatDateTime(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === 'am' ? 'am-ET' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

export function SalesReceiptCard({
  locale,
  gymName,
  receipt,
}: {
  locale: Locale;
  gymName: string;
  receipt: DeskSalesReceipt;
}) {
  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  return (
    <div className="space-y-4 border border-white/20 bg-black/50 p-4 print:border-black print:bg-white print:text-black">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/15 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <ReceiptIcon className="text-brand-400 size-4 print:text-black" />
            <span className="text-[11px] font-semibold tracking-[0.1em] text-white/75 uppercase print:text-black">
              Official Payment Receipt
            </span>
          </div>
          <p className="mt-1 font-mono text-base font-semibold text-white print:text-black">
            #{receipt.receiptNumber}
          </p>
        </div>

        <button
          type="button"
          onClick={handlePrint}
          className={`${portalQuietButton} !h-8 px-3 text-xs print:hidden`}
        >
          Print Receipt
        </button>
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
        <div>
          <dt className="text-[10px] font-semibold tracking-[0.08em] text-white/55 uppercase">
            Gym &amp; Branch
          </dt>
          <dd className="mt-0.5 text-sm text-white print:text-black">
            {gymName} · {receipt.branchName}
          </dd>
        </div>

        <div>
          <dt className="text-[10px] font-semibold tracking-[0.08em] text-white/55 uppercase">
            Transaction Date
          </dt>
          <dd className="mt-0.5 text-sm text-white tabular-nums print:text-black">
            {formatDateTime(receipt.issuedAt, locale)}
          </dd>
        </div>

        <div>
          <dt className="text-[10px] font-semibold tracking-[0.08em] text-white/55 uppercase">
            Member
          </dt>
          <dd className="mt-0.5 text-sm font-semibold text-white print:text-black">
            {receipt.memberName}
            <span className="text-brand-400 ml-2 font-mono text-xs print:text-black">
              {receipt.memberCode}
            </span>
          </dd>
        </div>

        <div>
          <dt className="text-[10px] font-semibold tracking-[0.08em] text-white/55 uppercase">
            Transaction Type
          </dt>
          <dd className="mt-1">
            <TransactionTypeBadge type={receipt.transactionType} />
          </dd>
        </div>

        <div>
          <dt className="text-[10px] font-semibold tracking-[0.08em] text-white/55 uppercase">
            Membership Plan
          </dt>
          <dd className="mt-0.5 text-sm text-white print:text-black">
            {receipt.planName}
            <span className="block text-xs text-white/60 tabular-nums">
              {formatShortDate(receipt.coverageStartDate, locale)} –{' '}
              {formatShortDate(receipt.coverageEndDate, locale)}
            </span>
          </dd>
        </div>

        <div>
          <dt className="text-[10px] font-semibold tracking-[0.08em] text-white/55 uppercase">
            Payment Method
          </dt>
          <dd className="mt-0.5 text-sm text-white print:text-black">
            {PAYMENT_METHOD_LABELS[receipt.paymentMethod]}
            <span className="block font-mono text-[11px] text-white/60">{receipt.reference}</span>
          </dd>
        </div>

        <div className="col-span-2 flex items-baseline justify-between border-t border-white/10 pt-3">
          <div>
            <dt className="text-[10px] font-semibold tracking-[0.08em] text-white/55 uppercase">
              Total Paid
            </dt>
            <dd className="text-brand-300 mt-0.5 text-lg font-bold tabular-nums print:text-black">
              {formatPrice(receipt.amount, receipt.currency, locale)}
            </dd>
          </div>
          <p className="text-[11px] text-white/55">Recorded by {receipt.recordedBy}</p>
        </div>
      </dl>
    </div>
  );
}

export type CollectPaymentHandler = (args: {
  transactionId: string;
  paymentMethod: DeskSalesPaymentMethod;
  outcome: CollectDeskPaymentOutcome;
  receptionistPassword?: string;
}) => void;

export function TransactionDetailsBody({
  locale,
  gymName,
  transaction,
  isPendingPayment,
  errorMessage,
  onCollectPayment,
}: {
  locale: Locale;
  gymName: string;
  transaction: DeskSalesTransactionRecord;
  isPendingPayment: boolean;
  errorMessage: string | null;
  onCollectPayment: CollectPaymentHandler;
}) {
  const passwordInputId = useId();
  const [syncedTxId, setSyncedTxId] = useState(transaction.id);
  const [receptionistPassword, setReceptionistPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  if (syncedTxId !== transaction.id) {
    setSyncedTxId(transaction.id);
    setReceptionistPassword('');
    setPasswordError(null);
  }

  const canCollect = transaction.paymentStatus !== 'PAID';

  const handleCashSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!receptionistPassword.trim()) {
      setPasswordError('Enter your receptionist password to record this cash payment.');
      return;
    }
    setPasswordError(null);
    onCollectPayment({
      transactionId: transaction.id,
      paymentMethod: 'CASH',
      outcome: 'PAID',
      receptionistPassword,
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <TransactionTypeBadge type={transaction.transactionType} />
          <span className="font-mono text-xs text-white/65">{transaction.reference}</span>
        </div>
        <PaymentStatusFlag status={transaction.paymentStatus} />
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="border-l-2 border-red-500 bg-red-500/10 px-3 py-2 text-xs text-red-200"
        >
          {errorMessage}
        </div>
      )}

      {transaction.receipt ? (
        <SalesReceiptCard locale={locale} gymName={gymName} receipt={transaction.receipt} />
      ) : (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border border-white/15 bg-black/35 p-4 text-sm">
          <div>
            <dt className="text-[10px] font-semibold tracking-[0.08em] text-white/55 uppercase">
              Member
            </dt>
            <dd className="mt-0.5 font-semibold text-white">
              {transaction.memberName}
              <span className="text-brand-400 block font-mono text-xs">
                {transaction.memberCode}
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-[10px] font-semibold tracking-[0.08em] text-white/55 uppercase">
              Plan &amp; Branch
            </dt>
            <dd className="mt-0.5 text-white">
              {transaction.planName}
              <span className="block text-xs text-white/60">{transaction.branchName}</span>
            </dd>
          </div>
          <div>
            <dt className="text-[10px] font-semibold tracking-[0.08em] text-white/55 uppercase">
              Coverage Dates
            </dt>
            <dd className="mt-0.5 text-xs text-white/85 tabular-nums">
              {formatShortDate(transaction.coverageStartDate, locale)} –{' '}
              {formatShortDate(transaction.coverageEndDate, locale)}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] font-semibold tracking-[0.08em] text-white/55 uppercase">
              Amount Due
            </dt>
            <dd className="text-brand-300 mt-0.5 font-bold tabular-nums">
              {formatPrice(transaction.amount, transaction.currency, locale)}
            </dd>
          </div>
        </dl>
      )}

      {transaction.failureReason && (
        <p className="border-l-2 border-red-500 bg-red-500/10 px-3 py-2 text-xs text-red-200">
          {transaction.failureReason}
        </p>
      )}

      {canCollect && (
        <div className="space-y-3 border border-white/15 bg-black/40 p-4">
          <div>
            <p className="text-xs font-semibold text-white">
              {transaction.paymentStatus === 'FAILED'
                ? 'Retry Payment Collection'
                : 'Collect Payment to Activate Membership'}
            </p>
            <p className="mt-0.5 text-xs text-white/60">
              Membership remains pending until cash payment is recorded or Chapa confirms payment
              (FR-MEM-07, FR-PAY-06).
            </p>
          </div>

          <div className="grid gap-3">
            <form onSubmit={handleCashSubmit} className="space-y-2.5" noValidate>
              <div>
                <label
                  htmlFor={passwordInputId}
                  className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.08em] text-white/70 uppercase"
                >
                  <LockIcon className="text-brand-400 size-3" />
                  Receptionist password <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <input
                    id={passwordInputId}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={receptionistPassword}
                    disabled={isPendingPayment}
                    onChange={(event) => {
                      setReceptionistPassword(event.target.value);
                      if (passwordError) setPasswordError(null);
                    }}
                    placeholder="Confirm password to record cash payment"
                    aria-invalid={passwordError ? true : undefined}
                    aria-describedby={passwordError ? `${passwordInputId}-err` : undefined}
                    className={`${portalField} !h-9 w-full pr-10 pl-3 text-sm`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="focus-visible:outline-brand-400 absolute top-1/2 right-1.5 grid size-7 -translate-y-1/2 place-items-center text-white/60 hover:text-white focus-visible:outline-2"
                  >
                    {showPassword ? (
                      <EyeOffIcon className="size-4" />
                    ) : (
                      <EyeIcon className="size-4" />
                    )}
                  </button>
                </div>
                {passwordError && (
                  <p id={`${passwordInputId}-err`} className="mt-1 text-xs text-red-400">
                    {passwordError}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isPendingPayment}
                className={`${portalPrimaryButton} w-full`}
              >
                <CheckIcon className="size-4" />
                {isPendingPayment
                  ? 'Processing…'
                  : 'Record Cash Payment (Activate & Issue Receipt)'}
              </button>
            </form>

            <div className="border-t border-white/10 pt-2">
              <p className="mb-1.5 text-[10px] font-semibold tracking-[0.08em] text-amber-200/90 uppercase">
                Chapa Checkout Simulation (Demo Only)
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={isPendingPayment}
                  onClick={() =>
                    onCollectPayment({
                      transactionId: transaction.id,
                      paymentMethod: 'CHAPA',
                      outcome: 'PAID',
                    })
                  }
                  className={`${portalQuietButton} flex-1 text-xs`}
                >
                  <RefreshCwIcon className="size-3.5" />
                  Confirm Chapa Paid
                </button>
                <button
                  type="button"
                  disabled={isPendingPayment}
                  onClick={() =>
                    onCollectPayment({
                      transactionId: transaction.id,
                      paymentMethod: 'CHAPA',
                      outcome: 'FAILED',
                    })
                  }
                  className={`${portalQuietButton} flex-1 border-red-400/35 text-xs text-red-200 hover:bg-red-500/15`}
                >
                  Simulate Chapa Failed
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <p className="text-[11px] text-white/45">
        Demo transactions and simulated Chapa confirmations are stored locally for this session.
      </p>
    </div>
  );
}

/**
 * Large-screen side panel for inspecting a transaction, collecting pending payment, or printing its receipt.
 */
export function TransactionDetailsSidePanel({
  locale,
  gymName,
  transaction,
  isPendingPayment,
  errorMessage,
  onCollectPayment,
  onClose,
}: {
  locale: Locale;
  gymName: string;
  transaction: DeskSalesTransactionRecord;
  isPendingPayment: boolean;
  errorMessage: string | null;
  onCollectPayment: CollectPaymentHandler;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    document.documentElement.classList.add('overflow-hidden');
    return () => {
      document.documentElement.classList.remove('overflow-hidden');
      if (dialog?.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-label="Transaction details"
      onCancel={(event) => {
        event.preventDefault();
        if (!isPendingPayment) onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current && !isPendingPayment) onClose();
      }}
      className="font-display border-t-brand-400 m-0 ml-auto h-dvh max-h-dvh w-full max-w-[31rem] overflow-hidden border-t-2 border-l border-white/15 bg-zinc-950 p-0 text-white shadow-[0_24px_60px_rgba(0,0,0,0.7)] backdrop:bg-black/65 backdrop:backdrop-blur-sm open:flex open:flex-col"
    >
      <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-3.5">
        <h2 className="font-heading text-xl font-semibold tracking-[0.02em] uppercase">
          {transaction.receipt ? 'Transaction & Receipt' : 'Collect Payment'}
        </h2>
        <button
          type="button"
          onClick={onClose}
          disabled={isPendingPayment}
          aria-label="Close transaction details"
          className="focus-visible:outline-brand-400 grid size-9 place-items-center border border-white/15 text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-2"
        >
          <CloseIcon className="size-4.5" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        <TransactionDetailsBody
          locale={locale}
          gymName={gymName}
          transaction={transaction}
          isPendingPayment={isPendingPayment}
          errorMessage={errorMessage}
          onCollectPayment={onCollectPayment}
        />
      </div>
    </dialog>
  );
}

/**
 * Small-screen full-page transaction details & receipt view without modal wrapper.
 */
export function TransactionDetailsFullPage({
  locale,
  gymName,
  transaction,
  isPendingPayment,
  errorMessage,
  onCollectPayment,
  onClose,
}: {
  locale: Locale;
  gymName: string;
  transaction: DeskSalesTransactionRecord;
  isPendingPayment: boolean;
  errorMessage: string | null;
  onCollectPayment: CollectPaymentHandler;
  onClose: () => void;
}) {
  return (
    <div className="space-y-4 py-1">
      <button
        type="button"
        onClick={onClose}
        disabled={isPendingPayment}
        className="focus-visible:outline-brand-400 inline-flex items-center gap-1.5 text-sm font-medium text-white/75 hover:text-white focus-visible:outline-2"
      >
        <ChevronLeftIcon className="size-4" />
        Back to Sales
      </button>

      <div className={`${portalGlassPanel} p-4`}>
        <TransactionDetailsBody
          locale={locale}
          gymName={gymName}
          transaction={transaction}
          isPendingPayment={isPendingPayment}
          errorMessage={errorMessage}
          onCollectPayment={onCollectPayment}
        />
      </div>
    </div>
  );
}
