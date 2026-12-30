'use client';

import { PortalAvatar } from '@/shared/layout/portal/portal-avatar';
import { MembershipStatusFlag } from '@/shared/layout/portal/portal-status-pill';
import { portalTableClasses } from '@/shared/layout/portal/portal-table-parts';
import { ChevronRightIcon } from '@/shared/ui/icons';
import type { DeskMemberRecord } from '../types/desk-members.types';

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

function formatExpiry(member: DeskMemberRecord): string {
  if (!member.membershipExpiresAt) return '—';
  return dateFormat.format(new Date(member.membershipExpiresAt));
}

/**
 * Desktop: scan-friendly member lookup table reused across Receptionist and Manager portals.
 * Mobile: compact interactive member cards.
 */
export function DeskMembersTable<T extends DeskMemberRecord = DeskMemberRecord>({
  members,
  onSelectMember,
  showBranchColumn = false,
  showTrainerColumn = false,
}: {
  members: T[];
  onSelectMember: (member: T) => void;
  showBranchColumn?: boolean;
  showTrainerColumn?: boolean;
}) {
  const head = portalTableClasses.headCell;
  const cell = portalTableClasses.bodyCell;

  return (
    <div>
      <table className="hidden w-full border-separate border-spacing-y-2 text-left md:table">
        <thead>
          <tr className="text-xs font-semibold tracking-[0.08em] text-white/75 uppercase 2xl:whitespace-nowrap">
            <th scope="col" className={`${head} px-3.5`}>
              Member
            </th>
            <th scope="col" className={`${head} px-2.5`}>
              Phone number
            </th>
            {showBranchColumn && (
              <th scope="col" className={`${head} px-2.5`}>
                Branch
              </th>
            )}
            <th scope="col" className={`${head} px-2.5`}>
              Membership plan
            </th>
            <th scope="col" className={`${head} px-2.5`}>
              Status
            </th>
            <th scope="col" className={`${head} px-2.5`}>
              Expiry date
            </th>
            {showTrainerColumn && (
              <th scope="col" className={`${head} px-2.5`}>
                Trainer
              </th>
            )}
            <th scope="col" className={`${head} w-10 px-3.5 text-right`}>
              <span className="sr-only">Open details</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {members.map((member) => (
            <tr
              key={member.id}
              onClick={() => onSelectMember(member)}
              className="group cursor-pointer"
            >
              <td className={`${cell} px-3.5 py-3`}>
                <div className="flex items-center gap-3">
                  <PortalAvatar
                    name={member.fullName}
                    avatarUrl={member.avatarUrl}
                    sizeClass="size-9"
                    className="border-white/20 bg-white/10 text-white"
                  />
                  <div className="min-w-0">
                    <p className="group-hover:text-brand-300 truncate text-sm font-semibold text-white">
                      {member.fullName}
                    </p>
                    <p className="text-brand-400 font-mono text-xs font-medium tracking-wide">
                      {member.memberCode}
                    </p>
                  </div>
                </div>
              </td>

              <td
                className={`${cell} px-2.5 py-3 font-mono text-sm whitespace-nowrap text-white/85`}
              >
                {member.phone}
              </td>

              {showBranchColumn && (
                <td className={`${cell} px-2.5 py-3 text-sm whitespace-nowrap text-white/80`}>
                  {member.branchName}
                </td>
              )}

              <td className={`${cell} px-2.5 py-3 text-sm text-white/85`}>
                {member.membershipPlanName ?? <span className="text-white/45">No plan</span>}
              </td>

              <td className={`${cell} px-2.5 py-3 whitespace-nowrap`}>
                <MembershipStatusFlag status={member.membershipStatus} />
              </td>

              <td
                className={`${cell} px-2.5 py-3 text-sm whitespace-nowrap text-white/85 tabular-nums`}
              >
                {formatExpiry(member)}
              </td>

              {showTrainerColumn && (
                <td className={`${cell} px-2.5 py-3 text-sm whitespace-nowrap text-white/80`}>
                  {member.assignedTrainerName ?? <span className="text-white/45">Unassigned</span>}
                </td>
              )}

              <td className={`${cell} w-10 px-3.5 py-3 text-right`}>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onSelectMember(member);
                  }}
                  aria-haspopup="dialog"
                  aria-label={`View ${member.fullName}`}
                  className="focus-visible:outline-brand-400 inline-flex size-7 items-center justify-center rounded text-white/50 group-hover:text-white focus-visible:outline-2 motion-safe:transition-colors"
                >
                  <ChevronRightIcon className="size-4" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="space-y-2 md:hidden">
        {members.map((member) => (
          <li key={member.id}>
            <button
              type="button"
              onClick={() => onSelectMember(member)}
              aria-haspopup="dialog"
              className="focus-visible:outline-brand-400 flex w-full items-center gap-3 border border-white/15 bg-white/10 px-3.5 py-3 text-left backdrop-blur-md hover:bg-white/15 focus-visible:outline-2 focus-visible:-outline-offset-2"
            >
              <PortalAvatar
                name={member.fullName}
                avatarUrl={member.avatarUrl}
                sizeClass="size-9"
                className="border-white/20 bg-white/10 text-white"
              />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-sm font-semibold text-white">
                    {member.fullName}
                  </span>
                  <span className="text-brand-400 shrink-0 font-mono text-xs font-semibold">
                    {member.memberCode}
                  </span>
                </span>
                <span className="mt-0.5 block truncate text-xs text-white/65">
                  {member.phone}
                  {showBranchColumn && ` · ${member.branchName}`}
                  {` · ${member.membershipPlanName ?? 'No plan'}`}
                </span>
                <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <MembershipStatusFlag status={member.membershipStatus} />
                  <span className="text-xs text-white/65 tabular-nums">
                    Expires: {formatExpiry(member)}
                  </span>
                  {showTrainerColumn && member.assignedTrainerName && (
                    <span className="text-xs text-white/60">
                      Trainer: {member.assignedTrainerName}
                    </span>
                  )}
                </span>
              </span>
              <ChevronRightIcon className="size-4 shrink-0 text-white/50" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
