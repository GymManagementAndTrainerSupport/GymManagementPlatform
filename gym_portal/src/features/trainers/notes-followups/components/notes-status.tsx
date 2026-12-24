import Link from 'next/link';
import type { Locale } from '@/shared/i18n/config';
import type { FollowUpTaskStatus } from '../types/notes-followups.types';

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

export const formatShortDate = (isoOrYmd: string) => {
  const normalized = isoOrYmd.length === 10 ? `${isoOrYmd}T12:00:00Z` : isoOrYmd;
  return dateFormat.format(new Date(normalized));
};

export function FollowUpStatusBadge({
  status,
  overdue,
}: {
  status: FollowUpTaskStatus;
  overdue: boolean;
}) {
  if (overdue && status === 'OPEN') {
    return (
      <span className="inline-flex items-center gap-1.5 border border-rose-300/40 bg-rose-400/15 px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-rose-200">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-rose-400" />
        Overdue
      </span>
    );
  }
  if (status === 'OPEN') {
    return (
      <span className="border-brand-400/35 bg-brand-400/10 text-brand-300 inline-flex items-center gap-1.5 border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap">
        <span aria-hidden="true" className="bg-brand-400 size-1.5 rounded-full" />
        Upcoming
      </span>
    );
  }
  if (status === 'DONE') {
    return (
      <span className="inline-flex items-center gap-1.5 border border-white/20 bg-white/10 px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-white/75">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-white/60" />
        Completed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 border border-white/15 bg-black/40 px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-white/55">
      <span aria-hidden="true" className="size-1.5 rounded-full bg-white/30" />
      Cancelled
    </span>
  );
}

export function MemberContextHeader({
  locale,
  memberId,
  memberName,
  memberInitials,
  memberCode,
}: {
  locale: Locale;
  memberId: string;
  memberName: string;
  memberInitials: string;
  memberCode: string;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className="grid size-8 shrink-0 place-items-center rounded-full border border-white/20 bg-white/10 text-xs font-bold text-white"
      >
        {memberInitials}
      </span>
      <div className="min-w-0">
        <Link
          href={`/${locale}/trainer/progress?memberId=${encodeURIComponent(memberId)}`}
          className="focus-visible:outline-brand-400 hover:text-brand-300 text-sm font-semibold text-white focus-visible:outline-2"
        >
          {memberName}
        </Link>
        <span className="text-brand-400 ml-2 font-mono text-xs font-semibold">{memberCode}</span>
      </div>
    </div>
  );
}

export const primaryButton =
  'bg-brand-400 hover:bg-brand-300 focus-visible:outline-brand-400 inline-flex h-10 items-center justify-center gap-2 px-4 text-sm font-semibold whitespace-nowrap text-black focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-colors';
