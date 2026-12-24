'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { formatPrice } from '@/shared/utils/format-price';
import { fill } from '../../lib/content';
import { loadJoinCatalog, requestQuote, submitJoin } from '../actions';
import type { QuoteResult } from '../api/join-api';
import { newIdempotencyKey } from '../lib/idempotency';
import { emptyDetails, priceAt, validateDetails, type DetailsDraft } from '../lib/validation';
import type { JoinCatalog, JoinFieldErrors, JoinPlan, StartResult } from '../types';
import { useJoinDialog } from './join-dialog';
import type { JoinShared } from './join-gym';
import { JoinStepper } from './join-stepper';
import { BranchStep, DetailsStep, PlanStep, ReviewStep, planPriceLabel } from './join-steps';

const PLAN = 0;
const BRANCH = 1;
const DETAILS = 2;
const REVIEW = 3;

type Load = { status: 'loading' } | { status: 'error' } | { status: 'ready'; catalog: JoinCatalog };
type Notice = { message: string; step: number };
type FieldName = keyof JoinFieldErrors;

/**
 * Steps 1–4: membership, branch, details, review. Plans, branches and the total come from the
 * backend for the gym of this website; nothing is priced or activated here. "Continue to
 * payment" creates the pending membership and leaves for Chapa.
 */
