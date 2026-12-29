'use client';

import { useId, useMemo, useRef, useState, useTransition } from 'react';
import {
  DeskMemberRegistrationFullPage,
  DeskMemberRegistrationSidePanel,
} from '@/features/desk/members/components/desk-member-registration-form';
import type { DeskMemberRecord } from '@/features/desk/members/types/desk-members.types';
import type { Locale } from '@/shared/i18n/config';
import {
  portalField,
  portalGlassPanel,
  portalPrimaryButton,
  portalQuietButton,
} from '@/shared/layout/portal/portal-styles';
import { PortalPagination } from '@/shared/layout/portal/portal-table-parts';
import { paginate } from '@/shared/lib/paginate';
import { CloseIcon, PlusIcon, ReceiptIcon, RefreshCwIcon, SearchIcon } from '@/shared/ui/icons';
import { useMediaQuery } from '@/shared/ui/use-media-query';
import { matchesMemberCode } from '@/shared/utils/member-code';
import { collectDeskPaymentAction, initiateDeskSaleAction } from '../actions';
import {
  DEFAULT_DESK_SALES_QUERY,
  DESK_SALES_PAGE_SIZE,
  applyDeskSalesQuery,
} from '../lib/sales-rules';
import type {
  CollectDeskPaymentOutcome,
  DeskSalesPageData,
  DeskSalesPaymentMethod,
  DeskSalesPaymentStatus,
  DeskSalesTransactionRecord,
  DeskSalesTransactionType,
  DeskSalesTransactionsQuery,
  InitiateDeskSaleInput,
} from '../types/desk-sales.types';
import { TransactionDetailsFullPage, TransactionDetailsSidePanel } from './sales-receipt-view';
import { SalesWorkflowFullPage, SalesWorkflowSidePanel } from './sales-transaction-form';
import { SalesTransactionsTable } from './sales-transactions-table';

function resolveInitialState(
  data: DeskSalesPageData,
  options: {
    initialMode?: string;
    initialMemberCode?: string;
    initialStatus?: string;
  }
) {
  const code = options.initialMemberCode?.trim() ?? '';
  const matchedMember = code
    ? (data.members.find((m) => matchesMemberCode(m.memberCode, code)) ?? null)
    : null;

  let statusFilter: DeskSalesTransactionsQuery['status'] = 'all';
  if (
    options.initialStatus === 'PENDING' ||
    options.initialStatus === 'PAID' ||
    options.initialStatus === 'FAILED'
  ) {
    statusFilter = options.initialStatus;
  }

  let initialWorkflowOpen = false;
  let initialWorkflowMode: DeskSalesTransactionType = 'NEW_SALE';
  let initialWorkflowMemberId: string | null = null;
  let initialDetailsTxId: string | null = null;

  if (options.initialMode === 'renew') {
    initialWorkflowOpen = true;
    initialWorkflowMode = 'RENEWAL';
    initialWorkflowMemberId = matchedMember?.id ?? null;
  } else if (options.initialMode === 'sell') {
    initialWorkflowOpen = true;
    initialWorkflowMode = 'NEW_SALE';
    initialWorkflowMemberId = matchedMember?.id ?? null;
  } else if (options.initialMode === 'pending' && matchedMember) {
    const pendingTx = data.transactions.find(
      (tx) => tx.memberId === matchedMember.id && tx.paymentStatus !== 'PAID'
    );
    if (pendingTx) {
      initialDetailsTxId = pendingTx.id;
    } else {
      statusFilter = 'PENDING';
    }
  }

  return {
    statusFilter,
    initialWorkflowOpen,
    initialWorkflowMode,
    initialWorkflowMemberId,
    initialDetailsTxId,
  };
}

