'use client';

import { useEffect, useId, useRef, useState, useTransition } from 'react';
import { ACCOUNT_STATUS_META, GENDER_LABELS } from '@/features/desk/members/lib/member-meta';
import type { Locale } from '@/shared/i18n/config';
import { PortalAvatar } from '@/shared/layout/portal/portal-avatar';
import { MembershipStatusFlag } from '@/shared/layout/portal/portal-status-pill';
import { portalFieldSurface, portalQuietButton } from '@/shared/layout/portal/portal-styles';
import { AlertCircleIcon, CloseIcon } from '@/shared/ui/icons';
import { formatShortDate } from '@/shared/utils/format-date';
import { formatPrice } from '@/shared/utils/format-price';
import { cancelManagerMembershipAction } from '../actions';
import {
  CANCELLATION_REASON_MAX_LENGTH,
  canCancelMembership,
  validateCancellationReason,
} from '../lib/manager-members-rules';
import type { ManagerMemberRecord } from '../types/manager-members.types';

const SECTION_HEADING = 'text-brand-400 text-[11px] font-semibold tracking-[0.12em] uppercase';
const LABEL_CLASS = 'text-[11px] font-semibold tracking-[0.08em] text-white/55 uppercase';

function DetailField({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className={LABEL_CLASS}>{label}</dt>
      <dd className="mt-1 text-sm text-white">{value}</dd>
    </div>
  );
}

/**
 * Manager member details dialog with four clear sections (Personal, Membership & History,
 * Training, and Account) plus two-step membership cancellation with required reason (FR-MEM-10).
 * Keeps membership cancellation clearly distinct from account deactivation.
 */
