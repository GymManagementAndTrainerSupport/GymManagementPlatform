import Link from 'next/link';
import type { Locale } from '@/shared/i18n/config';
import { ChevronRightIcon, ClipboardListIcon, SparklesIcon } from '@/shared/ui/icons';
import type { PendingPlanReview, PlanReviewStatus } from '../types/trainer-dashboard.types';

const STATUS_BADGE: Record<PlanReviewStatus, { label: string; className: string }> = {
  PENDING_REVIEW: {
    label: 'Pending Review',
    className: 'border-brand-500/25 bg-brand-400/15 text-brand-800',
  },
  NEEDS_REVISION: {
    label: 'Needs Revision',
    className: 'border-amber-200 bg-amber-50 text-amber-800',
  },
};

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(iso));
}

export function PendingPlanReviews({
  locale,
  reviews,
}: {
  locale: Locale;
  reviews: PendingPlanReview[];
}) {
  return (
    <section
      aria-labelledby="pending-reviews-heading"
      className="rounded-xl border border-zinc-200 bg-white shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 px-5 py-4 sm:px-6">
        <div>
          <h3
            id="pending-reviews-heading"
            className="text-base font-bold tracking-tight text-zinc-950"
          >
            Pending Plan Reviews
          </h3>
          <p className="mt-0.5 text-xs text-zinc-500">
            AI-generated drafts remain inactive until you review and approve them.
          </p>
        </div>
        <Link
          href={`/${locale}/trainer/training-plans?tab=draft-review`}
          className="text-brand-700 hover:text-brand-800 focus-visible:outline-brand-600 inline-flex items-center gap-1 rounded text-xs font-semibold hover:underline focus-visible:outline-2"
        >
          <span>Open Review Queue</span>
          <ChevronRightIcon className="size-3.5" />
        </Link>
      </div>

      {reviews.length === 0 ? (
        <div className="px-6 py-10 text-center">
          <div className="mx-auto grid size-11 place-items-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-500">
            <ClipboardListIcon className="size-5" />
          </div>
          <p className="mt-3 text-sm font-semibold text-zinc-900">No pending plan reviews</p>
          <p className="mt-1 text-xs text-zinc-500">
            All AI-generated workout drafts and adaptive changes have been reviewed.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-zinc-100">
          {reviews.map((review) => {
            const badge = STATUS_BADGE[review.status];
            return (
              <li key={review.id} className="px-5 py-4 sm:px-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-zinc-700">
                        {review.memberName}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-600">
                        <SparklesIcon className="text-brand-600 size-3" />
                        <span>{review.sourceLabel}</span>
                      </span>
                      <span className="text-xs text-zinc-400">·</span>
                      <span className="text-xs text-zinc-500">
                        Created {formatDate(review.createdAt)}
                      </span>
                    </div>

                    <p className="mt-1.5 text-sm font-semibold text-zinc-950">{review.planTitle}</p>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-600">
                      {review.changeSummary}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-2.5 sm:flex-col sm:items-end">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                    <Link
                      href={`/${locale}/trainer/training-plans?tab=draft-review&draftId=${encodeURIComponent(review.id)}`}
                      className="focus-visible:outline-brand-600 inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-950 focus-visible:outline-2"
                    >
                      <span>Review Draft</span>
                      <ChevronRightIcon className="size-3.5 text-zinc-400" />
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
