'use client';

import { useMemo, useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { portalFieldSurface, portalGlassPanel } from '@/shared/layout/portal/portal-styles';
import { PortalPagination } from '@/shared/layout/portal/portal-table-parts';
import { paginate } from '@/shared/lib/paginate';
import { PortalSearchField } from '@/shared/ui/portal-search-field';
import { formatCount, formatPrice } from '@/shared/utils/format-price';
import {
  DEFAULT_PAYMENTS_QUERY,
  PAYMENTS_PAGE_SIZE,
  filterAndSortPayments,
  isPaymentsFiltered,
} from '../lib/manager-payments-rules';
import type {
  ManagerPaymentMethod,
  ManagerPaymentRecord,
  ManagerPaymentStatus,
  ManagerPaymentsData,
  ManagerPaymentsQuery,
  ManagerPaymentsSummary,
} from '../types/manager-payments.types';
import { ManagerPaymentDetailsModal } from './manager-payment-details-modal';
import { ManagerPaymentsTable } from './manager-payments-table';

const STATUS_OPTIONS: { value: 'all' | ManagerPaymentStatus; label: string }[] = [
  { value: 'all', label: 'All Statuses' },
  { value: 'SUCCESSFUL', label: 'Successful' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'FAILED', label: 'Failed' },
  { value: 'VOIDED', label: 'Voided' },
];

const METHOD_OPTIONS: { value: 'all' | ManagerPaymentMethod; label: string }[] = [
  { value: 'all', label: 'All Methods' },
  { value: 'CASH', label: 'Cash' },
  { value: 'CHAPA', label: 'Chapa' },
];

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className={`${portalGlassPanel} rounded p-5`}>
      <p className="text-[11px] font-semibold tracking-[0.08em] text-white/60 uppercase">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-white tabular-nums">{value}</p>
    </div>
  );
}

/**
 * Manager Payments oversight workspace:
 * 4 static summary cards + searchable, filterable, paginated transaction table + details/void modal.
 * Deliberately omits any in-page headline (the portal header already renders "Payments").
 */
