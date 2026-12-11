'use client';

import { useEffect, useRef, useState } from 'react';
import { formatPrice } from '@/shared/utils/format-price';
import { fill } from '../../lib/content';
import { newIdempotencyKey } from '../lib/idempotency';
import { checkJoinStatus, retryPayment, type StatusResult } from '../actions';
import type { JoinConfirmation } from '../types';
import type { JoinShared } from './join-gym';
import { JoinStepper } from './join-stepper';
import { MemberCard, formatDate } from './member-card';

/** While the payment is unconfirmed: check every few seconds, then leave it to the visitor. */
const POLL_MS = 3000;
const MAX_POLLS = 20;

/**
 * After Chapa: the backend's verified state of the payment and membership. The redirect back
 * proves nothing by itself, so this only shows what `checkJoinStatus` returns. Failed and
 * cancelled payments can be paid again for the same registration.
 */
export function PaymentView({
  shared,
  reference,
  onRestart,
  onDone,
}: {
  shared: JoinShared;
  reference: string;
  onRestart: () => void;
  onDone: () => void;
}) {
  const { t, theme, gym } = shared;
  const [result, setResult] = useState<StatusResult | null>(null);
  const [polls, setPolls] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [retrying, setRetrying] = useState(false);
  const [retryFailed, setRetryFailed] = useState(false);
  const retryKey = useRef<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = async (count: number) => {
      const next = await checkJoinStatus(reference).catch((): StatusResult => ({
        ok: false,
        reason: 'error',
      }));
      if (cancelled) return;
      setResult(next);
      setPolls(count);
      if (next.ok && next.status.state === 'pending' && count < MAX_POLLS)
        timer = setTimeout(() => check(count + 1), POLL_MS);
    };
    void check(1);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [reference, attempt]);

  const state = result === null ? 'checking' : result.ok ? result.status.state : result.reason;

  // Announce each new outcome by moving focus to its heading.
  useEffect(() => {
    if (state !== 'checking') headingRef.current?.focus();
  }, [state]);

  function checkAgain() {
    setResult(null);
    setAttempt((n) => n + 1);
  }

  async function payAgain() {
    setRetrying(true);
    setRetryFailed(false);
    retryKey.current ??= newIdempotencyKey();
    const next = await retryPayment(reference, retryKey.current).catch(() => ({
      ok: false as const,
    }));
    if (next.ok) return window.location.assign(next.checkoutUrl);
    retryKey.current = null;
    setRetrying(false);
    setRetryFailed(true);
  }

  if (result?.ok && result.status.state === 'active' && result.status.confirmation) {
    return (
      <Success
        shared={shared}
        confirmation={result.status.confirmation}
        onDone={onDone}
        headingRef={headingRef}
      />
    );
  }

  const content: { title: string; body: string; actions: React.ReactNode } | null =
    state === 'checking'
      ? null
      : state === 'pending' || state === 'active'
        ? {
            title: t.payment.pendingTitle,
            body: polls >= MAX_POLLS ? t.payment.slowBody : t.payment.pendingBody,
            actions:
              polls >= MAX_POLLS ? (
                <button type="button" onClick={checkAgain} className={theme.primary}>
                  {t.payment.checkAgain}
                </button>
              ) : null,
          }
        : state === 'failed' || state === 'cancelled'
          ? {
              title: state === 'failed' ? t.payment.failedTitle : t.payment.cancelledTitle,
              body: state === 'failed' ? t.payment.failedBody : t.payment.cancelledBody,
              actions:
                result?.ok && result.status.canRetry ? (
                  <button
                    type="button"
                    onClick={payAgain}
                    disabled={retrying}
                    aria-busy={retrying || undefined}
                    className={theme.primary}
                  >
                    {retrying ? t.actions.paying : t.payment.payNow}
                  </button>
                ) : (
                  <button type="button" onClick={onRestart} className={theme.primary}>
                    {t.payment.startOver}
                  </button>
                ),
            }
          : state === 'expired'
            ? {
                title: t.payment.expiredTitle,
                body: t.payment.expiredBody,
                actions: (
                  <button type="button" onClick={onRestart} className={theme.primary}>
                    {t.payment.startOver}
                  </button>
                ),
              }
            : state === 'not_found'
              ? {
                  title: t.payment.notFoundTitle,
                  body: fill(t.payment.notFoundBody, { gym: gym.name }),
                  actions: (
                    <button type="button" onClick={onRestart} className={theme.primary}>
                      {t.payment.startOver}
                    </button>
                  ),
                }
              : {
                  title: t.payment.errorTitle,
                  body: t.payment.errorBody,
                  actions: (
                    <button type="button" onClick={checkAgain} className={theme.primary}>
                      {t.payment.checkAgain}
                    </button>
                  ),
                };

  const problem = state === 'failed' || state === 'error' || state === 'not_found';
  const waiting = state === 'checking' || (state === 'pending' && polls < MAX_POLLS);

  return (
    <>
      <JoinStepper shared={shared} current={3} />
      <div className="grid flex-1 place-items-center overflow-y-auto p-6 sm:p-10">
        <div className="w-full max-w-md text-center" aria-live="polite">
          {waiting && (
            <span
              aria-hidden
              className="border-gym-primary mx-auto mb-6 block size-10 rounded-full border-4 border-t-transparent motion-safe:animate-spin"
            />
          )}
          {content === null ? (
            <p className={theme.muted}>{t.payment.checking}</p>
          ) : (
            <>
              <h3
                ref={headingRef}
                tabIndex={-1}
                className={`${theme.heading} focus:outline-none ${problem ? 'text-red-600' : ''}`}
              >
                {content.title}
              </h3>
              <p className={`mt-3 ${theme.muted}`}>{content.body}</p>
              {retryFailed && (
                <p role="alert" className={`${theme.alert} mt-5 text-left`}>
                  {t.errors.paymentUnavailable}
                </p>
              )}
              {content.actions && <div className="mt-6 flex justify-center">{content.actions}</div>}
            </>
          )}
        </div>
      </div>
    </>
  );
}

