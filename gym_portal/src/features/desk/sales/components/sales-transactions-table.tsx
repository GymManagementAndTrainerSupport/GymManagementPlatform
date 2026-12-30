'use client';

import type { Locale } from '@/shared/i18n/config';
import { portalTableClasses } from '@/shared/layout/portal/portal-table-parts';
import { ChevronRightIcon } from '@/shared/ui/icons';
import { formatShortDate } from '@/shared/utils/format-date';
import { formatPrice } from '@/shared/utils/format-price';
import type { DeskSalesTransactionRecord } from '../types/desk-sales.types';
import {
  PAYMENT_METHOD_LABELS,
  PaymentStatusFlag,
  TransactionTypeBadge,
} from './sales-status-flags';

/**
 * Compact, scannable Recent Transactions table (desktop) + interactive list cards (mobile).
 */
export function SalesTransactionsTable({
  locale,
  transactions,
  onSelectTransaction,
}: {
  locale: Locale;
  transactions: DeskSalesTransactionRecord[];
  onSelectTransaction: (tx: DeskSalesTransactionRecord) => void;
}) {
  const head = portalTableClasses.headCell;
  const cell = portalTableClasses.bodyCell;

  return (
    <div>
      <table className="hidden w-full border-separate border-spacing-y-2 text-left md:table">
        <thead>
          <tr className="text-xs font-semibold tracking-[0.08em] text-white/75 uppercase 2xl:whitespace-nowrap">
            <th scope="col" className={`${head} px-3.5`}>
              Member
            </th>
            <th scope="col" className={`${head} px-2.5`}>
              Type
            </th>
            <th scope="col" className={`${head} px-2.5`}>
              Plan
            </th>
            <th scope="col" className={`${head} px-2.5`}>
              Amount
            </th>
            <th scope="col" className={`${head} px-2.5`}>
              Method
            </th>
            <th scope="col" className={`${head} px-2.5`}>
              Status
            </th>
            <th scope="col" className={`${head} px-2.5`}>
              Date
            </th>
            <th scope="col" className={`${head} w-10 px-3.5 text-right`}>
              <span className="sr-only">Open transaction</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((tx) => (
            <tr
              key={tx.id}
              onClick={() => onSelectTransaction(tx)}
              className="group cursor-pointer"
            >
              <td className={`${cell} px-3.5 py-3`}>
                <div className="min-w-0">
                  <p className="group-hover:text-brand-300 truncate text-sm font-semibold text-white">
                    {tx.memberName}
                  </p>
                  <p className="text-brand-400 font-mono text-xs font-medium tracking-wide">
                    {tx.memberCode}
                  </p>
                </div>
              </td>

              <td className={`${cell} px-2.5 py-3 whitespace-nowrap`}>
                <TransactionTypeBadge type={tx.transactionType} />
              </td>

              <td className={`${cell} px-2.5 py-3 text-sm text-white/85`}>
                <span>{tx.planName}</span>
                {tx.receipt && (
                  <span className="block font-mono text-[11px] text-white/50">
                    #{tx.receipt.receiptNumber}
                  </span>
                )}
              </td>

              <td
                className={`${cell} px-2.5 py-3 text-sm font-semibold whitespace-nowrap text-white tabular-nums`}
              >
                {formatPrice(tx.amount, tx.currency, locale)}
              </td>

              <td className={`${cell} px-2.5 py-3 text-sm whitespace-nowrap text-white/85`}>
                {PAYMENT_METHOD_LABELS[tx.paymentMethod]}
              </td>

              <td className={`${cell} px-2.5 py-3 whitespace-nowrap`}>
                <PaymentStatusFlag status={tx.paymentStatus} />
              </td>

              <td
                className={`${cell} px-2.5 py-3 text-sm whitespace-nowrap text-white/80 tabular-nums`}
              >
                {formatShortDate(tx.createdAt, locale)}
              </td>

              <td className={`${cell} w-10 px-3.5 py-3 text-right`}>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onSelectTransaction(tx);
                  }}
                  aria-haspopup="dialog"
                  aria-label={`View transaction for ${tx.memberName}`}
                  className="focus-visible:outline-brand-400 inline-flex size-7 items-center justify-center rounded text-white/50 group-hover:text-white focus-visible:outline-2 motion-safe:transition-colors"
                >
                  <ChevronRightIcon className="size-4" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="space-y-2 md:hidden">
        {transactions.map((tx) => (
          <li key={tx.id}>
            <button
              type="button"
              onClick={() => onSelectTransaction(tx)}
              className="focus-visible:outline-brand-400 flex w-full items-center gap-3 border border-white/15 bg-white/10 px-3.5 py-3 text-left backdrop-blur-md hover:bg-white/15 focus-visible:outline-2 focus-visible:-outline-offset-2"
            >
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-semibold text-white">{tx.memberName}</span>
                  <TransactionTypeBadge type={tx.transactionType} />
                </span>
                <span className="mt-0.5 block truncate text-xs text-white/70">
                  <span className="text-brand-400 font-mono">{tx.memberCode}</span> · {tx.planName}
                </span>
                <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                  <span className="font-semibold text-white tabular-nums">
                    {formatPrice(tx.amount, tx.currency, locale)}
                  </span>
                  <span className="text-white/65">{PAYMENT_METHOD_LABELS[tx.paymentMethod]}</span>
                  <PaymentStatusFlag status={tx.paymentStatus} />
                  <span className="text-white/55 tabular-nums">
                    {formatShortDate(tx.createdAt, locale)}
                  </span>
                </span>
              </span>
              <ChevronRightIcon className="size-4 shrink-0 text-white/50" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
