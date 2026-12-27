import Image from 'next/image';
import Link from 'next/link';
import type { Locale } from '@/shared/i18n/config';
import { ChevronRightIcon } from '@/shared/ui/icons';
import { activityOf } from '../lib/members-query';
import type { TrainerMemberListItem } from '../types/trainer-members.types';
import { MembershipStatus, lastCheckInText } from './member-status';

/** Member details aren't built yet: the portal shows its Coming Soon page for this path. */
export const memberHref = (locale: Locale, memberId: string) =>
  `/${locale}/trainer/members/${encodeURIComponent(memberId)}`;

function MemberAvatar({ member }: { member: TrainerMemberListItem }) {
  return member.avatarUrl ? (
    <Image
      src={member.avatarUrl}
      alt=""
      width={36}
      height={36}
      unoptimized
      className="size-9 shrink-0 rounded-full border border-white/20 object-cover"
    />
  ) : (
    <span
      aria-hidden="true"
      className="grid size-9 shrink-0 place-items-center rounded-full border border-white/20 bg-white/10 text-xs font-bold text-white"
    >
      {member.initials}
    </span>
  );
}

function CheckIn({
  member,
  inactivityDays,
}: {
  member: TrainerMemberListItem;
  inactivityDays: number;
}) {
  const inactive = activityOf(member, inactivityDays) !== 'RECENT';
  return (
    <span
      title={member.lastCheckInAt ? new Date(member.lastCheckInAt).toLocaleString() : undefined}
      className={`text-sm 2xl:whitespace-nowrap ${inactive ? 'text-amber-200' : 'text-white/85'}`}
    >
      {lastCheckInText(member)}
    </span>
  );
}

const goalText = (member: TrainerMemberListItem) =>
  member.fitnessGoal ?? <span className="text-white/45">Not set</span>;

/**
 * Desktop: a table to scan and compare. Phones: one compact row per member. The name links to
 * the member, and so does the action.
 */
export function MembersTable({
  locale,
  members,
  inactivityDays,
  onOpenMember,
}: {
  locale: Locale;
  members: TrainerMemberListItem[];
  inactivityDays: number;
  /** A plain click opens the quick-look modal; new-tab clicks still follow the link. */
  onOpenMember: (member: TrainerMemberListItem) => void;
}) {
  const open = (member: TrainerMemberListItem) => (event: React.MouseEvent) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    onOpenMember(member);
  };
  // No card around the table: the column labels are their own strip, and every member is a
  // separate glass strip below it (separate borders on the cells, a gap between rows).
  const edges = 'border-y first:border-l last:border-r';
  const head = `${edges} border-white/20 bg-black/70 py-4 font-semibold`;
  const cell = `${edges} border-white/15 bg-zinc-900/75 group-hover:bg-zinc-800/80 motion-safe:transition-colors`;
  const name =
    'focus-visible:outline-brand-400 font-semibold text-white hover:text-brand-300 focus-visible:outline-2';
  return (
    <div>
      <table className="hidden w-full border-separate border-spacing-y-2 text-left md:table">
        <thead>
          <tr className="text-xs font-semibold tracking-[0.08em] text-white/75 uppercase 2xl:whitespace-nowrap">
            <th scope="col" className={`${head} px-3.5`}>
              Member
            </th>
            <th scope="col" className={`${head} px-2.5`}>
              Member code
            </th>
            <th scope="col" className={`${head} px-2.5`}>
              Branch
            </th>
            <th scope="col" className={`${head} hidden px-2.5 xl:table-cell`}>
              Fitness goal
            </th>
            <th scope="col" className={`${head} px-2.5`}>
              Last check-in
            </th>
            <th scope="col" className={`${head} px-2.5`}>
              Membership
            </th>
            <th scope="col" className={`${head} px-3.5 text-right`}>
              <span className="sr-only">Action</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {members.map((member) => (
            <tr key={member.id} className="group">
              <td className={`${cell} px-3.5 py-3`}>
                <div className="flex items-center gap-3">
                  <MemberAvatar member={member} />
                  <Link
                    href={memberHref(locale, member.id)}
                    onClick={open(member)}
                    aria-haspopup="dialog"
                    className={`${name} text-sm`}
                  >
                    {member.fullName}
                  </Link>
                </div>
              </td>
              <td
                className={`${cell} text-brand-400 px-2.5 py-3 font-mono text-sm font-semibold tracking-wide`}
              >
                {member.memberCode}
              </td>
              <td className={`${cell} px-2.5 py-3 text-sm text-white/85 2xl:whitespace-nowrap`}>
                {member.branchName}
              </td>
              <td
                className={`${cell} hidden px-2.5 py-3 text-sm text-white/85 xl:table-cell 2xl:whitespace-nowrap`}
              >
                {goalText(member)}
              </td>
              <td className={`${cell} px-2.5 py-3`}>
                <CheckIn member={member} inactivityDays={inactivityDays} />
              </td>
              <td className={`${cell} px-2.5 py-3`}>
                <MembershipStatus member={member} />
              </td>
              <td className={`${cell} px-3.5 py-3 text-right`}>
                <Link
                  href={memberHref(locale, member.id)}
                  onClick={open(member)}
                  aria-haspopup="dialog"
                  aria-label={`View ${member.fullName}`}
                  className="focus-visible:outline-brand-400 inline-flex h-8 items-center gap-1 border border-white/20 px-3 text-xs font-semibold whitespace-nowrap text-white hover:border-white/40 hover:bg-white/10 focus-visible:outline-2"
                >
                  View
                  <ChevronRightIcon className="size-3.5" />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="space-y-2 md:hidden">
        {members.map((member) => (
          <li key={member.id}>
            <Link
              href={memberHref(locale, member.id)}
              onClick={open(member)}
              aria-haspopup="dialog"
              className="focus-visible:outline-brand-400 flex items-center gap-3 border border-white/15 bg-white/10 px-3.5 py-3 backdrop-blur-md hover:bg-white/15 focus-visible:outline-2 focus-visible:-outline-offset-2"
            >
              <MemberAvatar member={member} />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-sm font-semibold text-white">
                    {member.fullName}
                  </span>
                  <span className="text-brand-400 shrink-0 font-mono text-xs font-semibold">
                    {member.memberCode}
                  </span>
                </span>
                <span className="mt-0.5 block truncate text-xs text-white/60">
                  {member.branchName}
                  {member.fitnessGoal ? ` · ${member.fitnessGoal}` : ''}
                </span>
                <span className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                  <MembershipStatus member={member} />
                  <CheckIn member={member} inactivityDays={inactivityDays} />
                </span>
              </span>
              <ChevronRightIcon className="size-4 shrink-0 text-white/50" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
