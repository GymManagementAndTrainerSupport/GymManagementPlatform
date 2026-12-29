'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type {
  DeskBranchOption,
  DeskMemberRecord,
  DeskPlanOption,
} from '@/features/desk/members/types/desk-members.types';
import {
  getPlansForBranch,
  todayIsoDate,
} from '@/features/desk/members/lib/desk-member-registration';
import { matchesDeskMemberSearch } from '@/features/desk/members/lib/desk-members-query';
import type { Locale } from '@/shared/i18n/config';
import { MembershipStatusFlag } from '@/shared/layout/portal/portal-status-pill';
import {
  portalField,
  portalGlassPanel,
  portalPageTitle,
  portalPrimaryButton,
  portalQuietButton,
} from '@/shared/layout/portal/portal-styles';
import { ChevronLeftIcon, CloseIcon, SearchIcon, UserPlusIcon } from '@/shared/ui/icons';
import { formatShortDate } from '@/shared/utils/format-date';
import { formatPrice } from '@/shared/utils/format-price';
import { computeSaleCoverageDates, evaluateDeskRenewalEligibility } from '../lib/sales-rules';
import type {
  DeskSalesPaymentMethod,
  DeskSalesTransactionRecord,
  DeskSalesTransactionType,
  InitiateDeskSaleInput,
} from '../types/desk-sales.types';
import { type CollectPaymentHandler, TransactionDetailsBody } from './sales-receipt-view';
import { TransactionTypeBadge } from './sales-status-flags';

const LABEL_CLASS =
  'mb-1 block text-[10px] font-semibold tracking-[0.08em] text-white/65 uppercase';

const SECTION_HEADING_CLASS =
  'text-brand-400 text-[11px] font-semibold tracking-[0.12em] uppercase';

