'use client';

import {
  PortalQuickDetailDialog,
  type QuickDetailRow,
} from '@/shared/layout/portal/portal-quick-detail-dialog';
import { activityOf } from '../lib/members-query';
import type { TrainerMemberListItem } from '../types/trainer-members.types';
import { MembershipStatus, lastCheckInText } from './member-status';

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const formatDate = (iso: string | null) => (iso ? dateFormat.format(new Date(iso)) : null);

/**
 * A quick look at one assigned member, from what the list already holds.
 * Reuses shared PortalQuickDetailDialog.
 */
export function MemberDetailsModal({
  member,
  inactivityDays,
  onClose,
}: {
  member: TrainerMemberListItem;
  inactivityDays: number;
  onClose: () => void;
}) {
  const activity = activityOf(member, inactivityDays);
  const activityText = {
    RECENT: `Checked in within the last ${inactivityDays} days`,
    INACTIVE: `No check-in for ${inactivityDays}+ days`,
    NEVER: 'Has not checked in yet',
  }[activity];
  const checkInDate = formatDate(member.lastCheckInAt);
  const endsAt = formatDate(member.membershipEndsAt);

  const rows: QuickDetailRow[] = [
    { label: 'Branch', value: member.branchName },
    {
      label: 'Fitness goal',
      value: member.fitnessGoal ?? <span className="text-white/45">Not set yet</span>,
    },
    {
      label: 'Last check-in',
      value: (
        <>
          <span className={activity === 'RECENT' ? 'text-white' : 'text-amber-200'}>
            {lastCheckInText(member)}
          </span>
          {checkInDate && <span className="text-white/50"> · {checkInDate}</span>}
        </>
      ),
    },
    { label: 'Activity', value: activityText },
    { label: 'Membership', value: <MembershipStatus member={member} /> },
    {
      label: 'Membership ends',
      value: endsAt ? (
        <>
          {endsAt}
          {member.daysUntilExpiry !== null && member.daysUntilExpiry > 0 && (
            <span className="text-white/50"> · {member.daysUntilExpiry} days left</span>
          )}
        </>
      ) : (
        <span className="text-white/45">Not started</span>
      ),
    },
    { label: 'Assigned to you', value: formatDate(member.assignedAt) },
  ];

  return (
    <PortalQuickDetailDialog
      title={member.fullName}
      subtitle={member.memberCode}
      avatarUrl={member.avatarUrl}
      rows={rows}
      footerNote="Plans, progress and notes will be on the full member profile (coming soon)."
      closeLabel="Close member details"
      onClose={onClose}
    />
  );
}
