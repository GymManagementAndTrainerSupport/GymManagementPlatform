export type SharedMembershipStatus =
  'ACTIVE' | 'EXPIRING_SOON' | 'PENDING' | 'EXPIRED' | 'CANCELLED';

export const MEMBERSHIP_STATUS_META: Record<
  SharedMembershipStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  ACTIVE: {
    label: 'Active',
    badgeClass: 'border-brand-400/35 bg-brand-400/15 text-brand-300',
    dotClass: 'bg-brand-400',
  },
  EXPIRING_SOON: {
    label: 'Expiring Soon',
    badgeClass: 'border-amber-300/40 bg-amber-400/15 text-amber-200',
    dotClass: 'bg-amber-300',
  },
  PENDING: {
    label: 'Pending',
    badgeClass: 'border-sky-300/40 bg-sky-400/15 text-sky-200',
    dotClass: 'bg-sky-300',
  },
  EXPIRED: {
    label: 'Expired',
    badgeClass: 'border-rose-300/40 bg-rose-400/15 text-rose-200',
    dotClass: 'bg-rose-400',
  },
  CANCELLED: {
    label: 'Cancelled',
    badgeClass: 'border-white/25 bg-white/10 text-white/75',
    dotClass: 'bg-white/45',
  },
};

/**
 * Shared membership status pill used across Member Dashboard cards, My Membership, and portals.
 */
export function MembershipStatusPill({ status }: { status: SharedMembershipStatus }) {
  const meta = MEMBERSHIP_STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${meta.badgeClass}`}
    >
      <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${meta.dotClass}`} />
      <span>{meta.label}</span>
    </span>
  );
}

const FLAG_DOTS: Partial<Record<SharedMembershipStatus, string>> = {
  PENDING: 'bg-amber-400',
  EXPIRED: 'bg-red-500',
};

/**
 * Minimal unboxed status text flag for dense tables and lists.
 * Only Pending (yellow dot) and Expired (pure red dot) display a leading indicator dot.
 */
export function MembershipStatusFlag({ status }: { status: SharedMembershipStatus }) {
  const meta = MEMBERSHIP_STATUS_META[status];
  const dotClass = FLAG_DOTS[status];
  const textClass = status === 'CANCELLED' ? 'text-white/55' : 'text-white/85';

  return (
    <span className={`inline-flex items-center gap-2 text-sm whitespace-nowrap ${textClass}`}>
      {dotClass && (
        <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${dotClass}`} />
      )}
      <span>{meta.label}</span>
    </span>
  );
}
