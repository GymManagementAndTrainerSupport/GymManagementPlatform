import Link from 'next/link';
import type { Locale } from '@/shared/i18n/config';
import { ChevronRightIcon, PlusIcon, SparklesIcon } from '@/shared/ui/icons';
import { pageTitle, quietButton } from '../../members/components/styles';
import { primaryButton } from './diet-plan-status';

/**
 * Diet Plans header with manual plan creation and a clearly separated entry point to the
 * AI Diet Plan Generator (subject to package permissions and usage limits; Coming Soon).
 */
export function DietPlansHeader({
  locale,
  canCreate,
}: {
  locale: Locale;
  canCreate: boolean;
}) {
  return (
    <>
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className={pageTitle}>Diet Plans</h2>
          <p className="mt-1 text-sm text-white/80">
            Create and manage nutrition plans for your assigned members.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/${locale}/trainer/diet-plans/generate`} className={quietButton}>
            <SparklesIcon className="text-brand-400 size-4" />
            Generate with AI
          </Link>
          {canCreate && (
            <Link href={`/${locale}/trainer/diet-plans/new`} className={primaryButton}>
              <PlusIcon className="size-4" />
              Create Diet Plan
            </Link>
          )}
        </div>
      </div>

      <Link
        href={`/${locale}/trainer/diet-plans/generate`}
        className="focus-visible:outline-brand-400 group border-l-brand-400 mb-5 flex items-center gap-3 border border-l-2 border-white/15 bg-black/60 px-4 py-3 hover:bg-black/75 focus-visible:outline-2"
      >
        <SparklesIcon className="text-brand-400 size-4 shrink-0" />
        <span className="min-w-0 flex-1 text-sm">
          <span className="font-semibold text-white">Generate with AI</span>
          <span className="block text-xs text-white/60 sm:inline sm:before:content-['_·_']">
            Draft personalized nutrition plans from member profiles and your preferences — drafts
            always require your review before saving.
          </span>
        </span>
        <span className="text-brand-400 hidden items-center gap-1 text-xs font-semibold sm:inline-flex">
          Open generator
          <ChevronRightIcon className="size-3.5" />
        </span>
      </Link>
    </>
  );
}
