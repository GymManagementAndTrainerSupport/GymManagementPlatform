import Link from 'next/link';
import type { Locale } from '@/shared/i18n/config';
import { ChevronRightIcon, PlusIcon, SparklesIcon } from '@/shared/ui/icons';
import { pageTitle, quietButton } from '../../members/components/styles';
import { primaryButton } from './plan-status';

/**
 * Title, the main action, and the way to AI drafts awaiting review. AI drafts are reviewed on
 * their own page (coming soon); none of them becomes a plan without the trainer's approval.
 */
export function PlansHeader({
  locale,
  pendingAiDrafts,
}: {
  locale: Locale;
  pendingAiDrafts: number;
}) {
  return (
    <>
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className={pageTitle}>Training Plans</h2>
          <p className="mt-1 text-sm text-white/80">
            Create and manage workout plans for your assigned members.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/${locale}/trainer/training-plans/generate`} className={quietButton}>
            <SparklesIcon className="text-brand-400 size-4" />
            Generate with AI
          </Link>
          <Link href={`/${locale}/trainer/training-plans/new`} className={primaryButton}>
            <PlusIcon className="size-4" />
            Create Workout Plan
          </Link>
        </div>
      </div>
      <Link
        href={`/${locale}/trainer/training-plans/ai-drafts`}
        className="focus-visible:outline-brand-400 group border-l-brand-400 mb-5 flex items-center gap-3 border border-l-2 border-white/15 bg-black/60 px-4 py-3 hover:bg-black/75 focus-visible:outline-2"
      >
        <SparklesIcon className="text-brand-400 size-4 shrink-0" />
        <span className="min-w-0 flex-1 text-sm">
          <span className="font-semibold text-white">
            {pendingAiDrafts > 0
              ? `${pendingAiDrafts} AI ${pendingAiDrafts === 1 ? 'draft' : 'drafts'} awaiting your review`
              : 'No AI drafts awaiting review'}
          </span>
          <span className="block text-xs text-white/60 sm:inline sm:before:content-['_·_']">
            AI plans stay drafts until you approve them.
          </span>
        </span>
        <span className="text-brand-400 hidden items-center gap-1 text-xs font-semibold sm:inline-flex">
          Review drafts
          <ChevronRightIcon className="size-3.5" />
        </span>
      </Link>
    </>
  );
}
