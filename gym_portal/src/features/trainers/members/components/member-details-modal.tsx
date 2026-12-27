'use client';

import Image from 'next/image';
import { useEffect, useId, useRef } from 'react';
import { CloseIcon } from '@/shared/ui/icons';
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
 * A quick look at one assigned member, from what the list already holds. Not the member's full
 * profile (plans, progress, notes and health details come with the Member Details page).
 * Native dialog: focus stays inside, Escape and a click outside close it, focus returns to the row.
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
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  const activity = activityOf(member, inactivityDays);
  const activityText = {
    RECENT: `Checked in within the last ${inactivityDays} days`,
    INACTIVE: `No check-in for ${inactivityDays}+ days`,
    NEVER: 'Has not checked in yet',
  }[activity];
  const checkInDate = formatDate(member.lastCheckInAt);
  const endsAt = formatDate(member.membershipEndsAt);

  const rows: [string, React.ReactNode][] = [
    ['Branch', member.branchName],
    ['Fitness goal', member.fitnessGoal ?? <span className="text-white/45">Not set yet</span>],
    [
      'Last check-in',
      <>
        <span className={activity === 'RECENT' ? 'text-white' : 'text-amber-200'}>
          {lastCheckInText(member)}
        </span>
        {checkInDate && <span className="text-white/50"> · {checkInDate}</span>}
      </>,
    ],
    ['Activity', activityText],
    ['Membership', <MembershipStatus key="status" member={member} />],
    [
      'Membership ends',
      endsAt ? (
        <>
          {endsAt}
          {member.daysUntilExpiry !== null && member.daysUntilExpiry > 0 && (
            <span className="text-white/50"> · {member.daysUntilExpiry} days left</span>
          )}
        </>
      ) : (
        <span className="text-white/45">Not started</span>
      ),
    ],
    ['Assigned to you', formatDate(member.assignedAt)],
  ];

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === dialogRef.current && onClose()}
      className="font-display border-t-brand-400 m-auto mb-0 w-full max-w-none border border-t-2 border-white/15 bg-zinc-950 p-0 text-white shadow-[0_24px_60px_rgba(0,0,0,0.6)] backdrop:bg-black/65 backdrop:backdrop-blur-sm sm:mb-auto sm:w-[calc(100%-2rem)] sm:max-w-lg"
    >
      <div className="flex items-start gap-4 border-b border-white/10 p-5">
        {member.avatarUrl ? (
          <Image
            src={member.avatarUrl}
            alt=""
            width={56}
            height={56}
            unoptimized
            className="size-14 shrink-0 rounded-full border border-white/20 object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="grid size-14 shrink-0 place-items-center rounded-full border border-white/20 bg-white/10 text-base font-bold"
          >
            {member.initials}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h2
            id={titleId}
            className="font-heading text-2xl leading-tight font-semibold tracking-[0.02em] uppercase"
          >
            {member.fullName}
          </h2>
          <p className="text-brand-400 mt-1 font-mono text-sm font-semibold tracking-wide">
            {member.memberCode}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close member details"
          className="focus-visible:outline-brand-400 grid size-10 shrink-0 place-items-center border border-white/15 text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-2"
        >
          <CloseIcon className="size-5" />
        </button>
      </div>

      <dl className="grid gap-x-6 gap-y-4 p-5 sm:grid-cols-2">
        {rows.map(([term, value]) => (
          <div key={term} className="min-w-0">
            <dt className="text-[11px] font-semibold tracking-[0.08em] text-white/55 uppercase">
              {term}
            </dt>
            <dd className="mt-1 text-sm text-white">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-5 py-4">
        <p className="text-xs text-white/50">
          Plans, progress and notes will be on the full member profile (coming soon).
        </p>
        <button
          type="button"
          onClick={onClose}
          className="bg-brand-400 hover:bg-brand-300 focus-visible:outline-brand-400 ms-auto inline-flex h-10 items-center px-5 text-sm font-semibold text-black focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-colors"
        >
          Close
        </button>
      </div>
    </dialog>
  );
}