function SalesWorkflowFormBody({
  locale,
  gymName,
  mode,
  members,
  branchOptions,
  planOptions,
  initialMemberId,
  activeTransaction,
  isBusy,
  errorMessage,
  onChangeMode,
  onOpenRegisterMember,
  onOpenPendingForMember,
  onInitiateSale,
  onCollectPayment,
  onResetForAnother,
  onClose,
}: {
  locale: Locale;
  gymName: string;
  mode: DeskSalesTransactionType;
  members: DeskMemberRecord[];
  branchOptions: DeskBranchOption[];
  planOptions: DeskPlanOption[];
  initialMemberId: string | null;
  activeTransaction: DeskSalesTransactionRecord | null;
  isBusy: boolean;
  errorMessage: string | null;
  onChangeMode: (nextMode: DeskSalesTransactionType) => void;
  onOpenRegisterMember: () => void;
  onOpenPendingForMember: (memberId: string) => boolean;
  onInitiateSale: (input: InitiateDeskSaleInput) => void;
  onCollectPayment: CollectPaymentHandler;
  onResetForAnother: () => void;
  onClose: () => void;
}) {
  const id = useId();
  const today = useMemo(() => todayIsoDate(), []);

  const [syncedInitialMember, setSyncedInitialMember] = useState(initialMemberId);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(initialMemberId);
  const [memberSearch, setMemberSearch] = useState('');

  const initialMember = members.find((m) => m.id === initialMemberId) ?? null;
  const matchedInitialBranch = initialMember
    ? branchOptions.find((b) => b.name === initialMember.branchName)
    : undefined;

  const [branchId, setBranchId] = useState<string>(
    matchedInitialBranch?.id ?? branchOptions[0]?.id ?? ''
  );
  const [planId, setPlanId] = useState<string>('');
  const [startDate, setStartDate] = useState<string>(today);
  const [paymentMethod, setPaymentMethod] = useState<DeskSalesPaymentMethod>('CASH');

  if (syncedInitialMember !== initialMemberId) {
    setSyncedInitialMember(initialMemberId);
    setSelectedMemberId(initialMemberId);
    const nextMember = members.find((m) => m.id === initialMemberId);
    const nextBranch = nextMember
      ? branchOptions.find((b) => b.name === nextMember.branchName)
      : undefined;
    if (nextBranch) {
      setBranchId(nextBranch.id);
    }
  }

  const selectedMember = useMemo(
    () => members.find((item) => item.id === selectedMemberId) ?? null,
    [members, selectedMemberId]
  );

  const matchingMembers = useMemo(() => {
    const filtered = members.filter((member) => matchesDeskMemberSearch(member, memberSearch));
    return filtered.slice(0, 6);
  }, [members, memberSearch]);

  const branchPlans = useMemo(
    () => getPlansForBranch(planOptions, branchId),
    [planOptions, branchId]
  );

  const resolvedPlan = useMemo(() => {
    const explicit = branchPlans.find((item) => item.id === planId);
    if (explicit) return explicit;
    if (mode === 'RENEWAL' && selectedMember?.membershipPlanName) {
      const current = branchPlans.find((item) => item.name === selectedMember.membershipPlanName);
      if (current) return current;
    }
    return branchPlans[0] ?? null;
  }, [branchPlans, planId, mode, selectedMember]);

  const renewalEligibility = useMemo(() => {
    if (mode !== 'RENEWAL' || !selectedMember) return null;
    return evaluateDeskRenewalEligibility(selectedMember);
  }, [mode, selectedMember]);

  const coverage = useMemo(() => {
    if (!selectedMember || !resolvedPlan) return null;
    return computeSaleCoverageDates({
      member: selectedMember,
      transactionType: mode,
      period: resolvedPlan.period,
      requestedStartDate: startDate,
    });
  }, [selectedMember, resolvedPlan, mode, startDate]);

  // Step 4: Transaction initiated -> show Payment Collection & Receipt view directly in-place
  if (activeTransaction) {
    return (
      <div className="space-y-4">
        <TransactionDetailsBody
          locale={locale}
          gymName={gymName}
          transaction={activeTransaction}
          isPendingPayment={isBusy}
          errorMessage={errorMessage}
          onCollectPayment={onCollectPayment}
        />

        <div className="flex flex-wrap justify-end gap-2 border-t border-white/10 pt-4 print:hidden">
          <button type="button" onClick={onResetForAnother} className={portalQuietButton}>
            New Transaction
          </button>
          <button type="button" onClick={onClose} className={portalPrimaryButton}>
            Done
          </button>
        </div>
      </div>
    );
  }

  const handleSelectMember = (member: DeskMemberRecord) => {
    setSelectedMemberId(member.id);
    const matchingBranch = branchOptions.find((b) => b.name === member.branchName);
    if (matchingBranch) {
      setBranchId(matchingBranch.id);
    }
  };

  const canSubmit =
    Boolean(selectedMember) &&
    Boolean(resolvedPlan) &&
    (mode === 'NEW_SALE' || Boolean(renewalEligibility?.eligible)) &&
    selectedMember?.accountStatus !== 'DEACTIVATED';

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedMember || !resolvedPlan || !canSubmit) return;
    onInitiateSale({
      memberId: selectedMember.id,
      transactionType: mode,
      branchId,
      planId: resolvedPlan.id,
      startDate: mode === 'NEW_SALE' ? startDate : undefined,
      paymentMethod,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
        <TransactionTypeBadge type={mode} />
        <button
          type="button"
          onClick={() => onChangeMode(mode === 'NEW_SALE' ? 'RENEWAL' : 'NEW_SALE')}
          className="text-brand-400 hover:text-brand-300 text-xs font-semibold"
        >
          {mode === 'NEW_SALE' ? 'Switch to Renewal' : 'Switch to New Sale'}
        </button>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="border-l-2 border-red-500 bg-red-500/10 px-3 py-2 text-xs text-red-200"
        >
          {errorMessage}
        </div>
      )}

      {/* 1. Member Selection or Walk-in Registration */}
      <fieldset disabled={isBusy} className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <legend className={SECTION_HEADING_CLASS}>
            {mode === 'RENEWAL' ? '1. Find Member to Renew' : '1. Select or Register Member'}
          </legend>
          {mode === 'NEW_SALE' && (
            <button
              type="button"
              onClick={onOpenRegisterMember}
              className="text-brand-400 hover:text-brand-300 inline-flex items-center gap-1 text-xs font-semibold"
            >
              <UserPlusIcon className="size-3.5" />
              Register new member
            </button>
          )}
        </div>

        {!selectedMember ? (
          <div className="space-y-2.5">
            <div className="relative">
              <label htmlFor={`${id}-member-search`} className="sr-only">
                Find member by name, phone, or member code
              </label>
              <SearchIcon
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/50"
              />
              <input
                id={`${id}-member-search`}
                type="search"
                value={memberSearch}
                onChange={(event) => setMemberSearch(event.target.value)}
                placeholder="Search name, phone, or member code (e.g. SGA-4821)"
                autoComplete="off"
                className={`${portalField} !h-9 w-full pr-3 pl-9 text-sm`}
              />
            </div>

            <ul className="max-h-52 divide-y divide-white/10 overflow-y-auto border border-white/15 bg-black/35">
              {matchingMembers.length === 0 ? (
                <li className="px-3 py-4 text-center text-xs text-white/60">
                  No members match &ldquo;{memberSearch}&rdquo;.
                </li>
              ) : (
                matchingMembers.map((member) => (
                  <li key={member.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectMember(member)}
                      className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left hover:bg-white/10"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">
                          {member.fullName}
                        </p>
                        <p className="text-xs text-white/60">
                          <span className="text-brand-400 font-mono">{member.memberCode}</span> ·{' '}
                          {member.membershipPlanName ?? 'No plan'}
                        </p>
                      </div>
                      <MembershipStatusFlag status={member.membershipStatus} />
                    </button>
                  </li>
                ))
              )}
            </ul>
          </div>
        ) : (
          <div className="border border-white/15 bg-black/40 p-3.5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white">
                  {selectedMember.fullName}
                  <span className="text-brand-400 ml-2 font-mono text-xs">
                    {selectedMember.memberCode}
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-white/65">
                  {selectedMember.phone} · {selectedMember.branchName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMemberId(null)}
                className="text-xs font-medium text-white/70 hover:text-white"
              >
                Change
              </button>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-xs">
              <div className="flex items-center gap-2 text-white/75">
                <span>Current: {selectedMember.membershipPlanName ?? 'No active plan'}</span>
                {selectedMember.membershipExpiresAt && (
                  <span className="text-white/55 tabular-nums">
                    (Exp {formatShortDate(selectedMember.membershipExpiresAt, locale)})
                  </span>
                )}
              </div>
              <MembershipStatusFlag status={selectedMember.membershipStatus} />
            </div>

            {mode === 'RENEWAL' && renewalEligibility && !renewalEligibility.eligible && (
              <div className="mt-3 border-l-2 border-amber-400 bg-amber-400/10 p-2.5 text-xs text-amber-100">
                <p>{renewalEligibility.reason}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {selectedMember.membershipStatus === 'PENDING' && (
                    <button
                      type="button"
                      onClick={() => {
                        const opened = onOpenPendingForMember(selectedMember.id);
                        if (!opened) onChangeMode('NEW_SALE');
                      }}
                      className="text-brand-300 font-semibold hover:underline"
                    >
                      Collect pending payment →
                    </button>
                  )}
                  {(selectedMember.membershipStatus === 'CANCELLED' ||
                    !selectedMember.membershipPlanName) && (
                    <button
                      type="button"
                      onClick={() => onChangeMode('NEW_SALE')}
                      className="text-brand-300 font-semibold hover:underline"
                    >
                      Switch to New Sale →
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </fieldset>

      {/* 2. Plan, Branch & Coverage Review */}
      {selectedMember && (mode === 'NEW_SALE' || renewalEligibility?.eligible) && (
        <>
          <fieldset disabled={isBusy} className="space-y-3 border-t border-white/10 pt-4">
            <legend className={SECTION_HEADING_CLASS}>2. Membership Plan &amp; Duration</legend>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor={`${id}-branch`} className={LABEL_CLASS}>
                  Branch <span className="text-red-400">*</span>
                </label>
                <select
                  id={`${id}-branch`}
                  value={branchId}
                  onChange={(event) => {
                    const nextBranch = event.target.value;
                    setBranchId(nextBranch);
                    const nextPlans = getPlansForBranch(planOptions, nextBranch);
                    if (!nextPlans.some((item) => item.id === planId)) {
                      setPlanId(nextPlans[0]?.id ?? '');
                    }
                  }}
                  className={`${portalField} !h-9 w-full px-2.5 text-sm`}
                >
                  {branchOptions.map((branch) => (
                    <option key={branch.id} value={branch.id} className="bg-zinc-900">
                      {branch.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor={`${id}-plan`} className={LABEL_CLASS}>
                  Plan <span className="text-red-400">*</span>
                </label>
                <select
                  id={`${id}-plan`}
                  value={resolvedPlan?.id ?? ''}
                  onChange={(event) => setPlanId(event.target.value)}
                  className={`${portalField} !h-9 w-full px-2.5 text-sm`}
                >
                  {branchPlans.map((plan) => (
                    <option key={plan.id} value={plan.id} className="bg-zinc-900">
                      {plan.name} — {plan.price.toLocaleString()} {plan.currency}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {mode === 'NEW_SALE' && (
              <div className="max-w-[11rem]">
                <label htmlFor={`${id}-start`} className={LABEL_CLASS}>
                  Start date (FR-MEM-08)
                </label>
                <input
                  id={`${id}-start`}
                  type="date"
                  min={today}
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                  className={`${portalField} !h-9 w-full px-2.5 text-sm`}
                />
              </div>
            )}

            {resolvedPlan && coverage && (
              <div className="flex flex-wrap items-center justify-between gap-3 border border-white/15 bg-black/35 px-3.5 py-2.5 text-xs">
                <div>
                  <p className="text-white/60">
                    {resolvedPlan.period === 'yearly' ? '1 year' : '1 month'} ·{' '}
                    {mode === 'RENEWAL' ? 'Renewal dates (FR-MEM-09)' : 'Coverage dates'}
                  </p>
                  <p className="mt-0.5 font-medium text-white tabular-nums">
                    {formatShortDate(coverage.startDate, locale)} –{' '}
                    {formatShortDate(coverage.endDate, locale)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-white/60">Total due</p>
                  <p className="text-brand-300 mt-0.5 text-base font-bold tabular-nums">
                    {formatPrice(resolvedPlan.price, resolvedPlan.currency, locale)}
                  </p>
                </div>
              </div>
            )}
          </fieldset>

          {/* 3. Payment Method & Confirmation */}
          <fieldset disabled={isBusy} className="space-y-3 border-t border-white/10 pt-4">
            <legend className={SECTION_HEADING_CLASS}>3. Payment Method</legend>

            <div className="inline-flex gap-2">
              {(['CASH', 'CHAPA'] as const).map((method) => {
                const active = paymentMethod === method;
                return (
                  <button
                    key={method}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPaymentMethod(method)}
                    className={`focus-visible:outline-brand-400 h-9 border px-4 text-xs font-semibold focus-visible:outline-2 motion-safe:transition-colors ${
                      active
                        ? 'border-brand-400 bg-brand-400/20 text-brand-300'
                        : 'border-white/20 bg-black/40 text-white/75 hover:border-white/35 hover:text-white'
                    }`}
                  >
                    {method === 'CASH' ? 'Cash (Front Desk)' : 'Chapa (Online)'}
                  </button>
                );
              })}
            </div>

            <p className="text-[11px] text-white/60">
              {paymentMethod === 'CASH'
                ? 'Creates a pending transaction; next step records cash payment and activates the membership.'
                : 'Creates a pending transaction; membership activates only after Chapa confirms payment.'}
            </p>
          </fieldset>
        </>
      )}

      <div className="flex flex-wrap justify-end gap-2 border-t border-white/10 pt-4">
        <button type="button" onClick={onClose} disabled={isBusy} className={portalQuietButton}>
          Cancel
        </button>
        <button type="submit" disabled={isBusy || !canSubmit} className={portalPrimaryButton}>
          {isBusy
            ? 'Creating…'
            : mode === 'RENEWAL'
              ? 'Continue to Renewal Payment'
              : 'Continue to Payment'}
        </button>
      </div>
    </form>
  );
}

/**
 * Large-screen right-hand slide-over side panel for New Sale & Membership Renewal.
 */
export function SalesWorkflowSidePanel({
  locale,
  gymName,
  mode,
  members,
  branchOptions,
  planOptions,
  initialMemberId,
  activeTransaction,
  isBusy,
  errorMessage,
  onChangeMode,
  onOpenRegisterMember,
  onOpenPendingForMember,
  onInitiateSale,
  onCollectPayment,
  onResetForAnother,
  onClose,
}: React.ComponentProps<typeof SalesWorkflowFormBody>) {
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
      aria-label={mode === 'RENEWAL' ? 'Renew Membership' : 'New Membership Sale'}
      onCancel={(event) => {
        event.preventDefault();
        if (!isBusy) onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current && !isBusy) onClose();
      }}
      className="font-display border-t-brand-400 m-0 ml-auto h-dvh max-h-dvh w-full max-w-[33rem] overflow-hidden border-t-2 border-l border-white/15 bg-zinc-950 p-0 text-white shadow-[0_24px_60px_rgba(0,0,0,0.7)] backdrop:bg-black/65 backdrop:backdrop-blur-sm open:flex open:flex-col print:border-0 print:bg-white print:text-black"
    >
      <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-3.5 print:hidden">
        <h2 className="font-heading text-xl font-semibold tracking-[0.02em] uppercase">
          {activeTransaction
            ? activeTransaction.receipt
              ? 'Receipt Issued'
              : 'Collect Payment'
            : mode === 'RENEWAL'
              ? 'Renew Membership'
              : 'New Membership Sale'}
        </h2>
        <button
          type="button"
          onClick={onClose}
          disabled={isBusy}
          aria-label="Close sales panel"
          className="focus-visible:outline-brand-400 grid size-9 place-items-center border border-white/15 text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-2"
        >
          <CloseIcon className="size-4.5" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        <SalesWorkflowFormBody
          locale={locale}
          gymName={gymName}
          mode={mode}
          members={members}
          branchOptions={branchOptions}
          planOptions={planOptions}
          initialMemberId={initialMemberId}
          activeTransaction={activeTransaction}
          isBusy={isBusy}
          errorMessage={errorMessage}
          onChangeMode={onChangeMode}
          onOpenRegisterMember={onOpenRegisterMember}
          onOpenPendingForMember={onOpenPendingForMember}
          onInitiateSale={onInitiateSale}
          onCollectPayment={onCollectPayment}
          onResetForAnother={onResetForAnother}
          onClose={onClose}
        />
      </div>
    </dialog>
  );
}

/**
 * Small-screen full-page New Sale / Renewal form without any modal wrapper.
 */
export function SalesWorkflowFullPage(props: React.ComponentProps<typeof SalesWorkflowFormBody>) {
  return (
    <div className="space-y-4 py-1">
      <div className="print:hidden">
        <button
          type="button"
          onClick={props.onClose}
          disabled={props.isBusy}
          className="focus-visible:outline-brand-400 inline-flex items-center gap-1.5 text-sm font-medium text-white/75 hover:text-white focus-visible:outline-2"
        >
          <ChevronLeftIcon className="size-4" />
          Back to Sales
        </button>
        <h2 className={`${portalPageTitle} mt-3`}>
          {props.activeTransaction
            ? props.activeTransaction.receipt
              ? 'Receipt Issued'
              : 'Collect Payment'
            : props.mode === 'RENEWAL'
              ? 'Renew Membership'
              : 'New Membership Sale'}
        </h2>
      </div>

      <div className={`${portalGlassPanel} p-4`}>
        <SalesWorkflowFormBody {...props} />
      </div>
    </div>
  );
}
