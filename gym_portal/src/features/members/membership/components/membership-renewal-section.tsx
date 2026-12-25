'use client';

import { useEffect, useId, useRef, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import {
  portalGlassPanel,
  portalPrimaryButton,
  portalQuietButton,
} from '@/shared/layout/portal/portal-styles';
import { AlertCircleIcon, CheckCheckIcon, CloseIcon } from '@/shared/ui/icons';
import { formatShortDate } from '@/shared/utils/format-date';
import { formatPrice } from '@/shared/utils/format-price';
import { processSimulatedRenewalAction } from '../actions';
import type {
  MemberMembershipDetails,
  RenewalEligibility,
  RenewalPlanOption,
  RenewalTransactionResult,
  SimulatedRenewalOutcome,
} from '../types/membership.types';

export function MembershipRenewalSection({
  locale,
  membership,
  renewalOptions,
  eligibility,
  onMembershipUpdated,
}: {
  locale: Locale;
  membership: MemberMembershipDetails | null;
  renewalOptions: RenewalPlanOption[];
  eligibility: RenewalEligibility | null;
  onMembershipUpdated: (updated: MemberMembershipDetails) => void;
}) {
  const [selectedPlanId, setSelectedPlanId] = useState<string>(
    () => membership?.planId ?? renewalOptions[0]?.id ?? ''
  );
  const [reviewOpen, setReviewOpen] = useState(false);
  const [lastTransaction, setLastTransaction] = useState<RenewalTransactionResult | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const idempotencyKeyRef = useRef<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const modalTitleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (reviewOpen && !dialog.open) dialog.showModal();
    if (!reviewOpen && dialog.open) dialog.close();
  }, [reviewOpen]);

  if (!membership) return null;

  const selectedPlan =
    renewalOptions.find((plan) => plan.id === selectedPlanId) ?? renewalOptions[0] ?? null;

  const projectedEndDate =
    selectedPlan && eligibility
      ? eligibility.projectedEndDateByPeriod[selectedPlan.billingPeriod]
      : null;

  const openReviewModal = () => {
    idempotencyKeyRef.current = `demo-renew-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setActionError(null);
    setReviewOpen(true);
  };

  const submitSimulatedOutcome = (outcome: SimulatedRenewalOutcome) => {
    if (!selectedPlan) return;
    setActionError(null);
    startTransition(async () => {
      try {
        const res = await processSimulatedRenewalAction({
          locale,
          membershipId: membership.id,
          planId: selectedPlan.id,
          outcome,
          idempotencyKey: idempotencyKeyRef.current ?? undefined,
        });
        setLastTransaction(res);
        setReviewOpen(false);
        if (res.ok && res.updatedMembership) {
          onMembershipUpdated(res.updatedMembership);
        }
      } catch {
        setActionError('Simulated renewal request failed unexpectedly. Please try again.');
      }
    });
  };

  return (
    <section
      aria-labelledby="membership-renewal-heading"
      className={`${portalGlassPanel} rounded p-5 sm:p-6`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/15 pb-4">
        <div>
          <p className="text-xs font-medium tracking-[0.04em] text-white/75 uppercase">
            Membership Renewal
          </p>
          <h3
            id="membership-renewal-heading"
            className="mt-1 text-lg font-semibold tracking-tight text-white"
          >
            Extend or switch your membership plan
          </h3>
        </div>
        <span className="rounded border border-amber-300/35 bg-amber-400/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-amber-200 uppercase">
          Demo Checkout
        </span>
      </div>

      {eligibility && !eligibility.eligible ? (
        <div className="mt-4 rounded border border-amber-300/35 bg-amber-400/10 p-4 text-xs text-amber-100">
          <p className="font-semibold">Renewal unavailable</p>
          <p className="mt-1 text-amber-100/85">{eligibility.reason}</p>
        </div>
      ) : (
        <>
          {renewalOptions.length > 0 && (
            <div className="mt-4 space-y-2.5" role="radiogroup" aria-label="Renewal plans">
              {renewalOptions.map((plan) => {
                const checked = selectedPlan?.id === plan.id;
                return (
                  <label
                    key={plan.id}
                    className={`flex cursor-pointer items-start justify-between gap-4 rounded border p-3.5 motion-safe:transition-colors ${
                      checked
                        ? 'border-brand-400 bg-brand-400/10'
                        : 'border-white/15 bg-black/30 hover:border-white/30'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="renewal-plan"
                        value={plan.id}
                        checked={checked}
                        onChange={() => setSelectedPlanId(plan.id)}
                        className="accent-brand-400 mt-1 size-4 shrink-0"
                      />
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {plan.name}
                          {plan.id === membership.planId && (
                            <span className="text-brand-300 ml-2 text-[11px] font-medium">
                              Current plan
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 text-xs text-white/70">{plan.description}</p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-sm font-semibold text-white tabular-nums">
                        {formatPrice(plan.feeAmount, plan.currency, locale)}
                      </p>
                      <p className="text-[11px] text-white/60">
                        {plan.billingPeriod === 'YEARLY' ? 'per year' : 'per month'}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          )}

          {selectedPlan && eligibility && projectedEndDate && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded border border-white/15 bg-black/35 px-4 py-3 text-xs">
              <div>
                <p className="text-white/65">Next coverage period (SRS FR-MEM-09)</p>
                <p className="mt-0.5 font-medium text-white tabular-nums">
                  {formatShortDate(eligibility.suggestedStartDate, locale)} →{' '}
                  {formatShortDate(projectedEndDate, locale)}
                </p>
              </div>
              <button type="button" onClick={openReviewModal} className={portalPrimaryButton}>
                Review &amp; Renew
              </button>
            </div>
          )}
        </>
      )}

      {lastTransaction && (
        <div
          role="status"
          className={`mt-4 rounded border p-4 text-xs ${
            lastTransaction.outcome === 'PAID'
              ? 'border-brand-400/40 bg-brand-400/15 text-white'
              : lastTransaction.outcome === 'CANCELLED'
                ? 'border-white/25 bg-white/10 text-white'
                : 'border-rose-300/40 bg-rose-500/15 text-white'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {lastTransaction.outcome === 'PAID' ? (
              <CheckCheckIcon className="text-brand-300 mt-0.5 size-4 shrink-0" />
            ) : (
              <AlertCircleIcon
                className={`mt-0.5 size-4 shrink-0 ${
                  lastTransaction.outcome === 'CANCELLED' ? 'text-white/75' : 'text-rose-200'
                }`}
              />
            )}
            <div className="min-w-0 flex-1">
              <p className="font-semibold">
                {lastTransaction.outcome === 'PAID'
                  ? 'Simulated renewal completed'
                  : lastTransaction.outcome === 'CANCELLED'
                    ? 'Simulated renewal cancelled'
                    : 'Simulated payment failed'}
              </p>
              <p className="mt-1 text-white/80">{lastTransaction.message}</p>
              <p className="mt-1.5 font-mono text-[11px] text-white/70">
                Ref: {lastTransaction.reference}
                {lastTransaction.receiptNumber && ` · Receipt: #${lastTransaction.receiptNumber}`}
              </p>
              {lastTransaction.outcome === 'FAILED' && (
                <button
                  type="button"
                  onClick={openReviewModal}
                  className="text-brand-300 mt-2 font-semibold hover:underline"
                >
                  Retry simulated renewal
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Renewal confirmation & simulated checkout dialog */}
      <dialog
        ref={dialogRef}
        aria-labelledby={modalTitleId}
        onCancel={(event) => {
          event.preventDefault();
          if (!pending) setReviewOpen(false);
        }}
        className="m-auto w-full max-w-md rounded border border-white/20 bg-zinc-950 p-0 text-white shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-sm"
      >
        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3 border-b border-white/15 pb-3">
            <div>
              <p className="text-[10px] font-bold tracking-[0.12em] text-amber-200 uppercase">
                Development Simulation · Not Real Chapa
              </p>
              <h4 id={modalTitleId} className="mt-1 text-base font-semibold text-white">
                Confirm Membership Renewal
              </h4>
            </div>
            <button
              type="button"
              disabled={pending}
              onClick={() => setReviewOpen(false)}
              aria-label="Close modal"
              className="grid size-8 place-items-center rounded text-white/65 hover:bg-white/10 hover:text-white"
            >
              <CloseIcon className="size-4" />
            </button>
          </div>

          {selectedPlan && eligibility && projectedEndDate && (
            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-white/65">Plan</dt>
                <dd className="font-semibold text-white">{selectedPlan.name}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-white/65">Coverage</dt>
                <dd className="text-white">{selectedPlan.branchCoverageLabel}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-white/65">Renewal Dates</dt>
                <dd className="text-white tabular-nums">
                  {formatShortDate(eligibility.suggestedStartDate, locale)} –{' '}
                  {formatShortDate(projectedEndDate, locale)}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-t border-white/15 pt-2.5">
                <dt className="text-white/65">Total Due</dt>
                <dd className="text-base font-bold text-brand-300 tabular-nums">
                  {formatPrice(selectedPlan.feeAmount, selectedPlan.currency, locale)}
                </dd>
              </div>
            </dl>
          )}

          <p
            role="note"
            className="mt-4 rounded border border-amber-300/30 bg-amber-400/10 p-3 text-xs text-amber-100"
          >
            Simulated checkout only: choose an outcome below to test renewal states. No real money
            is charged and no live Chapa transaction is created.
          </p>

          {actionError && (
            <p role="alert" className="mt-3 text-xs text-rose-300">
              {actionError}
            </p>
          )}

          <div className="mt-5 grid gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() => submitSimulatedOutcome('PAID')}
              className={`${portalPrimaryButton} w-full rounded`}
            >
              {pending ? 'Processing simulation…' : 'Simulate successful payment'}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => submitSimulatedOutcome('FAILED')}
              className={`${portalQuietButton} w-full rounded`}
            >
              Simulate failed payment
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => submitSimulatedOutcome('CANCELLED')}
              className={`${portalQuietButton} w-full rounded border-transparent text-white/75`}
            >
              Cancel renewal
            </button>
          </div>
        </div>
      </dialog>
    </section>
  );
}
