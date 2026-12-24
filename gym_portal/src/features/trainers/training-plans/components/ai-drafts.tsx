import dynamic from 'next/dynamic';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import type { Locale } from '@/shared/i18n/config';
import { ChevronRightIcon } from '@/shared/ui/icons';
import { pageTitle } from '../../members/components/styles';
import { countChanges, diffExercises } from '../lib/plan-diff';
import { isEditable } from '../lib/plan-rules';
import { getAiDraft, getAiDrafts } from '../services/ai-drafts.service';
import { getTrainingPlans } from '../services/training-plans.service';
import { isAwaitingDecision, type AiDraft } from '../types/ai-drafts.types';
import type { TrainerContext } from '../types/training-plans.types';
import { BasedOn, ChangeDays, DRAFT_KIND_LABELS, DraftState, ProposedDays } from './ai-draft-parts';
import { loadGeneratorContextAction } from '../actions';
import { formatPlanDate } from './plan-status';
import { PlansError, TrainingPlansSkeleton } from './training-plans';

const AiGenerator = dynamic(() => import('./ai-generator').then((mod) => mod.AiGenerator), {
  loading: () => <TrainingPlansSkeleton />,
});
const DraftDecision = dynamic(
  () => import('./draft-decision').then((mod) => mod.DraftDecision),
  { loading: () => <div className="h-24 animate-pulse border border-white/10 bg-white/5" /> }
);
const PlanForm = dynamic(() => import('./plan-form').then((mod) => mod.PlanForm), {
  loading: () => <TrainingPlansSkeleton />,
});

async function trainer(locale: Locale): Promise<TrainerContext> {
  await connection();
  const session = await requirePortalSession(locale, 'trainer');
  return { trainerId: session.user.id, gymId: session.gym?.id };
}

const label = 'text-[11px] font-semibold tracking-[0.08em] text-white/55 uppercase';

function SafetyNote() {
  return (
    <p className="mb-5 border-l-4 border-amber-300 bg-black/60 px-4 py-3 text-sm text-white/80">
      AI suggestions can be wrong. Check the exercises against the member’s injuries and health
      limitations before approving. Nothing reaches the member until you approve it.
    </p>
  );
}

function DraftRow({ locale, draft }: { locale: Locale; draft: AiDraft }) {
  return (
    <li>
      <Link
        href={`/${locale}/trainer/training-plans/ai-drafts/${draft.id}`}
        className="focus-visible:outline-brand-400 flex items-center gap-4 border border-white/15 bg-zinc-900/75 px-4 py-3.5 hover:bg-zinc-800/80 focus-visible:outline-2"
      >
        <span className="min-w-0 flex-1">
          <span className="text-brand-400 block text-[11px] font-bold tracking-[0.1em] uppercase">
            {DRAFT_KIND_LABELS[draft.kind]}
          </span>
          <span className="mt-0.5 block text-sm font-semibold text-white">{draft.title}</span>
          <span className="mt-0.5 block text-xs text-white/60">
            {draft.memberName} · created {formatPlanDate(draft.createdAt)}
          </span>
        </span>
        <span className="hidden sm:block">
          <DraftState state={draft.state} />
        </span>
        <span className="text-brand-400 inline-flex shrink-0 items-center gap-1 text-xs font-semibold">
          {isAwaitingDecision(draft) ? 'Review' : 'Open'}
          <ChevronRightIcon className="size-3.5" />
        </span>
      </Link>
    </li>
  );
}

