import Link from 'next/link';
import type { Locale } from '@/shared/i18n/config';
import { quietButton } from '../../members/components/styles';
import { dietScheduleDays, isDietPlanEditable, mealsByDay } from '../lib/diet-plan-rules';
import type { DietPlan } from '../types/diet-plans.types';
import {
  DIET_MEAL_TYPE_LABELS,
  DietPlanStatusBadge,
  formatDietPlanDate,
  formatDurationWeeks,
  formatMealNutrition,
} from './diet-plan-status';
import { DietPlanStatusActions } from './diet-plan-status-actions';

/** Read-only view of one diet plan: summary, status actions and daily meal schedule. */
export function DietPlanView({ locale, plan }: { locale: Locale; plan: DietPlan }) {
  const base = `/${locale}/trainer/diet-plans`;
  const days = dietScheduleDays(plan);

  return (
    <div className="py-1 text-white sm:py-2">
      <Link
        href={base}
        className="mb-4 inline-flex min-h-10 items-center text-sm font-semibold text-white/70 hover:text-white"
      >
        ← Diet Plans
      </Link>

      <div className="mb-5 flex flex-col gap-4 border border-white/15 bg-black/60 p-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <DietPlanStatusBadge status={plan.status} />
          </div>
          <h2 className="font-heading mt-2 text-3xl leading-tight font-semibold tracking-[0.02em] uppercase">
            {plan.title}
          </h2>
          <dl className="mt-3 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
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
                Duration &amp; Target
              </dt>
              <dd className="mt-0.5 text-white">
                {formatDurationWeeks(plan.durationWeeks)}
                {plan.dailyCalorieTarget !== null && (
                  <span className="text-white/70"> · {plan.dailyCalorieTarget} kcal/day</span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold tracking-[0.08em] text-white/55 uppercase">
                Created
              </dt>
              <dd className="mt-0.5 text-white">
                {formatDietPlanDate(plan.createdAt)}
                <span className="text-white/50">
                  {' '}
                  · updated {formatDietPlanDate(plan.updatedAt)}
                </span>
              </dd>
            </div>
          </dl>
          {plan.notes && (
            <p className="mt-3 border-t border-white/10 pt-3 text-sm text-white/75">{plan.notes}</p>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap items-start gap-2 sm:flex-col sm:items-end">
          {isDietPlanEditable(plan) && (
            <Link href={`${base}/${plan.id}/edit`} className={quietButton}>
              Edit diet plan
            </Link>
          )}
          <DietPlanStatusActions locale={locale} plan={plan} />
        </div>
      </div>

      <p className="mb-3 text-sm font-semibold">
        {days} nutrition {days === 1 ? 'day' : 'days'}{' '}
        <span className="text-white/60">
          · {plan.meals.length} {plan.meals.length === 1 ? 'meal' : 'meals'}
        </span>
      </p>

      <div className="grid min-w-0 gap-4">
        {mealsByDay(plan.meals).map(([day, rows]) => (
          <section key={day} aria-labelledby={`diet-day-${day}`}>
            <h3
              id={`diet-day-${day}`}
              className="text-brand-400 mb-2 text-xs font-bold tracking-[0.14em] uppercase"
            >
              Day {day}
            </h3>

            <div className="hidden overflow-x-auto border border-white/15 bg-zinc-900/75 sm:block">
              <table className="w-full min-w-[40rem] table-fixed text-left text-sm">
                <colgroup>
                  <col className="w-[14%]" />
                  <col className="w-[26%]" />
                  <col className="w-[22%]" />
                  <col className="w-[20%]" />
                  <col />
                </colgroup>
                <thead>
                  <tr className="border-b border-white/15 bg-black/60 text-[11px] tracking-[0.08em] text-white/70 uppercase">
                    <th scope="col" className="px-4 py-2.5 font-semibold">
                      Meal
                    </th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">
                      Food Items
                    </th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">
                      Portion
                    </th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">
                      Nutrition
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-semibold">
                      Notes
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <td className="px-4 py-2.5 font-semibold text-white">
                        {DIET_MEAL_TYPE_LABELS[row.mealType]}
                      </td>
                      <td className="px-3 py-2.5 text-white">{row.foodItems}</td>
                      <td className="px-3 py-2.5 text-white/85">{row.portion}</td>
                      <td className="px-3 py-2.5 text-white/85 tabular-nums">
                        {formatMealNutrition(row)}
                      </td>
                      <td className="px-4 py-2.5 text-white/60">{row.description ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-white/10 border border-white/15 bg-zinc-900/75 sm:hidden">
              {rows.map((row) => (
                <li key={row.id} className="px-4 py-3">
                  <p className="text-brand-400 text-[11px] font-bold tracking-[0.1em] uppercase">
                    {DIET_MEAL_TYPE_LABELS[row.mealType]}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-white">{row.foodItems}</p>
                  <p className="mt-1 text-sm text-white/85">{row.portion}</p>
                  {formatMealNutrition(row) !== '—' && (
                    <p className="mt-1 text-xs text-white/65 tabular-nums">
                      {formatMealNutrition(row)}
                    </p>
                  )}
                  {row.description && (
                    <p className="mt-1 text-xs text-white/60">{row.description}</p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
