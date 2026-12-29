'use client';

import Link from 'next/link';
import type { Locale } from '@/shared/i18n/config';
import {
  PortalQuickDetailDialog,
  type QuickDetailRow,
} from '@/shared/layout/portal/portal-quick-detail-dialog';
import { MembershipStatusFlag } from '@/shared/layout/portal/portal-status-pill';
import { portalQuietButton } from '@/shared/layout/portal/portal-styles';
import type {
  DeskAccountStatus,
  DeskMemberGender,
  DeskMemberRecord,
} from '../types/desk-members.types';

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const formatDate = (iso: string | null) => (iso ? dateFormat.format(new Date(iso)) : null);

const ACCOUNT_STATUS_META: Record<DeskAccountStatus, { label: string; className: string }> = {
  ACTIVE: { label: 'Active account', className: 'text-brand-300' },
  PENDING_FIRST_LOGIN: { label: 'Pending first login', className: 'text-amber-200' },
  DEACTIVATED: { label: 'Deactivated', className: 'text-rose-300' },
};

const GENDER_LABELS: Record<DeskMemberGender, string> = {
  FEMALE: 'Female',
  MALE: 'Male',
  NOT_SPECIFIED: 'Not specified',
};

/**
 * Receptionist member quick-look modal reusing PortalQuickDetailDialog.
 * Shows only verification-safe personal info, membership status, and account status.
 */
export function DeskMemberDetailsModal({
  locale,
  member,
  onClose,
}: {
  locale: Locale;
  member: DeskMemberRecord;
  onClose: () => void;
}) {
  const accountMeta = ACCOUNT_STATUS_META[member.accountStatus];
  const dob = formatDate(member.dateOfBirth);
  const startsAt = formatDate(member.membershipStartsAt);
  const expiresAt = formatDate(member.membershipExpiresAt);

  const rows: QuickDetailRow[] = [
    { label: 'Phone number', value: member.phone },
    {
      label: 'Email',
      value: member.email ?? <span className="text-white/45">Not set</span>,
    },
    { label: 'Gender', value: GENDER_LABELS[member.gender] },
    {
      label: 'Date of birth',
      value: dob ?? <span className="text-white/45">Not set</span>,
    },
    {
      label: 'Account status',
      value: <span className={`font-medium ${accountMeta.className}`}>{accountMeta.label}</span>,
    },
    { label: 'Home branch', value: member.branchName },
    {
      label: 'Membership plan',
      value: member.membershipPlanName ?? <span className="text-white/45">No active plan</span>,
    },
    {
      label: 'Membership status',
      value: <MembershipStatusFlag status={member.membershipStatus} />,
    },
    {
      label: 'Start date',
      value: startsAt ?? <span className="text-white/45">Not started</span>,
    },
    {
      label: 'Expiry date',
      value: expiresAt ? (
        <>
          {expiresAt}
          {member.daysUntilExpiry !== null && member.daysUntilExpiry > 0 && (
            <span className="text-white/55"> · {member.daysUntilExpiry}d left</span>
          )}
        </>
      ) : (
        <span className="text-white/45">Not scheduled</span>
      ),
    },
    {
      label: 'Assigned trainer',
      value: member.assignedTrainerName ?? <span className="text-white/45">Unassigned</span>,
    },
  ];

  const shortcutHref =
    member.membershipStatus === 'PENDING' || member.membershipStatus === 'EXPIRED'
      ? `/${locale}/desk/sales?mode=${member.membershipStatus === 'PENDING' ? 'pending' : 'renew'}&memberCode=${encodeURIComponent(member.memberCode)}`
      : `/${locale}/desk/check-in?tab=manual`;
  const shortcutLabel =
    member.membershipStatus === 'PENDING'
      ? 'Record Payment'
      : member.membershipStatus === 'EXPIRED'
        ? 'Renew Plan'
        : 'Manual Check-in';

  return (
    <PortalQuickDetailDialog
      title={member.fullName}
      subtitle={member.memberCode}
      avatarUrl={member.avatarUrl}
      rows={rows}
      footerNote="Front-desk view · private fitness & trainer notes are hidden."
      footerActions={
        <Link href={shortcutHref} className={portalQuietButton}>
          {shortcutLabel}
        </Link>
      }
      closeLabel="Close member details"
      onClose={onClose}
    />
  );
}