export function DeskSalesWorkspace({
  locale,
  initialData,
  initialMode,
  initialMemberCode,
  initialStatus,
}: {
  locale: Locale;
  initialData: DeskSalesPageData;
  initialMode?: string;
  initialMemberCode?: string;
  initialStatus?: string;
}) {
  const searchId = useId();
  const isDesktop = useMediaQuery('(min-width: 48rem)');

  const resolvedInit = resolveInitialState(initialData, {
    initialMode,
    initialMemberCode,
    initialStatus,
  });

  const [syncedData, setSyncedData] = useState(initialData);
  const [members, setMembers] = useState<DeskMemberRecord[]>(initialData.members);
  const [transactions, setTransactions] = useState<DeskSalesTransactionRecord[]>(
    initialData.transactions
  );

  if (syncedData !== initialData) {
    setSyncedData(initialData);
    setMembers(initialData.members);
    setTransactions(initialData.transactions);
  }

  const [query, setQuery] = useState<DeskSalesTransactionsQuery>({
    ...DEFAULT_DESK_SALES_QUERY,
    status: resolvedInit.statusFilter,
  });

  const [workflowOpen, setWorkflowOpen] = useState(resolvedInit.initialWorkflowOpen);
  const [workflowMode, setWorkflowMode] = useState<DeskSalesTransactionType>(
    resolvedInit.initialWorkflowMode
  );
  const [workflowMemberId, setWorkflowMemberId] = useState<string | null>(
    resolvedInit.initialWorkflowMemberId
  );
  const [workflowTxId, setWorkflowTxId] = useState<string | null>(null);
  const [registerMemberOpen, setRegisterMemberOpen] = useState(false);

  const [detailsTxId, setDetailsTxId] = useState<string | null>(resolvedInit.initialDetailsTxId);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isBusy, startTransition] = useTransition();
  const initIdemRef = useRef<string | null>(null);

  const filtered = useMemo(() => applyDeskSalesQuery(transactions, query), [transactions, query]);
  const paged = useMemo(
    () => paginate(filtered, query.page, DESK_SALES_PAGE_SIZE),
    [filtered, query.page]
  );

  const activeWorkflowTx = useMemo(
    () => (workflowTxId ? (transactions.find((t) => t.id === workflowTxId) ?? null) : null),
    [transactions, workflowTxId]
  );
  const detailsTx = useMemo(
    () => (detailsTxId ? (transactions.find((t) => t.id === detailsTxId) ?? null) : null),
    [transactions, detailsTxId]
  );

  const updateFilter = <K extends keyof Omit<DeskSalesTransactionsQuery, 'page'>>(
    key: K,
    value: DeskSalesTransactionsQuery[K]
  ) => setQuery((current) => ({ ...current, [key]: value, page: 1 }));

  const isFiltered =
    query.search.trim().length > 0 || query.status !== 'all' || query.type !== 'all';

  const openWorkflow = (mode: DeskSalesTransactionType, memberId: string | null = null) => {
    setDetailsTxId(null);
    setRegisterMemberOpen(false);
    setWorkflowMode(mode);
    setWorkflowMemberId(memberId);
    setWorkflowTxId(null);
    setActionError(null);
    initIdemRef.current = `sale-init-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setWorkflowOpen(true);
    if (!isDesktop && typeof window !== 'undefined') {
      window.scrollTo({ top: 0 });
    }
  };

  const handleInitiateSale = (input: InitiateDeskSaleInput) => {
    setActionError(null);
    startTransition(async () => {
      try {
        const res = await initiateDeskSaleAction({
          locale,
          ...input,
          idempotencyKey: initIdemRef.current ?? undefined,
        });
        if (!res.ok) {
          setActionError(res.message);
          return;
        }
        setTransactions((prev) => [
          res.transaction,
          ...prev.filter((item) => item.id !== res.transaction.id),
        ]);
        setMembers((prev) =>
          prev.map((m) => (m.id === res.updatedMember.id ? res.updatedMember : m))
        );
        setWorkflowTxId(res.transaction.id);
        setQuery((prev) => ({ ...prev, page: 1 }));
      } catch {
        setActionError('Unable to initiate the transaction right now. Please try again.');
      }
    });
  };

  const handleCollectPayment = (args: {
    transactionId: string;
    paymentMethod: DeskSalesPaymentMethod;
    outcome: CollectDeskPaymentOutcome;
    receptionistPassword?: string;
  }) => {
    setActionError(null);
    const idempotencyKey = `pay-${args.transactionId}-${args.paymentMethod}-${args.outcome}-${Date.now()}`;
    startTransition(async () => {
      try {
        const res = await collectDeskPaymentAction({
          locale,
          transactionId: args.transactionId,
          paymentMethod: args.paymentMethod,
          outcome: args.outcome,
          idempotencyKey,
          receptionistPassword: args.receptionistPassword,
        });
        if (!res.ok) {
          setActionError(res.message);
          return;
        }
        setTransactions((prev) =>
          prev.map((item) => (item.id === res.transaction.id ? res.transaction : item))
        );
        if (res.updatedMember) {
          setMembers((prev) =>
            prev.map((m) => (m.id === res.updatedMember!.id ? res.updatedMember! : m))
          );
        }
      } catch {
        setActionError('Payment processing failed unexpectedly. Please try again.');
      }
    });
  };

  const handleOpenPendingForMember = (memberId: string): boolean => {
    const pendingTx = transactions.find(
      (tx) => tx.memberId === memberId && tx.paymentStatus !== 'PAID'
    );
    if (!pendingTx) return false;
    setWorkflowOpen(false);
    setWorkflowTxId(null);
    setActionError(null);
    setDetailsTxId(pendingTx.id);
    return true;
  };

  const handleMemberRegistered = (created: DeskMemberRecord) => {
    setMembers((prev) => [created, ...prev.filter((item) => item.id !== created.id)]);
    setWorkflowMemberId(created.id);
    setRegisterMemberOpen(false);
    setWorkflowOpen(true);
  };

  // Mobile (< md) full-page sub-views without modal wrappers
  if (!isDesktop && registerMemberOpen) {
    return (
      <DeskMemberRegistrationFullPage
        locale={locale}
        branchOptions={initialData.branchOptions}
        planOptions={initialData.planOptions}
        trainerOptions={initialData.trainerOptions}
        includePlanOption={false}
        backLabel="Back to Sales"
        onMemberRegistered={handleMemberRegistered}
        onClose={() => {
          setRegisterMemberOpen(false);
          setWorkflowOpen(true);
        }}
      />
    );
  }

  if (!isDesktop && workflowOpen) {
    return (
      <SalesWorkflowFullPage
        locale={locale}
        gymName={initialData.gym.name}
        mode={workflowMode}
        members={members}
        branchOptions={initialData.branchOptions}
        planOptions={initialData.planOptions}
        initialMemberId={workflowMemberId}
        activeTransaction={activeWorkflowTx}
        isBusy={isBusy}
        errorMessage={actionError}
        onChangeMode={(nextMode) => {
          setWorkflowMode(nextMode);
          setActionError(null);
        }}
        onOpenRegisterMember={() => {
          setWorkflowOpen(false);
          setRegisterMemberOpen(true);
        }}
        onOpenPendingForMember={handleOpenPendingForMember}
        onInitiateSale={handleInitiateSale}
        onCollectPayment={handleCollectPayment}
        onResetForAnother={() => openWorkflow(workflowMode, null)}
        onClose={() => setWorkflowOpen(false)}
      />
    );
  }

  if (!isDesktop && detailsTx) {
    return (
      <TransactionDetailsFullPage
        locale={locale}
        gymName={initialData.gym.name}
        transaction={detailsTx}
        isPendingPayment={isBusy}
        errorMessage={actionError}
        onCollectPayment={handleCollectPayment}
        onClose={() => {
          setDetailsTxId(null);
          setActionError(null);
        }}
      />
    );
  }

  return (
    <div className="space-y-6 py-1 sm:py-2">
      {/* Primary Sales Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-white/80">
          Sell new memberships, renew existing plans, collect payments, and issue receipts.
        </p>

        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => openWorkflow('RENEWAL', null)}
            className={`${portalQuietButton} flex-1 whitespace-nowrap sm:flex-initial`}
          >
            <RefreshCwIcon className="size-4" />
            Renew Plan
          </button>
          <button
            type="button"
            onClick={() => openWorkflow('NEW_SALE', null)}
            className={`${portalPrimaryButton} flex-1 sm:flex-initial`}
          >
            <PlusIcon className="size-4" />
            New Sale
          </button>
        </div>
      </div>

      {/* Compact Recent Transactions Search & Filters */}
      <section aria-labelledby="recent-transactions-heading" className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <h3 id="recent-transactions-heading" className="text-sm font-semibold text-white">
            Recent Transactions{' '}
            <span className="font-normal text-white/55 tabular-nums">({filtered.length})</span>
          </h3>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative min-w-0 sm:w-64">
              <label htmlFor={searchId} className="sr-only">
                Search transactions by member, code, plan, or receipt
              </label>
              <SearchIcon
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/50"
              />
              <input
                id={searchId}
                type="search"
                value={query.search}
                onChange={(event) => updateFilter('search', event.target.value)}
                placeholder="Member, code, plan, or receipt"
                autoComplete="off"
                className={`${portalField} w-full pr-3 pl-9`}
              />
            </div>

            <div className="flex gap-2">
              <select
                aria-label="Filter by payment status"
                value={query.status}
                onChange={(event) =>
                  updateFilter('status', event.target.value as 'all' | DeskSalesPaymentStatus)
                }
                className={`${portalField} px-3`}
              >
                <option value="all" className="bg-zinc-900">
                  All statuses
                </option>
                <option value="PENDING" className="bg-zinc-900">
                  Pending
                </option>
                <option value="PAID" className="bg-zinc-900">
                  Paid
                </option>
                <option value="FAILED" className="bg-zinc-900">
                  Failed
                </option>
              </select>

              <select
                aria-label="Filter by transaction type"
                value={query.type}
                onChange={(event) =>
                  updateFilter('type', event.target.value as 'all' | DeskSalesTransactionType)
                }
                className={`${portalField} px-3`}
              >
                <option value="all" className="bg-zinc-900">
                  All types
                </option>
                <option value="NEW_SALE" className="bg-zinc-900">
                  New Sale
                </option>
                <option value="RENEWAL" className="bg-zinc-900">
                  Renewal
                </option>
              </select>
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className={`${portalGlassPanel} px-6 py-12 text-center`}>
            <span className="mx-auto grid size-10 place-items-center border border-white/20 bg-white/10">
              <ReceiptIcon className="size-5 text-white/75" />
            </span>
            <p className="mt-3 text-sm font-semibold text-white">
              {isFiltered
                ? 'No transactions match your search or filters.'
                : 'No sales recorded yet.'}
            </p>
            {isFiltered && (
              <button
                type="button"
                onClick={() => setQuery(DEFAULT_DESK_SALES_QUERY)}
                className={`${portalQuietButton} mt-4`}
              >
                <CloseIcon className="size-4" />
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            <SalesTransactionsTable
              locale={locale}
              transactions={paged.items}
              onSelectTransaction={(tx) => {
                setActionError(null);
                setDetailsTxId(tx.id);
              }}
            />
            <PortalPagination
              page={paged.page}
              totalPages={paged.totalPages}
              totalItems={paged.totalItems}
              pageSize={paged.pageSize}
              onPageChange={(nextPage) => setQuery((current) => ({ ...current, page: nextPage }))}
            />
          </>
        )}
      </section>

      {/* Large-screen Side Panels */}
      {isDesktop && registerMemberOpen && (
        <DeskMemberRegistrationSidePanel
          locale={locale}
          branchOptions={initialData.branchOptions}
          planOptions={initialData.planOptions}
          trainerOptions={initialData.trainerOptions}
          includePlanOption={false}
          onMemberRegistered={handleMemberRegistered}
          onClose={() => {
            setRegisterMemberOpen(false);
            setWorkflowOpen(true);
          }}
        />
      )}

      {isDesktop && workflowOpen && !registerMemberOpen && (
        <SalesWorkflowSidePanel
          locale={locale}
          gymName={initialData.gym.name}
          mode={workflowMode}
          members={members}
          branchOptions={initialData.branchOptions}
          planOptions={initialData.planOptions}
          initialMemberId={workflowMemberId}
          activeTransaction={activeWorkflowTx}
          isBusy={isBusy}
          errorMessage={actionError}
          onChangeMode={(nextMode) => {
            setWorkflowMode(nextMode);
            setActionError(null);
          }}
          onOpenRegisterMember={() => {
            setWorkflowOpen(false);
            setRegisterMemberOpen(true);
          }}
          onOpenPendingForMember={handleOpenPendingForMember}
          onInitiateSale={handleInitiateSale}
          onCollectPayment={handleCollectPayment}
          onResetForAnother={() => openWorkflow(workflowMode, null)}
          onClose={() => setWorkflowOpen(false)}
        />
      )}

      {isDesktop && detailsTx && (
        <TransactionDetailsSidePanel
          locale={locale}
          gymName={initialData.gym.name}
          transaction={detailsTx}
          isPendingPayment={isBusy}
          errorMessage={actionError}
          onCollectPayment={handleCollectPayment}
          onClose={() => {
            setDetailsTxId(null);
            setActionError(null);
          }}
        />
      )}
    </div>
  );
}
