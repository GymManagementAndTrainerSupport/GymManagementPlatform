'use client';

import { PortalAvatar } from '@/shared/layout/portal/portal-avatar';
import { portalTableClasses } from '@/shared/layout/portal/portal-table-parts';
import { ChevronRightIcon } from '@/shared/ui/icons';
import { STAFF_ROLE_LABELS } from '../lib/manager-staff-rules';
import type { StaffAccountStatus, StaffMemberRecord } from '../types/manager-staff.types';

export function StaffStatusFlag({ status }: { status: StaffAccountStatus }) {
  const isInactive = status === 'INACTIVE';
  return (
    <span
      className={`inline-flex items-center gap-2 text-sm whitespace-nowrap ${
        isInactive ? 'text-white/55' : 'text-white/85'
      }`}
    >
      {isInactive && (
        <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-red-500" />
      )}
      <span>{isInactive ? 'Inactive' : 'Active'}</span>
    </span>
  );
}

/**
 * Desktop: scan-friendly operational staff table.
 * Mobile: compact interactive staff cards.
 */
export function ManagerStaffTable({
  staff,
  onSelectStaff,
}: {
  staff: StaffMemberRecord[];
  onSelectStaff: (member: StaffMemberRecord) => void;
}) {
  const head = portalTableClasses.headCell;
  const cell = portalTableClasses.bodyCell;

  return (
    <div>
      <table className="hidden w-full border-separate border-spacing-y-2 text-left md:table">
        <thead>
          <tr className="text-xs font-semibold tracking-[0.08em] text-white/75 uppercase 2xl:whitespace-nowrap">
            <th scope="col" className={`${head} px-3.5`}>
              Staff
            </th>
            <th scope="col" className={`${head} px-2.5`}>
              Role
            </th>
            <th scope="col" className={`${head} px-2.5`}>
              Email
            </th>
            <th scope="col" className={`${head} px-2.5`}>
              Phone
            </th>
            <th scope="col" className={`${head} px-2.5`}>
              Branches
            </th>
            <th scope="col" className={`${head} px-2.5`}>
              Status
            </th>
            <th scope="col" className={`${head} w-10 px-3.5 text-right`}>
              <span className="sr-only">Open details</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {staff.map((member) => (
            <tr
              key={member.id}
              onClick={() => onSelectStaff(member)}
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
                    {member.role === 'TRAINER' && member.trainerProfile && (
                      <p className="truncate text-xs text-white/55">
                        {member.trainerProfile.professionalTitle}
                      </p>
                    )}
                  </div>
                </div>
              </td>

              <td className={`${cell} px-2.5 py-3 whitespace-nowrap`}>
                <span
                  className={`text-sm font-medium ${
                    member.role === 'TRAINER' ? 'text-brand-300' : 'text-white/80'
                  }`}
                >
                  {STAFF_ROLE_LABELS[member.role]}
                </span>
              </td>

              <td className={`${cell} px-2.5 py-3 text-sm text-white/80`}>{member.email}</td>

              <td
                className={`${cell} px-2.5 py-3 font-mono text-sm whitespace-nowrap text-white/85`}
              >
                {member.phone}
              </td>

              <td className={`${cell} px-2.5 py-3 text-sm text-white/80`}>
                {member.branchNames.join(', ')}
              </td>

              <td className={`${cell} px-2.5 py-3 whitespace-nowrap`}>
                <StaffStatusFlag status={member.status} />
              </td>

              <td className={`${cell} w-10 px-3.5 py-3 text-right`}>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onSelectStaff(member);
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
        {staff.map((member) => (
          <li key={member.id}>
            <button
              type="button"
              onClick={() => onSelectStaff(member)}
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
                  <span
                    className={`shrink-0 text-xs font-semibold ${
                      member.role === 'TRAINER' ? 'text-brand-300' : 'text-white/65'
                    }`}
                  >
                    {STAFF_ROLE_LABELS[member.role]}
                  </span>
                </span>
                <span className="mt-0.5 block truncate text-xs text-white/65">
                  {member.email} · {member.phone}
                </span>
                <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <StaffStatusFlag status={member.status} />
                  <span className="truncate text-xs text-white/60">
                    {member.branchNames.join(', ')}
                  </span>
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
