import type { MemberListStatus, TrainerMemberListItem } from '../types/trainer-members.types';

export const STATUS_LABELS: Record<MemberListStatus, string> = {
  ACTIVE: 'Active',
  EXPIRING_SOON: 'Expiring soon',
  PENDING: 'Pending',
  EXPIRED: 'Expired',
};

const DOTS: Record<MemberListStatus, string> = {
  ACTIVE: 'bg-brand-400',
  EXPIRING_SOON: 'bg-amber-300',
  PENDING: 'bg-zinc-300',
  EXPIRED: 'bg-rose-400',
};

/** A small dot and label: the label carries the meaning, the colour only supports it. */
export function MembershipStatus({ member }: { member: TrainerMemberListItem }) {
  const detail =
    member.membershipStatus === 'EXPIRING_SOON' && member.daysUntilExpiry !== null
      ? ` · ${member.daysUntilExpiry}d left`
      : '';
  return (
    <span className="inline-flex items-center gap-2 text-sm text-white/85 2xl:whitespace-nowrap">
      <span
        aria-hidden="true"
        className={`size-1.5 shrink-0 rounded-full ${DOTS[member.membershipStatus]}`}
      />
      {STATUS_LABELS[member.membershipStatus]}
      {detail && <span className="hidden text-white/55 xl:inline">{detail}</span>}
    </span>
  );
}

/** "Today", "Yesterday", "5 days ago", or that there has been no check-in yet. */
export function lastCheckInText(member: TrainerMemberListItem): string {
  const days = member.daysSinceLastCheckIn;
  if (days === null) return 'No check-ins yet';
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return `${days} days ago`;
}
