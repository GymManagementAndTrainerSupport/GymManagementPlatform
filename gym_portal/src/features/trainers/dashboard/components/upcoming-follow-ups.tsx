import Link from 'next/link';
import type { Locale } from '@/shared/i18n/config';
import { BellIcon, ChevronRightIcon } from '@/shared/ui/icons';
import type { TrainerFollowUp } from '../types/trainer-dashboard.types';

function formatDueDate(iso: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(iso));
}

export function UpcomingFollowUps({
  locale,
  followUps,
}: {
  locale: Locale;
  followUps: TrainerFollowUp[];
}) {
  return (
    <section
      aria-labelledby="upcoming-followups-heading"
      className="rounded-xl border border-zinc-200 bg-white shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 px-5 py-4 sm:px-6">
        <div>
          <h3
            id="upcoming-followups-heading"
            className="text-base font-bold tracking-tight text-zinc-950"
          >
            Upcoming Follow-ups
          </h3>
          <p className="mt-0.5 text-xs text-zinc-500">
            Open client check-in reminders ordered by priority.
          </p>
        </div>
        <Link
          href={`/${locale}/trainer/notes-followups?tab=reminders`}
          className="text-brand-700 hover:text-brand-800 focus-visible:outline-brand-600 inline-flex items-center gap-1 rounded text-xs font-semibold hover:underline focus-visible:outline-2"
        >
          <span>View All Follow-ups</span>
          <ChevronRightIcon className="size-3.5" />
        </Link>
      </div>

      {followUps.length === 0 ? (
        <div className="px-6 py-10 text-center">
          <div className="mx-auto grid size-11 place-items-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-500">
            <BellIcon className="size-5" />
          </div>
          <p className="mt-3 text-sm font-semibold text-zinc-900">No open follow-ups</p>
          <p className="mt-1 text-xs text-zinc-500">
            You have completed all scheduled client follow-ups.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-zinc-100">
          {followUps.map((item) => (
            <li key={item.id}>
              <Link
                href={`/${locale}/trainer/notes-followups?tab=reminders&followUpId=${encodeURIComponent(item.id)}`}
                className={`focus-visible:outline-brand-600 block px-5 py-3.5 motion-safe:transition-colors hover:bg-zinc-50 focus-visible:outline-2 sm:px-6 ${
                  item.isOverdue ? 'border-l-2 border-l-rose-500 bg-rose-50/30' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-semibold text-zinc-950">{item.memberName}</p>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                      item.isOverdue
                        ? 'border-rose-200 bg-rose-50 text-rose-700'
                        : 'border-zinc-200 bg-zinc-50 text-zinc-700'
                    }`}
                  >
                    {item.isOverdue ? 'Overdue' : 'Open'} · {formatDueDate(item.dueDate)}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-zinc-600">{item.reason}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
