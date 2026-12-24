'use client';

import Link from 'next/link';
import { useId, useMemo, useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { ChevronRightIcon, CloseIcon, PlusIcon, SearchIcon } from '@/shared/ui/icons';
import { field, quietButton } from '../../members/components/styles';
import { dietScheduleDays } from '../lib/diet-plan-rules';
import {
  DEFAULT_DIET_PLANS_QUERY,
  DIET_PLANS_PAGE_SIZE,
  filterDietPlans,
  isDietPlansFiltered,
  type DietPlansQuery,
} from '../lib/diet-plans-query';
import type { DietPlanStatus, DietPlansData } from '../types/diet-plans.types';
import {
  DIET_PLAN_STATUS_LABELS,
  DietPlanStatusBadge,
  formatDietPlanDate,
  formatDurationWeeks,
  primaryButton,
} from './diet-plan-status';
import { DietPlansHeader } from './diet-plans-header';

export const dietPlansPath = (locale: Locale, rest = '') =>
  `/${locale}/trainer/diet-plans${rest}`;

/** Search, filters, the list of the trainer's diet plans and paging. */
export function DietPlansExplorer({
  locale,
  data,
}: {
  locale: Locale;
  data: DietPlansData;
}) {
  const searchId = useId();
  const [query, setQuery] = useState<DietPlansQuery>(DEFAULT_DIET_PLANS_QUERY);
  const [page, setPage] = useState(1);
  const { plans, members } = data;

  const visible = useMemo(() => filterDietPlans(plans, query), [plans, query]);
  const pages = Math.max(1, Math.ceil(visible.length / DIET_PLANS_PAGE_SIZE));
  const current = Math.min(page, pages);
  const shown = visible.slice(
    (current - 1) * DIET_PLANS_PAGE_SIZE,
    current * DIET_PLANS_PAGE_SIZE
  );
  const filtered = isDietPlansFiltered(query);
  const statusCount = (status: DietPlanStatus) =>
    plans.filter((p) => p.status === status).length;
  const membersWithPlans = members.filter((m) => plans.some((p) => p.memberId === m.id));

  const set = <K extends keyof DietPlansQuery>(key: K, value: DietPlansQuery[K]) => {
    setQuery((q) => ({ ...q, [key]: value }));
    setPage(1);
  };

  const edges = 'border-y first:border-l last:border-r';
  const head = `${edges} border-white/20 bg-black/70 py-4 font-semibold`;
  const cell = `${edges} border-white/15 bg-zinc-900/75 group-hover:bg-zinc-800/80 motion-safe:transition-colors`;
  const rowLink =
    'focus-visible:outline-brand-400 inline-flex h-8 items-center gap-1 border border-white/20 px-3 text-xs font-semibold whitespace-nowrap text-white hover:border-white/40 hover:bg-white/10 focus-visible:outline-2';

  return (
    <div className="py-1 text-white sm:py-2">
      <DietPlansHeader locale={locale} canCreate={members.length > 0} />

      {plans.length === 0 ? (
        <section className="border border-white/15 bg-zinc-900/75 px-6 py-14 text-center">
          <h3 className="font-heading text-xl font-semibold tracking-[0.02em] uppercase">
            No Diet Plans Yet
          </h3>
          <p className="mt-1 text-sm text-white/70">
            {members.length > 0
              ? 'Create the first nutrition plan for one of your assigned members.'
              : 'Diet plans can be created once members are assigned to you.'}
          </p>
          {members.length > 0 && (
            <Link href={dietPlansPath(locale, '/new')} className={`${primaryButton} mt-5`}>
              <PlusIcon className="size-4" />
              Create Diet Plan
            </Link>
          )}
        </section>
      ) : (
        <>
          <div className="mb-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_12rem_14rem]">
            <div className="relative">
              <label htmlFor={searchId} className="sr-only">
                Search by diet plan or member name
              </label>
              <SearchIcon
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/50"
              />
              <input
                id={searchId}
                type="search"
                value={query.search}
                onChange={(event) => set('search', event.target.value)}
                placeholder="Search diet plan or member name"
                autoComplete="off"
                className={`${field} w-full pr-3 pl-9`}
              />
            </div>
            <select
              aria-label="Filter by status"
              value={query.status}
              onChange={(event) => set('status', event.target.value as DietPlansQuery['status'])}
              className={`${field} px-3`}
            >
              <option value="all" className="bg-zinc-900">
                All statuses
              </option>
              {(['ACTIVE', 'DRAFT', 'ARCHIVED'] as DietPlanStatus[])
                .filter((status) => statusCount(status) > 0)
                .map((status) => (
                  <option key={status} value={status} className="bg-zinc-900">
                    {DIET_PLAN_STATUS_LABELS[status]} ({statusCount(status)})
                  </option>
                ))}
            </select>
            <select
              aria-label="Filter by member"
              value={query.memberId}
              onChange={(event) => set('memberId', event.target.value)}
              className={`${field} px-3`}
            >
              <option value="all" className="bg-zinc-900">
                All members
              </option>
              {membersWithPlans.map((member) => (
                <option key={member.id} value={member.id} className="bg-zinc-900">
                  {member.fullName}
                </option>
              ))}
            </select>
          </div>

          <p className="mb-3 text-sm font-semibold text-white" aria-live="polite">
            {filtered ? (
              <>
                Showing {visible.length} of {plans.length} diet plans
              </>
            ) : (
              <>
                All Diet Plans <span className="text-white/60">({plans.length})</span>
              </>
            )}
          </p>

          {visible.length === 0 ? (
            <section className="border border-white/15 bg-zinc-900/75 px-6 py-12 text-center">
              <p className="text-sm font-semibold">
                No diet plans match your search or filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery(DEFAULT_DIET_PLANS_QUERY);
                  setPage(1);
                }}
                className={`${quietButton} mt-4`}
              >
                <CloseIcon className="size-4" />
                Clear search and filters
              </button>
            </section>
          ) : (
            <>
              <table className="hidden w-full border-separate border-spacing-y-2 text-left md:table">
                <thead>
                  <tr className="text-xs font-semibold tracking-[0.08em] text-white/75 uppercase">
                    <th scope="col" className={`${head} px-3.5`}>
                      Plan
                    </th>
                    <th scope="col" className={`${head} px-2.5`}>
                      Member
                    </th>
                    <th scope="col" className={`${head} hidden px-2.5 lg:table-cell`}>
                      Duration
                    </th>
                    <th scope="col" className={`${head} px-2.5`}>
                      Created
                    </th>
                    <th scope="col" className={`${head} px-2.5`}>
                      Status
                    </th>
                    <th scope="col" className={`${head} px-3.5 text-right`}>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((plan) => (
                    <tr key={plan.id} className="group">
                      <td className={`${cell} px-3.5 py-3`}>
                        <Link
                          href={dietPlansPath(locale, `/${plan.id}`)}
                          className="focus-visible:outline-brand-400 hover:text-brand-300 text-sm font-semibold text-white focus-visible:outline-2"
                        >
                          {plan.title}
                        </Link>
                        <p className="mt-0.5 text-xs text-white/55">
                          {plan.goal}
                          {plan.dailyCalorieTarget !== null
                            ? ` · ${plan.dailyCalorieTarget} kcal/day target`
                            : ''}
                        </p>
                      </td>
                      <td className={`${cell} px-2.5 py-3 text-sm text-white/85`}>
                        {plan.memberName}
                      </td>
                      <td
                        className={`${cell} hidden px-2.5 py-3 text-sm whitespace-nowrap text-white/85 lg:table-cell`}
                      >
                        <span>{formatDurationWeeks(plan.durationWeeks)}</span>
                        <span className="block text-xs text-white/55">
                          {dietScheduleDays(plan)}{' '}
                          {dietScheduleDays(plan) === 1 ? 'day' : 'days'} · {plan.meals.length}{' '}
                          {plan.meals.length === 1 ? 'meal' : 'meals'}
                        </span>
                      </td>
                      <td className={`${cell} px-2.5 py-3 text-sm whitespace-nowrap text-white/85`}>
                        {formatDietPlanDate(plan.createdAt)}
                      </td>
                      <td className={`${cell} px-2.5 py-3`}>
                        <DietPlanStatusBadge status={plan.status} />
                      </td>
                      <td className={`${cell} px-3.5 py-3`}>
                        <div className="flex justify-end gap-2">
                          {plan.status !== 'ARCHIVED' && (
                            <Link
                              href={dietPlansPath(locale, `/${plan.id}/edit`)}
                              className={rowLink}
                              aria-label={`Edit ${plan.title}`}
                            >
                              Edit
                            </Link>
                          )}
                          <Link
                            href={dietPlansPath(locale, `/${plan.id}`)}
                            className={rowLink}
                            aria-label={`View ${plan.title}`}
                          >
                            View
                            <ChevronRightIcon className="size-3.5" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <ul className="space-y-2 md:hidden">
                {shown.map((plan) => (
                  <li key={plan.id}>
                    <Link
                      href={dietPlansPath(locale, `/${plan.id}`)}
                      className="focus-visible:outline-brand-400 flex items-center gap-3 border border-white/15 bg-zinc-900/75 px-3.5 py-3 hover:bg-zinc-800/80 focus-visible:outline-2"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-white">{plan.title}</span>
                        <span className="mt-0.5 block truncate text-xs text-white/60">
                          {plan.memberName} · {plan.goal}
                        </span>
                        <span className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/60">
                          <DietPlanStatusBadge status={plan.status} />
                          {plan.durationWeeks !== null && (
                            <span>{formatDurationWeeks(plan.durationWeeks)}</span>
                          )}
                          <span>{formatDietPlanDate(plan.createdAt)}</span>
                        </span>
                      </span>
                      <ChevronRightIcon className="size-4 shrink-0 text-white/50" />
                    </Link>
                  </li>
                ))}
              </ul>

              {pages > 1 && (
                <nav
                  aria-label="Diet plan pages"
                  className="mt-4 flex items-center justify-between gap-3 text-sm text-white/70"
                >
                  <span>
                    Page {current} of {pages}
                  </span>
                  <span className="flex gap-2">
                    <button
                      type="button"
                      disabled={current === 1}
                      onClick={() => setPage(current - 1)}
                      className={`${quietButton} disabled:opacity-40`}
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={current === pages}
                      onClick={() => setPage(current + 1)}
                      className={`${quietButton} disabled:opacity-40`}
                    >
                      Next
                    </button>
                  </span>
                </nav>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
