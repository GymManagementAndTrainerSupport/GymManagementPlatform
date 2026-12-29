'use client';

import type { Locale } from '@/shared/i18n/config';
import { MembershipStatusFlag } from '@/shared/layout/portal/portal-status-pill';
import { portalPrimaryButton, portalQuietButton } from '@/shared/layout/portal/portal-styles';
import { AlertCircleIcon, CameraIcon, CheckIcon, CloseIcon } from '@/shared/ui/icons';
import { formatShortDate } from '@/shared/utils/format-date';
import type { DeskCheckInEvaluation, DeskCheckInMethod } from '../types/desk-check-in.types';

const METHOD_LABELS: Record<DeskCheckInMethod, string> = {
  SELF_SERVICE_QR: 'Self-Service QR',
  MEMBER_CODE: 'Member Code',
  MEMBER_QR_SCAN: 'Member QR Scan',
};

/**
 * Shared Check-in Result displayed in front inside the center stage (no scroll needed).
 */
export function CheckInResultBanner({
  locale,
  evaluation,
  isConfirming,
  onConfirm,
  onScanAgain,
  onClear,
}: {
  locale: Locale;
  evaluation: DeskCheckInEvaluation;
  isConfirming: boolean;
  onConfirm: (memberCode: string) => void;
  onScanAgain?: () => void;
  onClear: () => void;
}) {
  const isAccepted = evaluation.status === 'ACCEPTED';
  const isRejected = evaluation.status === 'REJECTED';
  const isPendingConfirm = evaluation.status === 'PENDING_CONFIRMATION';

  const frameStyle = isAccepted
    ? 'border-brand-400/55 bg-brand-400/12'
    : isRejected
      ? 'border-red-500/60 bg-red-500/12'
      : 'border-white/25 bg-zinc-900/85';

  const expiryText = evaluation.membershipExpiresAt
    ? formatShortDate(evaluation.membershipExpiresAt, locale)
    : '—';

  const branchEligibilityText =
    evaluation.branchEligible === true
      ? `Eligible · ${evaluation.branchName}`
      : evaluation.branchEligible === false
        ? `Ineligible · ${evaluation.branchName}`
        : '—';

  return (
    <section
      aria-live="polite"
      aria-label="Check-in result"
      className={`mx-auto w-full max-w-lg border p-5 text-white backdrop-blur-md sm:p-6 ${frameStyle}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className={`mt-0.5 grid size-9 shrink-0 place-items-center ${
              isAccepted
                ? 'bg-brand-400 text-black'
                : isRejected
                  ? 'bg-red-500 text-white'
                  : 'border border-white/25 bg-black/40 text-white'
            }`}
          >
            {isAccepted ? (
              <CheckIcon className="size-5" />
            ) : isRejected ? (
              <AlertCircleIcon className="size-5" />
            ) : (
              <CheckIcon className="size-4.5" />
            )}
          </span>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`text-xs font-bold tracking-[0.12em] uppercase ${
                  isAccepted ? 'text-brand-300' : isRejected ? 'text-red-400' : 'text-white/90'
                }`}
              >
                {isAccepted ? 'Accepted' : isRejected ? 'Rejected' : 'Confirm Check-in'}
              </span>
              <span className="text-xs text-white/40">·</span>
              <span className="text-xs text-white/70">{METHOD_LABELS[evaluation.method]}</span>
            </div>

            <p className="mt-1 text-sm font-medium text-white/95">{evaluation.reason}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClear}
          aria-label="Close result and return to Gym QR"
          className="focus-visible:outline-brand-400 grid size-8 shrink-0 place-items-center border border-white/15 text-white/75 hover:bg-white/10 hover:text-white focus-visible:outline-2"
        >
          <CloseIcon className="size-4" />
        </button>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-white/10 pt-4">
        <div>
          <dt className="text-[10px] font-semibold tracking-[0.08em] text-white/55 uppercase">
            Member
          </dt>
          <dd className="mt-1 text-sm font-semibold text-white">
            {evaluation.memberName ?? <span className="font-normal text-white/50">Unknown</span>}
            {evaluation.memberCode && (
              <span className="text-brand-400 block font-mono text-xs font-medium">
                {evaluation.memberCode}
              </span>
            )}
          </dd>
        </div>

        <div>
          <dt className="text-[10px] font-semibold tracking-[0.08em] text-white/55 uppercase">
            Status
          </dt>
          <dd className="mt-1">
            {evaluation.membershipStatus ? (
              <MembershipStatusFlag status={evaluation.membershipStatus} />
            ) : (
              <span className="text-sm text-white/50">—</span>
            )}
          </dd>
        </div>

        <div>
          <dt className="text-[10px] font-semibold tracking-[0.08em] text-white/55 uppercase">
            Expiry date
          </dt>
          <dd className="mt-1 text-sm text-white/90 tabular-nums">
            {expiryText}
            {evaluation.membershipPlanName && (
              <span className="block truncate text-xs text-white/55">
                {evaluation.membershipPlanName}
              </span>
            )}
          </dd>
        </div>

        <div>
          <dt className="text-[10px] font-semibold tracking-[0.08em] text-white/55 uppercase">
            Branch eligibility
          </dt>
          <dd
            className={`mt-1 text-sm font-medium ${
              evaluation.branchEligible === true
                ? 'text-brand-300'
                : evaluation.branchEligible === false
                  ? 'text-red-400'
                  : 'text-white/50'
            }`}
          >
            {branchEligibilityText}
          </dd>
        </div>
      </dl>

      <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-white/10 pt-4">
        {isPendingConfirm && evaluation.memberCode ? (
          <>
            <button
              type="button"
              onClick={onClear}
              disabled={isConfirming}
              className={portalQuietButton}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isConfirming}
              onClick={() => onConfirm(evaluation.memberCode!)}
              className={portalPrimaryButton}
            >
              <CheckIcon className="size-4" />
              {isConfirming ? 'Recording…' : 'Confirm Check-in'}
            </button>
          </>
        ) : (
          <>
            {evaluation.method === 'MEMBER_QR_SCAN' && onScanAgain && (
              <button type="button" onClick={onScanAgain} className={portalQuietButton}>
                <CameraIcon className="size-4" />
                Scan Next
              </button>
            )}
            <button type="button" onClick={onClear} className={portalPrimaryButton}>
              Back to Gym QR
            </button>
          </>
        )}
      </div>
    </section>
  );
}
