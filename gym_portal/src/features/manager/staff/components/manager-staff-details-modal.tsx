'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { PortalAvatar } from '@/shared/layout/portal/portal-avatar';
import { portalPrimaryButton, portalQuietButton } from '@/shared/layout/portal/portal-styles';
import { AlertCircleIcon, CloseIcon, GlobeIcon, PencilIcon } from '@/shared/ui/icons';
import { formatShortDate } from '@/shared/utils/format-date';
import { setManagerStaffStatusAction, setTrainerProfileVisibilityAction } from '../actions';
import { STAFF_ROLE_LABELS } from '../lib/manager-staff-rules';
import type { StaffMemberRecord } from '../types/manager-staff.types';
import { StaffStatusFlag } from './manager-staff-table';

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
 * Staff detail modal with role-aware trainer professional info, public profile visibility
 * toggle (FR-TRN-14), Edit shortcut, and confirmed Activate/Deactivate flow (FR-ACC-08/15).
 */
export function ManagerStaffDetailsModal({
  locale,
  member,
  onClose,
  onEdit,
  onMemberUpdated,
}: {
  locale: Locale;
  member: StaffMemberRecord;
  onClose: () => void;
  onEdit: (member: StaffMemberRecord) => void;
  onMemberUpdated: (updated: StaffMemberRecord, notice: string) => void;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [confirmingStatus, setConfirmingStatus] = useState<'ACTIVE' | 'INACTIVE' | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  const isTrainer = member.role === 'TRAINER' && member.trainerProfile !== null;
  const isActive = member.status === 'ACTIVE';

  const handleConfirmStatusChange = () => {
    if (!confirmingStatus) return;
    setActionError(null);
    startTransition(async () => {
      const result = await setManagerStaffStatusAction(locale, member.id, confirmingStatus);
      if (!result.ok) {
        setActionError(result.message);
        return;
      }
      setConfirmingStatus(null);
      onMemberUpdated(
        result.staff,
        confirmingStatus === 'INACTIVE'
          ? `${result.staff.fullName} has been deactivated. Historical records are preserved.`
          : `${result.staff.fullName} has been reactivated.`
      );
    });
  };

  const handleTogglePublished = () => {
    if (!member.trainerProfile) return;
    const nextPublished = !member.trainerProfile.isPublished;
    setActionError(null);
    startTransition(async () => {
      const result = await setTrainerProfileVisibilityAction(locale, member.id, nextPublished);
      if (!result.ok) {
        setActionError(result.message);
        return;
      }
      onMemberUpdated(
        result.staff,
        nextPublished
          ? `${result.staff.fullName}'s public profile is now published.`
          : `${result.staff.fullName}'s public profile is now hidden from the directory.`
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
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span
              className={`text-xs font-semibold tracking-wide uppercase ${
                member.role === 'TRAINER' ? 'text-brand-400' : 'text-white/70'
              }`}
            >
              {STAFF_ROLE_LABELS[member.role]}
            </span>
            <StaffStatusFlag status={member.status} />
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={pending}
          aria-label="Close staff details"
          className="focus-visible:outline-brand-400 grid size-10 shrink-0 place-items-center border border-white/15 text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-2 disabled:opacity-40"
        >
          <CloseIcon className="size-5" />
        </button>
      </div>

      {/* Body */}
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5">
        {actionError && (
          <p
            role="alert"
            className="border border-rose-400/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
          >
            {actionError}
          </p>
        )}

        {/* Confirmation Banner for Activate / Deactivate */}
        {confirmingStatus && (
          <div
            className={`space-y-3 border p-4 ${
              confirmingStatus === 'INACTIVE'
                ? 'border-rose-400/35 bg-rose-500/10'
                : 'border-brand-400/35 bg-brand-400/10'
            }`}
          >
            <div className="flex items-start gap-2.5 text-xs">
              <AlertCircleIcon
                className={`mt-0.5 size-4 shrink-0 ${
                  confirmingStatus === 'INACTIVE' ? 'text-rose-300' : 'text-brand-300'
                }`}
              />
              <div>
                <p className="font-semibold text-white">
                  {confirmingStatus === 'INACTIVE'
                    ? `Deactivate ${member.fullName}?`
                    : `Reactivate ${member.fullName}?`}
                </p>
                <p className="mt-0.5 text-white/75">
                  {confirmingStatus === 'INACTIVE'
                    ? `They will immediately lose access to the portal${
                        isTrainer && member.trainerProfile?.isPublished
                          ? ' and be hidden from the public trainer directory'
                          : ''
                      }. Historical records and activity will not be deleted.`
                    : 'They will regain access to the portal according to their assigned role and branches.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={pending}
                onClick={() => setConfirmingStatus(null)}
                className={`${portalQuietButton} h-9 px-3 text-xs disabled:opacity-40`}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={handleConfirmStatusChange}
                className={`focus-visible:outline-brand-400 inline-flex h-9 items-center px-3.5 text-xs font-semibold focus-visible:outline-2 disabled:opacity-50 ${
                  confirmingStatus === 'INACTIVE'
                    ? 'bg-rose-500 text-white hover:bg-rose-400'
                    : 'bg-brand-400 hover:bg-brand-300 text-black'
                }`}
              >
                {pending
                  ? 'Updating...'
                  : confirmingStatus === 'INACTIVE'
                    ? 'Confirm Deactivation'
                    : 'Confirm Reactivation'}
              </button>
            </div>
          </div>
        )}

        {/* Contact & Account Details */}
        <section aria-label="Account and contact information" className="space-y-3">
          <h3 className={SECTION_HEADING}>Account &amp; Contact</h3>
          <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
            <DetailField label="Email" value={member.email} />
            <DetailField label="Phone number" value={member.phone} />
            <DetailField label="Role" value={STAFF_ROLE_LABELS[member.role]} />
            <DetailField label="Assigned branch(es)" value={member.branchNames.join(', ')} />
            <DetailField label="Added on" value={formatShortDate(member.createdAt, locale)} />
            <DetailField
              label="Last active"
              value={
                member.lastActiveAt ? (
                  formatShortDate(member.lastActiveAt, locale)
                ) : (
                  <span className="text-white/45">No activity yet</span>
                )
              }
            />
          </dl>
        </section>

        {/* Trainer Professional Profile & Public Visibility */}
        {isTrainer && member.trainerProfile && (
          <section
            aria-label="Trainer professional profile"
            className="space-y-4 border-t border-white/10 pt-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className={SECTION_HEADING}>Professional Profile</h3>
              <button
                type="button"
                disabled={pending || (!member.trainerProfile.isPublished && !isActive)}
                onClick={handleTogglePublished}
                className={`${portalQuietButton} h-8 px-3 text-xs disabled:cursor-not-allowed disabled:opacity-45`}
              >
                <GlobeIcon className="size-3.5" />
                {member.trainerProfile.isPublished ? 'Hide Public Profile' : 'Publish Profile'}
              </button>
            </div>

            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <DetailField
                label="Professional title"
                value={member.trainerProfile.professionalTitle}
              />
              <DetailField
                label="Experience"
                value={
                  member.trainerProfile.yearsOfExperience !== null ? (
                    `${member.trainerProfile.yearsOfExperience} years`
                  ) : (
                    <span className="text-white/45">Not set</span>
                  )
                }
              />
              <DetailField
                label="Directory visibility"
                value={
                  <span
                    className={
                      member.trainerProfile.isPublished
                        ? 'text-brand-300 font-medium'
                        : 'text-white/60'
                    }
                  >
                    {member.trainerProfile.isPublished ? 'Published' : 'Hidden'}
                  </span>
                }
              />
              {member.trainerProfile.isPublished && member.trainerProfile.publicSlug && (
                <DetailField
                  label="Public listing"
                  value={
                    <Link
                      href={`/${locale}/trainers/${encodeURIComponent(member.trainerProfile.publicSlug)}`}
                      className="text-brand-300 underline-offset-2 hover:underline"
                    >
                      View public profile
                    </Link>
                  }
                />
              )}
            </dl>

            {member.trainerProfile.bio && (
              <div>
                <p className={LABEL_CLASS}>Bio</p>
                <p className="mt-1 text-sm leading-relaxed text-white/80">
                  {member.trainerProfile.bio}
                </p>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <p className={`${LABEL_CLASS} mb-1.5`}>Specialties</p>
                {member.trainerProfile.specialties.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {member.trainerProfile.specialties.map((item) => (
                      <span
                        key={item}
                        className="bg-brand-400/15 text-brand-200 rounded-full px-2.5 py-0.5 text-xs font-medium"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-white/45">None added</p>
                )}
              </div>

              <div>
                <p className={`${LABEL_CLASS} mb-1.5`}>Certifications</p>
                {member.trainerProfile.certifications.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {member.trainerProfile.certifications.map((item) => (
                      <span
                        key={item}
                        className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-medium text-white/85"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-white/45">None added</p>
                )}
              </div>

              <div>
                <p className={`${LABEL_CLASS} mb-1.5`}>Languages</p>
                {member.trainerProfile.languages.length > 0 ? (
                  <p className="text-xs text-white/80">
                    {member.trainerProfile.languages.join(', ')}
                  </p>
                ) : (
                  <p className="text-xs text-white/45">None added</p>
                )}
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Footer Actions */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-white/10 px-5 py-4">
        {!confirmingStatus ? (
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              setActionError(null);
              setConfirmingStatus(isActive ? 'INACTIVE' : 'ACTIVE');
            }}
            className={`focus-visible:outline-brand-400 inline-flex h-10 items-center border px-3.5 text-sm font-semibold focus-visible:outline-2 disabled:opacity-40 ${
              isActive
                ? 'border-rose-400/40 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20'
                : 'border-brand-400/40 bg-brand-400/10 text-brand-300 hover:bg-brand-400/20'
            }`}
          >
            {isActive ? 'Deactivate' : 'Reactivate'}
          </button>
        ) : (
          <span />
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            className={`${portalQuietButton} disabled:opacity-40`}
          >
            Close
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => onEdit(member)}
            className={portalPrimaryButton}
          >
            <PencilIcon className="size-4" />
            Edit
          </button>
        </div>
      </div>
    </dialog>
  );
}
