import Link from 'next/link';
import type { Locale } from '@/shared/i18n/config';
import { ChevronRightIcon, UserCheckIcon } from '@/shared/ui/icons';
import type {
  AttentionReasonKind,
  AttentionThresholds,
  MemberRequiringAttention,
} from '../types/trainer-dashboard.types';

const REASON_STYLES: Record<AttentionReasonKind, string> = {
  MISSED_SESSIONS: 'border-rose-200 bg-rose-50 text-rose-700',
  EXPIRING_MEMBERSHIP: 'border-amber-200 bg-amber-50 text-amber-800',
  INACTIVE_CHECK_IN: 'border-zinc-200 bg-zinc-100 text-zinc-700',
};

export function MembersRequiringAttention({
  locale,
  members,
  thresholds,
}: {
  locale: Locale;
  members: MemberRequiringAttention[];
  thresholds: AttentionThresholds;
}) {
  return (
    <section
      aria-labelledby="attention-members-heading"
      className="rounded-xl border border-zinc-200 bg-white shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 px-5 py-4 sm:px-6">
        <div>
          <h3
            id="attention-members-heading"
            className="text-base font-bold tracking-tight text-zinc-950"
          >
            Members Requiring Attention
          </h3>
          <p className="mt-0.5 text-xs text-zinc-500">
            Assigned clients with {thresholds.inactivityDays}+ inactive days, expiring plans, or{' '}
            {thresholds.consecutiveMissedSessions}+ missed sessions.
          </p>
        </div>
        <Link
          href={`/${locale}/trainer/members`}
          className="text-brand-700 hover:text-brand-800 focus-visible:outline-brand-600 inline-flex items-center gap-1 rounded text-xs font-semibold hover:underline focus-visible:outline-2"
        >
          <span>My Members</span>
          <ChevronRightIcon className="size-3.5" />
        </Link>
      </div>

      {members.length === 0 ? (
        <div className="px-6 py-10 text-center">
          <div className="border-brand-500/25 bg-brand-400/15 text-brand-700 mx-auto grid size-11 place-items-center rounded-lg border">
            <UserCheckIcon className="size-5" />
          </div>
          <p className="mt-3 text-sm font-semibold text-zinc-900">
            All assigned members are on track
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            None of your assigned clients currently meet the follow-up alert criteria.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-zinc-100">
          {members.map((member) => (
            <li key={member.memberId} className="px-5 py-4 sm:px-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <div
                    aria-hidden="true"
                    className="grid size-9 shrink-0 place-items-center rounded-full border border-zinc-200 bg-zinc-50 text-xs font-bold text-zinc-700"
                  >
                    {member.initials}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-zinc-950">
                      {member.fullName}
                    </p>
                    <p className="text-xs text-zinc-500">{member.branchName}</p>
                  </div>
                </div>

                <Link
                  href={`/${locale}/trainer/members?tab=details&memberId=${encodeURIComponent(member.memberId)}`}
                  className="focus-visible:outline-brand-600 shrink-0 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-950 focus-visible:outline-2"
                >
                  View Member
                </Link>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {member.reasons.map((reason) => (
                  <span
                    key={reason.kind}
                    title={reason.detail}
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${REASON_STYLES[reason.kind]}`}
                  >
                    {reason.label}
                  </span>
                ))}
              </div>

              <p className="mt-2 text-xs text-zinc-500">
                Last check-in:{' '}
                <span className="font-medium text-zinc-700">
                  {member.daysSinceLastCheckIn} {member.daysSinceLastCheckIn === 1 ? 'day' : 'days'}{' '}
                  ago
                </span>
                {member.consecutiveMissedSessions > 0 && (
                  <>
                    {' '}
                    · Missed sessions:{' '}
                    <span className="font-medium text-zinc-700">
                      {member.consecutiveMissedSessions} consecutive
                    </span>
                  </>
                )}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
