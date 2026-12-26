import Link from 'next/link';
import type { Locale } from '@/shared/i18n/config';
import { ChevronRightIcon, SparklesIcon } from '@/shared/ui/icons';
import { formatRestDuration } from '@/shared/utils/format-duration';
import { quietButton } from '../../members/components/styles';
import { exercisesByDay, isEditable, trainingDays } from '../lib/plan-rules';
import type { PendingPlanDraftLink, WorkoutPlan } from '../types/training-plans.types';
import { PlanOrigin, PlanStatus, formatPlanDate } from './plan-status';
import { PlanStatusActions } from './plan-status-actions';

const rest = formatRestDuration;

/** One plan, read-only: summary, actions and the exercises day by day. */
export function PlanView({
  locale,
  plan,
  pendingDrafts = [],
}: {
  locale: Locale;
  plan: WorkoutPlan;
  pendingDrafts?: PendingPlanDraftLink[];
}) {
  const base = `/${locale}/trainer/training-plans`;
  return (
    <div className="py-1 text-white sm:py-2">
      <Link
        href={base}
        className="mb-4 inline-flex min-h-10 items-center text-sm font-semibold text-white/70 hover:text-white"
      >
        ← Training Plans
      </Link>
      <div className="mb-5 flex flex-col gap-4 border border-white/15 bg-black/60 p-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <PlanStatus status={plan.status} />
            <PlanOrigin plan={plan} />
          </div>
          <h2 className="font-heading mt-2 text-3xl leading-tight font-semibold tracking-[0.02em] uppercase">
            {plan.title}
          </h2>
          <dl className="mt-3 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-[auto_auto_auto]">
            <div>
              <dt className="text-[11px] font-semibold tracking-[0.08em] text-white/55 uppercase">
                Member
              </dt>
              <dd className="mt-0.5 text-white">{plan.memberName}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold tracking-[0.08em] text-white/55 uppercase">
                Goal
              </dt>
              <dd className="mt-0.5 text-white">{plan.goal}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold tracking-[0.08em] text-white/55 uppercase">
                Created
              </dt>
              <dd className="mt-0.5 text-white">
                {formatPlanDate(plan.createdAt)}
                <span className="text-white/50"> · updated {formatPlanDate(plan.updatedAt)}</span>
              </dd>
            </div>
          </dl>
        </div>
        <div className="flex shrink-0 flex-wrap items-start gap-2 sm:justify-end">
          {isEditable(plan) && (
            <Link href={`${base}/${plan.id}/edit`} className={`${quietButton} h-8 px-3 text-xs`}>
              Edit plan
            </Link>
          )}
          <PlanStatusActions locale={locale} plan={plan} />
        </div>
      </div>

      {pendingDrafts.length > 0 && (
        <div className="mb-5 space-y-2">
          {pendingDrafts.map((draft) => (
            <Link
              key={draft.id}
              href={`${base}/ai-drafts/${draft.id}`}
              className="focus-visible:outline-brand-400 border-l-brand-400 flex items-center justify-between gap-3 border border-l-2 border-white/15 bg-black/60 px-4 py-3 hover:bg-black/75 focus-visible:outline-2"
            >
              <span className="flex min-w-0 items-center gap-2.5 text-sm">
                <SparklesIcon className="text-brand-400 size-4 shrink-0" />
                <span className="truncate font-semibold text-white">
                  Pending approval ·{' '}
                  {draft.kind === 'NEW_PLAN' ? 'New plan draft' : 'Proposed plan change'}:{' '}
                  {draft.title}
                </span>
              </span>
              <span className="text-brand-400 inline-flex shrink-0 items-center gap-1 text-xs font-semibold">
                Review pending plan
                <ChevronRightIcon className="size-3.5" />
              </span>
            </Link>
          ))}
        </div>
      )}

      <p className="mb-3 text-sm font-semibold">
        {trainingDays(plan)} training {trainingDays(plan) === 1 ? 'day' : 'days'}{' '}
        <span className="text-white/60">· {plan.exercises.length} exercises</span>
      </p>
      <div className="grid min-w-0 gap-4">
        {exercisesByDay(plan.exercises).map(([day, rows]) => (
          <section key={day} aria-labelledby={`day-${day}`}>
            <h3
              id={`day-${day}`}
              className="text-brand-400 mb-2 text-xs font-bold tracking-[0.14em] uppercase"
            >
              Day {day}
            </h3>
            <div className="hidden overflow-x-auto border border-white/15 bg-zinc-900/75 sm:block">
              <table className="w-full min-w-[36rem] table-fixed text-left text-sm">
                <colgroup>
                  <col className="w-[34%]" />
                  <col className="w-[10%]" />
                  <col className="w-[16%]" />
                  <col className="w-[12%]" />
                  <col />
                </colgroup>
                <thead>
                  <tr className="border-b border-white/15 bg-black/60 text-[11px] tracking-[0.08em] text-white/70 uppercase">
                    <th scope="col" className="px-4 py-2.5 font-semibold">
                      Exercise
                    </th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">
                      Sets
                    </th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">
                      Reps
                    </th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">
                      Rest
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-semibold">
                      Notes
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <td className="px-4 py-2.5 font-semibold text-white">{row.exercise}</td>
                      <td className="px-3 py-2.5 text-white/85 tabular-nums">{row.sets}</td>
                      <td className="px-3 py-2.5 text-white/85">{row.reps}</td>
                      <td className="px-3 py-2.5 whitespace-nowrap text-white/85">
                        {rest(row.restSeconds)}
                      </td>
                      <td className="px-4 py-2.5 text-white/60">{row.notes ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* Phones: one compact row per exercise instead of a wide table. */}
            <ul className="divide-y divide-white/10 border border-white/15 bg-zinc-900/75 sm:hidden">
              {rows.map((row) => (
                <li key={row.id} className="px-4 py-3">
                  <p className="text-sm font-semibold text-white">{row.exercise}</p>
                  <p className="mt-1 text-sm text-white/85">
                    {row.sets} {row.sets === 1 ? 'set' : 'sets'} × {row.reps}
                    <span className="text-white/55"> · rest {rest(row.restSeconds)}</span>
                  </p>
                  {row.notes && <p className="mt-1 text-xs text-white/60">{row.notes}</p>}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
