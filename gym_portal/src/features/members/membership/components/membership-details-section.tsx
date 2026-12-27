import type { Locale } from '@/shared/i18n/config';
import { MembershipStatusPill } from '@/shared/layout/portal/portal-status-pill';
import { portalGlassPanel } from '@/shared/layout/portal/portal-styles';
import { formatShortDate } from '@/shared/utils/format-date';
import { formatPrice } from '@/shared/utils/format-price';
import type { MemberMembershipDetails } from '../types/membership.types';

const BILLING_LABELS = {
  MONTHLY: 'Monthly subscription',
  YEARLY: 'Annual subscription',
} as const;

const PAYMENT_LABELS = {
  PAID: { text: 'Paid', className: 'text-brand-300' },
  PENDING: { text: 'Pending confirmation', className: 'text-amber-200' },
  FAILED: { text: 'Payment failed', className: 'text-rose-200' },
} as const;

export function MembershipDetailsSection({
  locale,
  membership,
}: {
  locale: Locale;
  membership: MemberMembershipDetails | null;
}) {
  return (
    <section
      aria-labelledby="membership-details-heading"
      className={`${portalGlassPanel} rounded p-5 sm:p-6`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/15 pb-4">
        <div>
          <p className="text-xs font-medium tracking-[0.04em] text-white/75 uppercase">
            Membership Details
          </p>
          <h3
            id="membership-details-heading"
            className="mt-1 text-xl font-semibold tracking-tight text-white"
          >
            {membership ? membership.planName : 'No active membership'}
          </h3>
          {membership && (
            <p className="mt-0.5 text-xs text-white/70">
              {membership.gymName} · {BILLING_LABELS[membership.billingPeriod]}
            </p>
          )}
        </div>

        {membership && <MembershipStatusPill status={membership.status} />}
      </div>

      {membership ? (
        <dl className="mt-5 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-xs text-white/60">Subscription Fee</dt>
            <dd className="mt-1 font-semibold text-white tabular-nums">
              {formatPrice(membership.feeAmount, membership.currency, locale)}{' '}
              <span className="text-xs font-normal text-white/65">
                / {membership.billingPeriod === 'YEARLY' ? 'year' : 'month'}
              </span>
            </dd>
          </div>

          <div>
            <dt className="text-xs text-white/60">Branch Access</dt>
            <dd className="mt-1 font-semibold text-white">{membership.branchCoverageLabel}</dd>
            <dd className="mt-0.5 text-xs text-white/65">
              {membership.allowedBranchNames.join(', ')}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-white/60">Start Date</dt>
            <dd className="mt-1 font-semibold text-white tabular-nums">
              {formatShortDate(membership.startedAt, locale)}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-white/60">Expiration Date</dt>
            <dd className="mt-1 font-semibold text-white tabular-nums">
              {formatShortDate(membership.expiresAt, locale)}
              {membership.status !== 'EXPIRED' && membership.status !== 'CANCELLED' && (
                <span className="text-brand-300 ml-2 text-xs font-medium">
                  ({membership.daysRemaining} {membership.daysRemaining === 1 ? 'day' : 'days'}{' '}
                  left)
                </span>
              )}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-white/60">Member Identification Code</dt>
            <dd className="mt-1 font-mono text-sm font-bold tracking-[0.1em] text-white">
              {membership.memberCode}
            </dd>
          </div>

          {membership.latestPaymentStatus && (
            <div>
              <dt className="text-xs text-white/60">Last Payment &amp; Receipt</dt>
              <dd className="mt-1 font-semibold">
                <span className={PAYMENT_LABELS[membership.latestPaymentStatus].className}>
                  {PAYMENT_LABELS[membership.latestPaymentStatus].text}
                </span>
                {membership.latestReceiptNumber && (
                  <span className="ml-2 font-mono text-xs font-normal text-white/70">
                    #{membership.latestReceiptNumber}
                  </span>
                )}
              </dd>
            </div>
          )}
        </dl>
      ) : (
        <div className="mt-5 py-3 text-sm text-white/75">
          <p>You do not have an active or historical membership record at this gym yet.</p>
          <p className="mt-1 text-xs text-white/60">
            Visit a branch front desk or join a plan from the gym&apos;s public website to activate
            your membership.
          </p>
        </div>
      )}
    </section>
  );
}
