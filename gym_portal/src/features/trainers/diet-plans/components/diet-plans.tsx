import dynamic from 'next/dynamic';
import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import type { Locale } from '@/shared/i18n/config';
import { AlertCircleIcon } from '@/shared/ui/icons';
import { DashboardRetryButton } from '../../dashboard/components/dashboard-retry-button';
import { glassPanel, pageTitle } from '../../members/components/styles';
import { loadDietGeneratorContextAction } from '../actions';
import { isDietPlanEditable } from '../lib/diet-plan-rules';
import {
  AiDietGeneratorUnavailableError,
  getAiDietGeneratorMembers,
} from '../services/ai-diet-generator.service';
import {
  DietPlansUnavailableError,
  getDietPlan,
  getDietPlans,
} from '../services/diet-plans.service';
import type { DietTrainerContext } from '../types/diet-plans.types';

const AiDietGenerator = dynamic(
  () => import('./ai-diet-generator').then((mod) => mod.AiDietGenerator),
  { loading: () => <DietPlansSkeleton /> }
);
const DietPlanForm = dynamic(
  () => import('./diet-plan-form').then((mod) => mod.DietPlanForm),
  { loading: () => <DietPlansSkeleton /> }
);
const DietPlanView = dynamic(
  () => import('./diet-plan-view').then((mod) => mod.DietPlanView),
  { loading: () => <DietPlansSkeleton /> }
);
const DietPlansExplorer = dynamic(
  () => import('./diet-plans-explorer').then((mod) => mod.DietPlansExplorer),
  { loading: () => <DietPlansSkeleton /> }
);

export function DietPlansError({ error }: { error: unknown }) {
  return (
    <div className="py-1 text-white sm:py-2">
      <h2 className={`${pageTitle} mb-6`}>Diet Plans</h2>
      <section role="alert" className={`${glassPanel} border-rose-300/40 p-6 text-center sm:p-10`}>
        <span className="mx-auto grid size-11 place-items-center border border-rose-300/40 bg-rose-500/20 text-rose-200">
          <AlertCircleIcon className="size-5" />
        </span>
        <h3 className="mt-4 text-base font-semibold">Unable to load your diet plans</h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-white/80">
          {error instanceof DietPlansUnavailableError
            ? error.message
            : 'Something went wrong while loading your diet plans. Please try again.'}
        </p>
        <div className="mt-5 flex justify-center">
          <DashboardRetryButton />
        </div>
      </section>
    </div>
  );
}

async function trainer(locale: Locale): Promise<DietTrainerContext> {
  await connection();
  const session = await requirePortalSession(locale, 'trainer');
  return { trainerId: session.user.id, gymId: session.gym?.id };
}

/**
 * Diet Plans list. `?tab=ai-generator` routes to the AI Diet Plan Generator Coming Soon page;
 * `?tab=editor` opens manual creation.
 */
export async function DietPlansContent({
  locale,
  tab,
}: {
  locale: Locale;
  tab: string | null;
}) {
  if (tab === 'ai-generator') redirect(`/${locale}/trainer/diet-plans/generate`);
  if (tab === 'editor') redirect(`/${locale}/trainer/diet-plans/new`);

  const ctx = await trainer(locale);
  let data;
  try {
    data = await getDietPlans(ctx);
  } catch (error) {
    return <DietPlansError error={error} />;
  }
  return <DietPlansExplorer locale={locale} data={data} />;
}

export async function DietPlanViewContent({
  locale,
  planId,
}: {
  locale: Locale;
  planId: string;
}) {
  const ctx = await trainer(locale);
  let result;
  try {
    result = await getDietPlan(ctx, planId);
  } catch (error) {
    return <DietPlansError error={error} />;
  }
  if (!result.plan) notFound();
  return <DietPlanView locale={locale} plan={result.plan} />;
}

export async function DietPlanFormContent({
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
      ? await getDietPlan(ctx, planId)
      : { ...(await getDietPlans(ctx)), plan: null };
  } catch (error) {
    return <DietPlansError error={error} />;
  }
  if (planId && (!data.plan || !isDietPlanEditable(data.plan))) notFound();
  return (
    <DietPlanForm
      locale={locale}
      members={data.members}
      plan={data.plan}
      defaultMemberId={memberId}
    />
  );
}

export function DietPlansSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading diet plans" className="py-1 text-white sm:py-2">
      <div className="mb-5 space-y-2">
        <div className="h-9 w-52 animate-pulse bg-white/20" />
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

export async function AiDietGeneratorContent({
  locale,
  memberId,
}: {
  locale: Locale;
  memberId: string | null;
}) {
  const ctx = await trainer(locale);

  let membersResult;
  try {
    membersResult = await getAiDietGeneratorMembers(ctx);
  } catch (error) {
    return (
      <div className="py-1 text-white sm:py-2">
        <h2 className={`${pageTitle} mb-6`}>Generate Diet Plan with AI</h2>
        <section role="alert" className={`${glassPanel} border-rose-300/40 p-6 text-center sm:p-10`}>
          <span className="mx-auto grid size-11 place-items-center border border-rose-300/40 bg-rose-500/20 text-rose-200">
            <AlertCircleIcon className="size-5" />
          </span>
          <h3 className="mt-4 text-base font-semibold">Unable to load AI Diet Plan Generator</h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-white/80">
            {error instanceof AiDietGeneratorUnavailableError
              ? error.message
              : 'Something went wrong while loading your assigned members. Please try again.'}
          </p>
          <div className="mt-5 flex justify-center">
            <DashboardRetryButton />
          </div>
        </section>
      </div>
    );
  }

  const initialMemberId =
    memberId && membersResult.members.some((m) => m.id === memberId) ? memberId : null;

  const initialContext = initialMemberId
    ? await loadDietGeneratorContextAction({ locale, memberId: initialMemberId })
    : null;

  return (
    <AiDietGenerator
      locale={locale}
      initialData={{
        members: membersResult.members,
        initialMemberId,
        initialContext,
        samples: isMockDataEnabled(),
      }}
    />
  );
}