/** The queue of AI drafts awaiting this trainer, and the ones recently decided. */
export async function AiDraftsContent({ locale }: { locale: Locale }) {
  const ctx = await trainer(locale);
  let drafts;
  try {
    drafts = await getAiDrafts(ctx);
  } catch (error) {
    return <PlansError error={error} />;
  }
  return (
    <div className="py-1 text-white sm:py-2">
      <Link
        href={`/${locale}/trainer/training-plans`}
        className="mb-4 inline-flex min-h-10 items-center text-sm font-semibold text-white/70 hover:text-white"
      >
        ← Training Plans
      </Link>
      <h2 className={pageTitle}>AI Draft Review</h2>
      <p className="mt-1 mb-5 text-sm text-white/80">
        Review workout plans and plan changes the AI drafted for your members. Approve, edit or
        reject each one.
      </p>
      <SafetyNote />
      <p className="mb-3 text-sm font-semibold">
        Awaiting your review <span className="text-white/60">({drafts.awaiting.length})</span>
      </p>
      {drafts.awaiting.length === 0 ? (
        <p className="border border-white/15 bg-zinc-900/75 px-6 py-10 text-center text-sm text-white/70">
          No AI drafts are waiting for you. New drafts appear here when the AI suggests a plan or a
          change.
        </p>
      ) : (
        <ul className="space-y-2">
          {drafts.awaiting.map((draft) => (
            <DraftRow key={draft.id} locale={locale} draft={draft} />
          ))}
        </ul>
      )}
      {drafts.decided.length > 0 && (
        <>
          <p className="mt-8 mb-3 text-sm font-semibold text-white/80">Recently decided</p>
          <ul className="space-y-2">
            {drafts.decided.map((draft) => (
              <DraftRow key={draft.id} locale={locale} draft={draft} />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/** One draft: why the AI proposes it, what it proposes (or changes), and the decision. */
export async function AiDraftReviewContent({
  locale,
  draftId,
}: {
  locale: Locale;
  draftId: string;
}) {
  const ctx = await trainer(locale);
  let result;
  try {
    result = await getAiDraft(ctx, draftId);
  } catch (error) {
    return <PlansError error={error} />;
  }
  const { draft, target } = result;
  if (!draft) notFound();
  const base = `/${locale}/trainer/training-plans`;
  const changes =
    draft.kind === 'PLAN_CHANGE' && target
      ? diffExercises(target.exercises, draft.exercises)
      : null;
  const counts = changes ? countChanges(changes) : null;
  const open = isAwaitingDecision(draft);

  return (
    <div className="py-1 text-white sm:py-2">
      <Link
        href={`${base}/ai-drafts`}
        className="mb-4 inline-flex min-h-10 items-center text-sm font-semibold text-white/70 hover:text-white"
      >
        ← AI Draft Review
      </Link>

      <section className="border-t-brand-400 mb-5 border border-t-2 border-white/15 bg-black/60 p-5">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-brand-400 text-[11px] font-bold tracking-[0.1em] uppercase">
            AI draft · {DRAFT_KIND_LABELS[draft.kind]}
          </span>
          <DraftState state={draft.state} />
        </div>
        <h2 className="font-heading mt-2 text-3xl leading-tight font-semibold tracking-[0.02em] uppercase">
          {draft.title}
        </h2>
        <dl className="mt-3 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-[auto_auto_auto]">
          <div>
            <dt className={label}>Member</dt>
            <dd className="mt-0.5">{draft.memberName}</dd>
          </div>
          <div>
            <dt className={label}>Goal</dt>
            <dd className="mt-0.5">{draft.goal}</dd>
          </div>
          <div>
            <dt className={label}>Drafted</dt>
            <dd className="mt-0.5">{formatPlanDate(draft.createdAt)}</dd>
          </div>
        </dl>
        <div className="mt-5 border-t border-white/10 pt-4">
          <h3 className={label}>Why the AI suggests this</h3>
          <p className="mt-1.5 text-sm text-white/85">{draft.rationale}</p>
          <BasedOn items={draft.basedOn} />
        </div>
      </section>

      {open && <SafetyNote />}

      {!open && (
        <p
          className={`mb-5 border-l-4 bg-black/60 px-4 py-3 text-sm ${draft.state === 'APPROVED' ? 'border-brand-400' : 'border-rose-400'}`}
        >
          {draft.state === 'APPROVED' ? 'Approved' : 'Rejected'}
          {draft.decidedAt && ` on ${formatPlanDate(draft.decidedAt)}`}.
          {draft.rejectionReason && (
            <span className="text-white/70"> Reason: {draft.rejectionReason}</span>
          )}
          {draft.resultPlanId && (
            <>
              {' '}
              <Link
                href={`${base}/${draft.resultPlanId}`}
                className="text-brand-400 font-semibold hover:underline"
              >
                View the plan
              </Link>
            </>
          )}
        </p>
      )}

      {changes && counts && target ? (
        <>
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3">
            <p className="text-sm font-semibold">
              Changes to{' '}
              <Link href={`${base}/${target.id}`} className="text-brand-400 hover:underline">
                {target.title}
              </Link>
              <span className="text-white/60">
                {' '}
                · {counts.changed} changed · {counts.added} new · {counts.removed} removed
              </span>
            </p>
          </div>
          <ChangeDays changes={changes} />
        </>
      ) : (
        <>
          <p className="mb-3 text-sm font-semibold">
            Proposed plan{' '}
            <span className="text-white/60">· {draft.exercises.length} exercises</span>
          </p>
          <ProposedDays exercises={draft.exercises} />
        </>
      )}

      {open && (
        <section className="mt-6 border border-white/15 bg-black/60 p-5" aria-label="Your decision">
          <h3 className={`${label} mb-3`}>Your decision</h3>
          <DraftDecision
            locale={locale}
            draft={draft}
            targetEditable={draft.kind === 'NEW_PLAN' || (!!target && isEditable(target))}
          />
        </section>
      )}
    </div>
  );
}

export async function AiDraftEditContent({ locale, draftId }: { locale: Locale; draftId: string }) {
  const ctx = await trainer(locale);
  let draft, members;
  try {
    draft = (await getAiDraft(ctx, draftId)).draft;
    members = (await getTrainingPlans(ctx)).members;
  } catch (error) {
    return <PlansError error={error} />;
  }
  if (!draft || !isAwaitingDecision(draft)) notFound();
  return <PlanForm locale={locale} members={members} plan={null} draft={draft} />;
}

/** The AI Workout Plan Generator page (?member= preselects an assigned member). */
export async function AiGeneratorContent({
  locale,
  memberId,
  from = null,
}: {
  locale: Locale;
  memberId: string | null;
  from?: 'new' | null;
}) {
  const ctx = await trainer(locale);
  let members;
  try {
    members = (await getTrainingPlans(ctx)).members;
  } catch (error) {
    return <PlansError error={error} />;
  }
  const preselect = memberId && members.some((m) => m.id === memberId) ? memberId : null;
  const initial = preselect
    ? {
        memberId: preselect,
        result: await loadGeneratorContextAction({ locale, memberId: preselect }),
      }
    : null;
  return (
    <AiGenerator
      locale={locale}
      members={members}
      initial={initial}
      samples={isMockDataEnabled()}
      backToNew={from === 'new'}
    />
  );
}