function Success({
  shared,
  confirmation,
  onDone,
  headingRef,
}: {
  shared: JoinShared;
  confirmation: JoinConfirmation;
  onDone: () => void;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}) {
  const { t, theme, gym } = shared;
  const { payment } = confirmation;
  const receiptUrl = payment.receiptUrl?.startsWith('https://') ? payment.receiptUrl : null;
  return (
    <>
      <JoinStepper shared={shared} current={4} />
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-7 print:overflow-visible print:p-0">
        <div className="print:hidden">
          <h3 ref={headingRef} tabIndex={-1} className={`${theme.heading} focus:outline-none`}>
            {fill(t.success.title, { gym: gym.name })}
          </h3>
          <p className={`mt-2 ${theme.muted}`}>{t.success.body}</p>
        </div>
        <div className="mt-6 grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_14rem] print:mt-0 print:block">
          <div>
            <MemberCard shared={shared} confirmation={confirmation} />
            <p className={`mt-3 text-sm ${theme.muted} print:text-black`}>{t.success.showCode}</p>
          </div>
          <section className={`border-t pt-4 md:border-t-0 md:pt-0 print:hidden ${theme.line}`}>
            <h4 className="font-semibold">{t.success.payment}</h4>
            <dl className="mt-3 grid gap-3 text-sm">
              <div>
                <dt className={theme.muted}>{t.success.amount}</dt>
                <dd className="font-semibold">
                  {formatPrice(payment.amount, payment.currency, gym.locale)}
                </dd>
              </div>
              <div>
                <dt className={theme.muted}>{t.success.paidOn}</dt>
                <dd className="font-semibold">{formatDate(payment.paidAt, gym.locale)}</dd>
              </div>
              <div>
                <dt className={theme.muted}>{t.success.receipt}</dt>
                <dd className="font-mono font-semibold break-all">{payment.receiptNumber}</dd>
              </div>
            </dl>
          </section>
        </div>
      </div>
      <div
        className={`${theme.footer} flex flex-wrap justify-end gap-3 border-t px-5 py-3 sm:px-7 print:hidden ${theme.line}`}
      >
        <button type="button" onClick={() => window.print()} className={theme.secondary}>
          {t.success.print}
        </button>
        {receiptUrl && (
          <a
            href={receiptUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={theme.secondary}
          >
            {t.success.viewReceipt}
          </a>
        )}
        <button type="button" onClick={onDone} className={theme.primary}>
          {t.success.done}
        </button>
      </div>
    </>
  );
}
