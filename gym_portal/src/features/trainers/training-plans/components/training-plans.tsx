import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { AlertCircleIcon } from '@/shared/ui/icons';
import { DashboardRetryButton } from '../../dashboard/components/dashboard-retry-button';
import { glassPanel, pageTitle } from '../../members/components/styles';
import { isEditable } from '../lib/plan-rules';
import { getAiDrafts } from '../services/ai-drafts.service';
import {
  TrainingPlansUnavailableError,
  getTrainingPlans,
  getWorkoutPlan,
} from '../services/training-plans.service';
import type { TrainerContext } from '../types/training-plans.types';
import { PlanForm } from './plan-form';
import { PlanView } from './plan-view';
import { PlansExplorer } from './plans-explorer';

export function PlansError({ error }: { error: unknown }) {
  return (
    <div className="py-1 text-white sm:py-2">
      <h2 className={`${pageTitle} mb-6`}>Training Plans</h2>
      <section role="alert" className={`${glassPanel} border-rose-300/40 p-6 text-center sm:p-10`}>
        <span className="mx-auto grid size-11 place-items-center border border-rose-300/40 bg-rose-500/20 text-rose-200">
          <AlertCircleIcon className="size-5" />
        </span>
        <h3 className="mt-4 text-base font-semibold">Unable to load your workout plans</h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-white/80">
          {error instanceof TrainingPlansUnavailableError
            ? error.message
            : 'Something went wrong while loading your plans. Please try again.'}
        </p>
        <div className="mt-5 flex justify-center">
          <DashboardRetryButton />
        </div>
      </section>
    </div>
  );
}

async function trainer(locale: Locale): Promise<TrainerContext> {
  await connection();
  const session = await requirePortalSession(locale, 'trainer');
  return { trainerId: session.user.id, gymId: session.gym?.id };
}

/**
 * The plans list. `?tab=draft-review` (the dashboard's links) opens AI Draft Review, with
 * `&draftId=` the draft itself; `?tab=ai-generator` shows the generator's Coming Soon page.
 */
export async function TrainingPlansContent({
  locale,
  tab,
  draftId,
}: {
  locale: Locale;
  tab: string | null;
  draftId?: string | null;
}) {
  if (tab === 'draft-review') {
    const safeId = draftId && /^[A-Za-z0-9_-]{1,64}$/.test(draftId) ? draftId : null;
    redirect(`/${locale}/trainer/training-plans/ai-drafts${safeId ? `/${safeId}` : ''}`);
  }
  if (tab === 'ai-generator') redirect(`/${locale}/trainer/training-plans/generate`);
  const ctx = await trainer(locale);
  let data;
  try {
    data = await getTrainingPlans(ctx);
  } catch (error) {
    return <PlansError error={error} />;
  }
  return <PlansExplorer locale={locale} data={data} />;
}

export async function PlanViewContent({ locale, planId }: { locale: Locale; planId: string }) {
  const ctx = await trainer(locale);
  let planResult: Awaited<ReturnType<typeof getWorkoutPlan>>;
  let draftsResult: Awaited<ReturnType<typeof getAiDrafts>>;
  try {
    [planResult, draftsResult] = await Promise.all([getWorkoutPlan(ctx, planId), getAiDrafts(ctx)]);
  } catch (error) {
    return <PlansError error={error} />;
  }
  const { plan } = planResult;
  if (!plan) notFound();
  const pendingDrafts = draftsResult.awaiting.filter(
    (d) => d.targetPlanId === plan.id || d.memberId === plan.memberId
  );
  return <PlanView locale={locale} plan={plan} pendingDrafts={pendingDrafts} />;
}

export async function PlanFormContent({
  locale,
  planId,
  memberId,
}: {
  locale: Locale;
  planId?: string;
  memberId?: string | null;
}) {
  const ctx = await trainer(locale);
  let data;
  try {
    data = planId
      ? await getWorkoutPlan(ctx, planId)
      : { ...(await getTrainingPlans(ctx)), plan: null };
  } catch (error) {
    return <PlansError error={error} />;
  }
  if (planId && (!data.plan || !isEditable(data.plan))) notFound();
  return (
    <PlanForm locale={locale} members={data.members} plan={data.plan} defaultMemberId={memberId} />
  );
}

export function TrainingPlansSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading workout plans" className="py-1 text-white sm:py-2">
      <div className="mb-5 space-y-2">
        <div className="h-9 w-60 animate-pulse bg-white/20" />
        <div className="h-4 w-80 animate-pulse bg-white/10" />
      </div>
      <div className="mb-5 h-12 animate-pulse border border-white/10 bg-white/5" />
      <div className="space-y-2">
        {[1, 2, 3, 4, 5].map((row) => (
          <div key={row} className="h-16 animate-pulse border border-white/10 bg-white/5" />
        ))}
      </div>
    </div>
  );
}