export function ManagerPaymentsExplorer({
  locale,
  data,
}: {
  locale: Locale;
  data: ManagerPaymentsData;
}) {
  const [payments, setPayments] = useState<ManagerPaymentRecord[]>(data.payments);
  const [summary, setSummary] = useState<ManagerPaymentsSummary>(data.summary);
  const [query, setQuery] = useState<ManagerPaymentsQuery>(DEFAULT_PAYMENTS_QUERY);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const filteredPayments = useMemo(() => filterAndSortPayments(payments, query), [payments, query]);

  const pageResult = useMemo(
    () => paginate(filteredPayments, query.page, PAYMENTS_PAGE_SIZE),
    [filteredPayments, query.page]
  );

  const selectedPayment = useMemo(
    () => (selectedId ? (payments.find((item) => item.id === selectedId) ?? null) : null),
    [payments, selectedId]
  );

  const hasFilters = isPaymentsFiltered(query);

  const updateQuery = (patch: Partial<ManagerPaymentsQuery>) => {
    setQuery((prev) => ({
      ...prev,
      ...patch,
      page: patch.page ?? 1,
    }));
  };

  const handlePaymentVoided = (
    updatedPayment: ManagerPaymentRecord,
    updatedSummary: ManagerPaymentsSummary,
    message: string
  ) => {
    setPayments((prev) =>
      prev.map((item) => (item.id === updatedPayment.id ? updatedPayment : item))
    );
    setSummary(updatedSummary);
    setNotice(message);
  };

  return (
    <div className="space-y-6 py-1 sm:py-2">
      {/* 4 static financial overview cards */}
      <section aria-label="Payment overview" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard
          label="Total Collected Revenue"
          value={formatPrice(summary.totalCollectedRevenue, 'ETB', locale)}
        />
        <SummaryCard
          label="Successful Payments"
          value={formatCount(summary.successfulPaymentsCount, locale)}
        />
        <SummaryCard
          label="Pending Payments"
          value={formatCount(summary.pendingPaymentsCount, locale)}
        />
        <SummaryCard
          label="Failed Payments"
          value={formatCount(summary.failedPaymentsCount, locale)}
        />
      </section>

      {notice && (
        <div
          role="status"
          className="border-brand-400/35 bg-brand-400/10 flex items-center justify-between gap-3 border px-4 py-3 text-sm text-white"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="focus-visible:outline-brand-400 shrink-0 text-xs font-semibold text-white/75 hover:text-white focus-visible:outline-2"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Search & filters */}
      <section aria-label="Payment transactions" className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <PortalSearchField
            label="Search payments"
            placeholder="Search by member name, code, or reference…"
            value={query.search}
            onChange={(value) => updateQuery({ search: value })}
            className="w-full lg:max-w-sm"
          />

          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-end">
            <div>
              <label
                htmlFor="payments-status-filter"
                className="mb-1 block text-[10px] font-semibold tracking-[0.08em] text-white/55 uppercase"
              >
                Status
              </label>
              <select
                id="payments-status-filter"
                value={query.status}
                onChange={(event) =>
                  updateQuery({ status: event.target.value as 'all' | ManagerPaymentStatus })
                }
                className={`${portalFieldSurface} h-10 w-full px-3 text-sm sm:w-auto`}
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value} className="bg-zinc-900">
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="payments-method-filter"
                className="mb-1 block text-[10px] font-semibold tracking-[0.08em] text-white/55 uppercase"
              >
                Method
              </label>
              <select
                id="payments-method-filter"
                value={query.method}
                onChange={(event) =>
                  updateQuery({ method: event.target.value as 'all' | ManagerPaymentMethod })
                }
                className={`${portalFieldSurface} h-10 w-full px-3 text-sm sm:w-auto`}
              >
                {METHOD_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value} className="bg-zinc-900">
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="payments-date-from"
                className="mb-1 block text-[10px] font-semibold tracking-[0.08em] text-white/55 uppercase"
              >
                From
              </label>
              <input
                id="payments-date-from"
                type="date"
                value={query.dateFrom}
                onChange={(event) => updateQuery({ dateFrom: event.target.value })}
                className={`${portalFieldSurface} h-10 w-full px-3 text-sm sm:w-auto`}
              />
            </div>

            <div>
              <label
                htmlFor="payments-date-to"
                className="mb-1 block text-[10px] font-semibold tracking-[0.08em] text-white/55 uppercase"
              >
                To
              </label>
              <input
                id="payments-date-to"
                type="date"
                value={query.dateTo}
                onChange={(event) => updateQuery({ dateTo: event.target.value })}
                className={`${portalFieldSurface} h-10 w-full px-3 text-sm sm:w-auto`}
              />
            </div>

            {hasFilters && (
              <button
                type="button"
                onClick={() => setQuery(DEFAULT_PAYMENTS_QUERY)}
                className="focus-visible:outline-brand-400 col-span-2 inline-flex h-10 items-center justify-center border border-white/20 bg-black/30 px-3 text-xs font-semibold text-white/85 hover:border-white/40 hover:bg-white/10 hover:text-white focus-visible:outline-2 sm:col-span-1"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>

        <ManagerPaymentsTable
          locale={locale}
          payments={pageResult.items}
          emptyMessage={
            hasFilters
              ? 'No payments match the current search or filters.'
              : 'No payment transactions have been recorded for this gym yet.'
          }
          onSelectPayment={(payment) => setSelectedId(payment.id)}
        />

        <PortalPagination
          page={pageResult.page}
          totalPages={pageResult.totalPages}
          totalItems={pageResult.totalItems}
          pageSize={PAYMENTS_PAGE_SIZE}
          onPageChange={(nextPage) => updateQuery({ page: nextPage })}
        />
      </section>

      {selectedPayment && (
        <ManagerPaymentDetailsModal
          locale={locale}
          payment={selectedPayment}
          onClose={() => setSelectedId(null)}
          onPaymentVoided={handlePaymentVoided}
        />
      )}
    </div>
  );
}