export function JoinFlow({
  shared,
  initialPlanId,
}: {
  shared: JoinShared;
  initialPlanId: string | null;
}) {
  const { t, theme, gym } = shared;
  const { reportDirty } = useJoinDialog();
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [step, setStep] = useState(PLAN);
  const [planId, setPlanId] = useState<string | null>(null);
  const [branchId, setBranchId] = useState<string | null>(null);
  const [details, setDetails] = useState<DetailsDraft>(emptyDetails);
  const [showErrors, setShowErrors] = useState(false);
  const [serverErrors, setServerErrors] = useState<JoinFieldErrors>({});
  const [existingAccount, setExistingAccount] = useState(false);
  const [choiceError, setChoiceError] = useState<string | null>(null);
  const [quote, setQuote] = useState<QuoteResult | null>(null);
  const [quoteAttempt, setQuoteAttempt] = useState(0);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submission = useRef<{ signature: string; key: string } | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  const catalog = load.status === 'ready' ? load.catalog : null;
  const plan = catalog?.plans.find((p) => p.id === planId) ?? null;
  const planBranches = useMemo(
    () => (catalog && plan ? catalog.branches.filter((b) => plan.branchIds.includes(b.id)) : []),
    [catalog, plan]
  );
  const branch = catalog?.branches.find((b) => b.id === branchId) ?? null;

  const planOptions = (p: JoinPlan) =>
    catalog ? catalog.branches.filter((b) => p.branchIds.includes(b.id)) : [];

  /** A plan chosen: keep the branch if the plan is sold there; one possible branch is chosen. */
  function choosePlan(id: string) {
    const next = catalog?.plans.find((p) => p.id === id);
    setPlanId(id);
    setChoiceError(null);
    setQuote(null);
    if (!next) return;
    const options = planOptions(next);
    if (!next.requiresBranch) setBranchId(null);
    else if (options.length === 1) setBranchId(options[0].id);
    else if (!options.some((b) => b.id === branchId)) setBranchId(null);
  }

  useEffect(() => {
    let cancelled = false;
    loadJoinCatalog()
      .catch(() => ({ ok: false as const }))
      .then((result) => {
        if (cancelled) return;
        if (!result.ok) return setLoad({ status: 'error' });
        setLoad({ status: 'ready', catalog: result.catalog });
        // A plan chosen on the page ("Join with this plan") skips the plan step.
        const chosen = result.catalog.plans.find((p) => p.id === initialPlanId);
        if (chosen) {
          setPlanId(chosen.id);
          const options = result.catalog.branches.filter((b) => chosen.branchIds.includes(b.id));
          setBranchId(chosen.requiresBranch && options.length === 1 ? options[0].id : null);
          setStep(BRANCH);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [loadAttempt, initialPlanId]);

  // The backend's total for the chosen plan and branch, whenever the review is shown.
  useEffect(() => {
    if (step !== REVIEW || !planId) return;
    let cancelled = false;
    requestQuote(planId, branchId)
      .catch((): QuoteResult => ({ ok: false, code: 'UNKNOWN' }))
      .then((result) => {
        if (!cancelled) setQuote(result);
      });
    return () => {
      cancelled = true;
    };
  }, [step, planId, branchId, quoteAttempt]);

  useEffect(() => {
    reportDirty(Object.values(details).some((value) => value !== ''));
  }, [details, reportDirty]);

  // A new step starts at the top, and screen readers hear its heading.
  useEffect(() => {
    if (!moved.current) return;
    scroller.current?.scrollTo({ top: 0 });
    scroller.current?.querySelector<HTMLElement>('[data-step-heading]')?.focus();
  }, [step]);

  function goTo(next: number) {
    moved.current = true;
    setChoiceError(null);
    if (next === REVIEW) setQuote(null);
    setNotice((current) => (current && current.step === next ? current : null));
    setStep(next);
  }

  const clientErrors = showErrors ? validateDetails(details) : {};
  // Backend errors win until the visitor edits that field (then its entry is undefined).
  const fieldErrors: JoinFieldErrors = { ...clientErrors };
  for (const [name, key] of Object.entries(serverErrors))
    if (key) fieldErrors[name as FieldName] = key;

  function changeDetail(name: keyof DetailsDraft, value: string) {
    setDetails((current) => ({ ...current, [name]: value }));
    if (serverErrors[name]) {
      setServerErrors((current) => ({ ...current, [name]: undefined }));
      if (name === 'email' || name === 'phone') setExistingAccount(false);
    }
  }

  function next() {
    if (step === PLAN) {
      if (!plan) return setChoiceError(t.plan.required);
      return goTo(BRANCH);
    }
    if (step === BRANCH) {
      if (plan?.requiresBranch && !branchId) return setChoiceError(t.branch.required);
      return goTo(DETAILS);
    }
    if (step === DETAILS) {
      const errors = validateDetails(details);
      setShowErrors(true);
      if (Object.keys(errors).length > 0 || Object.values(serverErrors).some(Boolean)) {
        // Focus the first field that needs attention.
        requestAnimationFrame(() =>
          scroller.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
        );
        return;
      }
      return goTo(REVIEW);
    }
    void pay();
  }

  async function pay() {
    if (!plan || !quote?.ok || submitting) return;
    const input = { quoteId: quote.quote.quoteId, planId: plan.id, branchId, details };
    const signature = JSON.stringify(input);
    if (submission.current?.signature !== signature)
      submission.current = { signature, key: newIdempotencyKey() };
    setSubmitting(true);
    setNotice(null);
    let result: StartResult;
    try {
      result = await submitJoin(input, submission.current.key);
    } catch {
      result = { ok: false, code: 'NETWORK' };
    }
    if (result.ok) {
      // Chapa's checkout. The membership becomes active only once the backend verifies payment.
      reportDirty(false);
      window.location.assign(result.started.checkoutUrl);
      return;
    }
    setSubmitting(false);
    const { errors } = t;
    switch (result.code) {
      case 'ACCOUNT_EXISTS_EMAIL':
      case 'ACCOUNT_EXISTS_PHONE': {
        const field = result.code === 'ACCOUNT_EXISTS_EMAIL' ? 'email' : 'phone';
        setServerErrors({
          [field]: field === 'email' ? 'accountExistsEmail' : 'accountExistsPhone',
        });
        setExistingAccount(true);
        return goTo(DETAILS);
      }
      case 'VALIDATION':
        setServerErrors(result.fieldErrors ?? {});
        setShowErrors(true);
        setNotice({ message: errors.validation, step: DETAILS });
        return goTo(DETAILS);
      case 'PLAN_UNAVAILABLE':
        setNotice({ message: errors.planUnavailable, step: PLAN });
        return goTo(PLAN);
      case 'BRANCH_UNAVAILABLE':
        setNotice({ message: errors.branchUnavailable, step: BRANCH });
        return goTo(BRANCH);
      case 'QUOTE_EXPIRED':
        setNotice({ message: errors.quoteExpired, step: REVIEW });
        setQuote(null);
        setQuoteAttempt((n) => n + 1);
        return;
      case 'ALREADY_MEMBER':
        return setNotice({ message: fill(errors.alreadyMember, { gym: gym.name }), step: REVIEW });
      case 'PAYMENT_UNAVAILABLE':
        return setNotice({ message: errors.paymentUnavailable, step: REVIEW });
      default:
        return setNotice({ message: errors.network, step: REVIEW });
    }
  }

  if (load.status !== 'ready') {
    return (
      <>
        <JoinStepper shared={shared} current={PLAN} />
        <div className="grid flex-1 place-items-center p-8 text-center" aria-live="polite">
          {load.status === 'loading' ? (
            <p className={`${theme.muted} motion-safe:animate-pulse`}>{t.loading}</p>
          ) : (
            <div className="max-w-sm">
              <p role="alert">{t.loadError}</p>
              <button
                type="button"
                onClick={() => {
                  setLoad({ status: 'loading' });
                  setLoadAttempt((n) => n + 1);
                }}
                className={`${theme.primary} mt-5`}
              >
                {t.actions.tryAgain}
              </button>
            </div>
          )}
        </div>
      </>
    );
  }

  const { plans, branches } = load.catalog;
  if (plans.length === 0 || branches.length === 0) {
    return (
      <div className="grid flex-1 place-items-center p-8 text-center">
        <div className="max-w-md">
          <h3 className={theme.heading}>{t.unavailable.title}</h3>
          <p className={`mt-3 ${theme.muted}`}>
            {fill(plans.length === 0 ? t.unavailable.noPlans : t.unavailable.noBranches, {
              gym: gym.name,
            })}
          </p>
          <a href={gym.contactHref} className={`${theme.primary} mt-6`}>
            {t.unavailable.contact}
          </a>
        </div>
      </div>
    );
  }

  const price = plan ? (branchId || !plan.requiresBranch ? priceAt(plan, branchId) : null) : null;
  const priceLabel = plan
    ? price !== null
      ? formatPrice(price, plan.currency, gym.locale)
      : planPriceLabel(plan, t, gym.locale)
    : null;

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        next();
      }}
      className="flex min-h-0 flex-1 flex-col"
    >
      <JoinStepper shared={shared} current={step} />
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-7">
        {notice && notice.step === step && (
          <p role="alert" className={`${theme.alert} mb-5`}>
            {notice.message}
          </p>
        )}
        {step === PLAN && (
          <PlanStep
            shared={shared}
            plans={plans}
            branches={branches}
            planId={planId}
            onSelect={choosePlan}
            error={choiceError}
          />
        )}
        {step === BRANCH && plan && (
          <BranchStep
            shared={shared}
            plan={plan}
            branches={planBranches}
            branchId={branchId}
            onSelect={(id) => {
              setBranchId(id);
              setChoiceError(null);
              setQuote(null);
            }}
            error={choiceError}
          />
        )}
        {step === DETAILS && (
          <DetailsStep
            shared={shared}
            details={details}
            onChange={changeDetail}
            errors={fieldErrors}
            existingAccount={existingAccount}
          />
        )}
        {step === REVIEW && plan && (
          <ReviewStep
            shared={shared}
            plan={plan}
            branch={branch}
            details={details}
            quote={quote}
            onEdit={goTo}
            onRetryQuote={() => {
              setQuote(null);
              setQuoteAttempt((n) => n + 1);
            }}
          />
        )}
      </div>
      <div
        className={`${theme.footer} flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3 sm:px-7 ${theme.line}`}
      >
        <p className="min-w-0 text-sm" aria-live="polite">
          {plan && (
            <>
              <span className={theme.muted}>
                {step === REVIEW && quote?.ok ? t.summary.total : t.summary.selected}:
              </span>{' '}
              <span className="font-semibold">
                {plan.name} ·{' '}
                {step === REVIEW && quote?.ok
                  ? formatPrice(quote.quote.total, quote.quote.currency, gym.locale)
                  : priceLabel}
              </span>
            </>
          )}
        </p>
        <div className="ms-auto flex gap-3">
          {step > PLAN && (
            <button
              type="button"
              onClick={() => goTo(step - 1)}
              disabled={submitting}
              className={theme.secondary}
            >
              {t.actions.back}
            </button>
          )}
          <button
            type="submit"
            disabled={step === REVIEW && (!quote?.ok || submitting)}
            aria-busy={submitting || undefined}
            className={theme.primary}
          >
            {step === REVIEW ? (submitting ? t.actions.paying : t.actions.pay) : t.actions.continue}
          </button>
        </div>
      </div>
    </form>
  );
}