export function ManagerMemberDetailsModal({
  locale,
  member,
  onClose,
  onMemberUpdated,
}: {
  locale: Locale;
  member: ManagerMemberRecord;
  onClose: () => void;
  onMemberUpdated: (updated: ManagerMemberRecord, notice: string) => void;
}) {
  const titleId = useId();
  const reasonId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  const accountMeta = ACCOUNT_STATUS_META[member.accountStatus];
  const cancellable = canCancelMembership(member.membershipStatus);

  const handleConfirmCancel = (event: React.FormEvent) => {
    event.preventDefault();
    const error = validateCancellationReason(reason);
    if (error) {
      setReasonError(error);
      return;
    }

    setReasonError(null);
    setSubmitError(null);
    startTransition(async () => {
      const result = await cancelManagerMembershipAction(locale, {
        memberId: member.id,
        reason,
      });
      if (!result.ok) {
        if (result.fieldError) setReasonError(result.fieldError);
        else setSubmitError(result.message);
        return;
      }

      setConfirmingCancel(false);
      setReason('');
      onMemberUpdated(
        result.member,
        `Membership cancelled for ${result.member.fullName}. Their account remains active.`
      );
    });
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current && !pending) onClose();
      }}
      className="font-display border-t-brand-400 m-auto mb-0 flex max-h-[92dvh] w-full max-w-none flex-col border border-t-2 border-white/15 bg-zinc-950 p-0 text-white shadow-[0_24px_60px_rgba(0,0,0,0.65)] backdrop:bg-black/70 backdrop:backdrop-blur-sm sm:mb-auto sm:max-h-[88dvh] sm:w-[calc(100%-2rem)] sm:max-w-2xl"
    >
      {/* Header */}
      <div className="flex shrink-0 items-start gap-4 border-b border-white/10 p-5">
        <PortalAvatar
          name={member.fullName}
          avatarUrl={member.avatarUrl}
          sizeClass="size-14"
          className="border-white/20 bg-white/10 text-base text-white"
        />
        <div className="min-w-0 flex-1">
          <h2
            id={titleId}
            className="font-heading text-2xl leading-tight font-semibold tracking-[0.02em] uppercase"
          >
            {member.fullName}
          </h2>
          <p className="text-brand-400 mt-1 font-mono text-sm font-semibold tracking-wide">
            {member.memberCode}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={pending}
          aria-label="Close member details"
          className="focus-visible:outline-brand-400 grid size-10 shrink-0 place-items-center border border-white/15 text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-2 disabled:opacity-40"
        >
          <CloseIcon className="size-5" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5">
        {/* Personal Information */}
        <section aria-label="Personal information" className="space-y-3">
          <h3 className={SECTION_HEADING}>Personal Information</h3>
          <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
            <DetailField label="Phone number" value={member.phone} />
            <DetailField
              label="Email"
              value={member.email ?? <span className="text-white/45">Not set</span>}
            />
            <DetailField label="Gender" value={GENDER_LABELS[member.gender]} />
            <DetailField
              label="Date of birth"
              value={
                member.dateOfBirth ? (
                  formatShortDate(member.dateOfBirth, locale)
                ) : (
                  <span className="text-white/45">Not set</span>
                )
              }
            />
            <DetailField
              label="Registration date"
              value={formatShortDate(member.registeredAt, locale)}
            />
          </dl>
        </section>

        {/* Membership Information & History */}
        <section
          aria-label="Membership information"
          className="space-y-4 border-t border-white/10 pt-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className={SECTION_HEADING}>Membership Information</h3>
            {cancellable && !confirmingCancel && (
              <button
                type="button"
                onClick={() => {
                  setConfirmingCancel(true);
                  setReasonError(null);
                  setSubmitError(null);
                }}
                className="focus-visible:outline-brand-400 inline-flex h-8 items-center border border-rose-400/40 bg-rose-500/10 px-3 text-xs font-semibold text-rose-200 hover:bg-rose-500/20 focus-visible:outline-2"
              >
                Cancel Membership
              </button>
            )}
          </div>

          <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
            <DetailField
              label="Current plan"
              value={
                member.membershipPlanName ?? <span className="text-white/45">No active plan</span>
              }
            />
            <DetailField
              label="Membership status"
              value={<MembershipStatusFlag status={member.membershipStatus} />}
            />
            <DetailField label="Assigned branch" value={member.branchName} />
            <DetailField
              label="Start date"
              value={
                member.membershipStartsAt ? (
                  formatShortDate(member.membershipStartsAt, locale)
                ) : (
                  <span className="text-white/45">Not started</span>
                )
              }
            />
            <DetailField
              label="Expiry date"
              value={
                member.membershipExpiresAt ? (
                  <>
                    {formatShortDate(member.membershipExpiresAt, locale)}
                    {member.daysUntilExpiry !== null && member.daysUntilExpiry > 0 && (
                      <span className="text-white/55"> · {member.daysUntilExpiry}d left</span>
                    )}
                    {member.daysUntilExpiry !== null &&
                      member.daysUntilExpiry < 0 &&
                      member.membershipStatus === 'EXPIRED' && (
                        <span className="text-rose-300">
                          {' '}
                          · Expired {Math.abs(member.daysUntilExpiry)}d ago
                        </span>
                      )}
                  </>
                ) : (
                  <span className="text-white/45">Not scheduled</span>
                )
              }
            />
          </dl>

          {member.cancellation && (
            <div className="border border-white/15 bg-white/5 px-3.5 py-3 text-xs">
              <p className="font-semibold text-white/90">
                Cancelled on {formatShortDate(member.cancellation.cancelledAt, locale)} by{' '}
                {member.cancellation.cancelledByName}
              </p>
              <p className="mt-1 text-white/70">Reason: {member.cancellation.reason}</p>
            </div>
          )}

          {confirmingCancel && (
            <form
              onSubmit={handleConfirmCancel}
              className="space-y-3 border border-rose-400/35 bg-rose-500/10 p-4"
            >
              <div className="flex items-start gap-2.5 text-xs text-rose-100">
                <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-rose-300" />
                <div>
                  <p className="font-semibold">Confirm membership cancellation</p>
                  <p className="mt-0.5 text-rose-100/80">
                    This cancels the member&rsquo;s current membership plan only. Their platform
                    account will remain active.
                  </p>
                </div>
              </div>

              <div>
                <label htmlFor={reasonId} className="mb-1.5 block text-xs font-semibold text-white">
                  Cancellation reason <span className="text-rose-300">*</span>
                </label>
                <textarea
                  id={reasonId}
                  rows={3}
                  maxLength={CANCELLATION_REASON_MAX_LENGTH}
                  value={reason}
                  onChange={(event) => {
                    setReason(event.target.value);
                    if (reasonError) setReasonError(null);
                  }}
                  placeholder="Record why this membership is being cancelled..."
                  disabled={pending}
                  className={`${portalFieldSurface} w-full p-3 text-sm`}
                />
                {reasonError && (
                  <p role="alert" className="mt-1 text-xs text-rose-300">
                    {reasonError}
                  </p>
                )}
              </div>

              {submitError && (
                <p role="alert" className="text-xs text-rose-300">
                  {submitError}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    setConfirmingCancel(false);
                    setReason('');
                    setReasonError(null);
                    setSubmitError(null);
                  }}
                  className={`${portalQuietButton} h-9 px-3 text-xs disabled:opacity-40`}
                >
                  Keep Membership
                </button>
                <button
                  type="submit"
                  disabled={pending}
                  className="focus-visible:outline-brand-400 inline-flex h-9 items-center bg-rose-500 px-3.5 text-xs font-semibold text-white hover:bg-rose-400 focus-visible:outline-2 disabled:opacity-50"
                >
                  {pending ? 'Cancelling...' : 'Confirm Cancellation'}
                </button>
              </div>
            </form>
          )}

          {/* Membership History */}
          <div className="pt-1">
            <p className={`${LABEL_CLASS} mb-2`}>Membership History</p>
            {member.membershipHistory.length === 0 ? (
              <p className="text-sm text-white/55">No membership periods recorded yet.</p>
            ) : (
              <ul className="divide-y divide-white/10 border border-white/15 bg-black/35">
                {member.membershipHistory.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex flex-col gap-1.5 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white">
                        {entry.planName}{' '}
                        <span className="font-normal text-white/55">· {entry.branchName}</span>
                      </p>
                      <p className="text-xs text-white/60 tabular-nums">
                        {formatShortDate(entry.startsAt, locale)} –{' '}
                        {formatShortDate(entry.expiresAt, locale)} ·{' '}
                        {formatPrice(entry.price, entry.currency, locale)}
                      </p>
                      {entry.cancellationReason && (
                        <p className="mt-0.5 text-xs text-rose-200/80">
                          Cancelled: {entry.cancellationReason}
                        </p>
                      )}
                    </div>
                    <div className="shrink-0">
                      <MembershipStatusFlag status={entry.status} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Training Information */}
        <section
          aria-label="Training information"
          className="space-y-3 border-t border-white/10 pt-5"
        >
          <h3 className={SECTION_HEADING}>Training Information</h3>
          {member.trainingAssignment ? (
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <DetailField label="Assigned trainer" value={member.trainingAssignment.trainerName} />
              <DetailField
                label="Assignment status"
                value={
                  member.trainingAssignment.status === 'ACTIVE' ? (
                    <span className="text-brand-300 font-medium">Active assignment</span>
                  ) : (
                    <span className="text-white/60">Ended</span>
                  )
                }
              />
              <DetailField label="Training branch" value={member.trainingAssignment.branchName} />
              <DetailField
                label="Assigned date"
                value={formatShortDate(member.trainingAssignment.assignedAt, locale)}
              />
            </dl>
          ) : (
            <p className="text-sm text-white/55">No trainer currently assigned to this member.</p>
          )}
        </section>

        {/* Account Information */}
        <section
          aria-label="Account information"
          className="space-y-3 border-t border-white/10 pt-5"
        >
          <h3 className={SECTION_HEADING}>Account Information</h3>
          <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
            <DetailField
              label="Account status"
              value={
                <span className={`font-medium ${accountMeta.className}`}>{accountMeta.label}</span>
              }
            />
            <DetailField
              label="Last login"
              value={
                member.lastLoginAt ? (
                  formatShortDate(member.lastLoginAt, locale)
                ) : (
                  <span className="text-white/45">Never signed in</span>
                )
              }
            />
            <DetailField
              label="Last activity"
              value={
                member.lastActivityAt ? (
                  formatShortDate(member.lastActivityAt, locale)
                ) : (
                  <span className="text-white/45">No activity recorded</span>
                )
              }
            />
          </dl>
          <p className="text-xs text-white/55">
            Expired or cancelled memberships do not automatically deactivate a member&rsquo;s
            account.
          </p>
        </section>
      </div>

      {/* Footer */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-white/10 px-5 py-4">
        <p className="text-xs text-white/50">Manager oversight · gym-scoped record</p>
        <button
          type="button"
          onClick={onClose}
          disabled={pending}
          className={`${portalQuietButton} disabled:opacity-40`}
        >
          Close
        </button>
      </div>
    </dialog>
  );
}
