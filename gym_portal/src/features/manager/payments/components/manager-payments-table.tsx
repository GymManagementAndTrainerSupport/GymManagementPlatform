'use client';

import { PAYMENT_METHOD_LABELS } from '@/features/desk/sales/components/sales-status-flags';
import type { Locale } from '@/shared/i18n/config';
import { portalTableClasses } from '@/shared/layout/portal/portal-table-parts';
import { ChevronRightIcon } from '@/shared/ui/icons';
import { formatShortDate } from '@/shared/utils/format-date';
import { formatPrice } from '@/shared/utils/format-price';
import type { ManagerPaymentRecord } from '../types/manager-payments.types';
import { ManagerPaymentStatusFlag } from './manager-payment-status-flag';

export function ManagerPaymentsTable({
  locale,
  payments,
  emptyMessage,
  onSelectPayment,
}: {
  locale: Locale;
  payments: ManagerPaymentRecord[];
  emptyMessage: string;
  onSelectPayment: (payment: ManagerPaymentRecord) => void;
}) {
  if (payments.length === 0) {
    return (
      <div className="border border-white/15 bg-black/25 px-6 py-12 text-center">
        <p className="text-sm text-white/65">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <>
      {/* Mobile card list */}
      <ul className="space-y-2.5 md:hidden" aria-label="Payment transactions">
        {payments.map((payment) => (
          <li key={payment.id}>
            <button
              type="button"
              onClick={() => onSelectPayment(payment)}
              className="focus-visible:outline-brand-400 flex w-full items-center justify-between gap-3 border border-white/15 bg-zinc-900/75 p-4 text-left hover:border-white/30 hover:bg-zinc-800/80 focus-visible:outline-2 motion-safe:transition-colors"
            >
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="truncate text-sm font-semibold text-white">
                    {payment.memberName}
                  </span>
                  <ManagerPaymentStatusFlag status={payment.status} />
                </div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-white/60">
                  <span className="font-mono text-white/75">{payment.reference}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{payment.memberCode}</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <span className="truncate text-xs text-white/70">
                    {payment.purpose} · {PAYMENT_METHOD_LABELS[payment.paymentMethod]}
                  </span>
                  <span className="text-sm font-semibold text-white tabular-nums">
                    {formatPrice(payment.amount, payment.currency, locale)}
                  </span>
                </div>
                <p className="text-xs text-white/50">
                  {formatShortDate(payment.createdAt, locale)}
                </p>
              </div>
              <ChevronRightIcon className="size-4 shrink-0 text-white/40" />
            </button>
          </li>
        ))}
      </ul>

      {/* Desktop table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[820px] border-separate border-spacing-y-2 text-left text-sm">
          <thead>
            <tr className="text-[11px] tracking-[0.08em] text-white/60 uppercase">
              <th scope="col" className={`${portalTableClasses.headCell} pl-5`}>
                Reference
              </th>
              <th scope="col" className={`${portalTableClasses.headCell} px-3`}>
                Member
              </th>
              <th scope="col" className={`${portalTableClasses.headCell} px-3`}>
                Purpose
              </th>
              <th scope="col" className={`${portalTableClasses.headCell} px-3 text-right`}>
                Amount
              </th>
              <th scope="col" className={`${portalTableClasses.headCell} px-3`}>
                Method
              </th>
              <th scope="col" className={`${portalTableClasses.headCell} px-3`}>
                Date
              </th>
              <th scope="col" className={`${portalTableClasses.headCell} px-3`}>
                Status
              </th>
              <th scope="col" className={`${portalTableClasses.headCell} w-10 pr-4`}>
                <span className="sr-only">View details</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {payments.map((payment) => (
              <tr
                key={payment.id}
                onClick={() => onSelectPayment(payment)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onSelectPayment(payment);
                  }
                }}
                tabIndex={0}
                role="button"
                aria-label={`View payment ${payment.reference} for ${payment.memberName}`}
                className="group focus-visible:outline-brand-400 cursor-pointer focus-visible:outline-2"
              >
                <td className={`${portalTableClasses.bodyCell} py-3.5 pl-5`}>
                  <span className="font-mono text-xs whitespace-nowrap text-white/85">
                    {payment.reference}
                  </span>
                </td>
                <td className={`${portalTableClasses.bodyCell} px-3 py-3.5`}>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-white">{payment.memberName}</p>
                    <p className="font-mono text-xs text-white/55">{payment.memberCode}</p>
                  </div>
                </td>
                <td className={`${portalTableClasses.bodyCell} px-3 py-3.5`}>
                  <div className="min-w-0">
                    <p className="truncate text-white/90">{payment.purpose}</p>
                    <p className="truncate text-xs text-white/55">{payment.planName}</p>
                  </div>
                </td>
                <td
                  className={`${portalTableClasses.bodyCell} px-3 py-3.5 text-right font-semibold whitespace-nowrap text-white tabular-nums`}
                >
                  {formatPrice(payment.amount, payment.currency, locale)}
                </td>
                <td
                  className={`${portalTableClasses.bodyCell} px-3 py-3.5 whitespace-nowrap text-white/80`}
                >
                  {PAYMENT_METHOD_LABELS[payment.paymentMethod]}
                </td>
                <td
                  className={`${portalTableClasses.bodyCell} px-3 py-3.5 whitespace-nowrap text-white/70`}
                >
                  {formatShortDate(payment.createdAt, locale)}
                </td>
                <td className={`${portalTableClasses.bodyCell} px-3 py-3.5`}>
                  <ManagerPaymentStatusFlag status={payment.status} />
                </td>
                <td className={`${portalTableClasses.bodyCell} pr-4 text-right`}>
                  <ChevronRightIcon className="ml-auto size-4 text-white/40 group-hover:text-white motion-safe:transition-colors" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
