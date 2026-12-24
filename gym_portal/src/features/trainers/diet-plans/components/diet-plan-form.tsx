'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useId, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { CloseIcon, PlusIcon, SparklesIcon } from '@/shared/ui/icons';
import { field, quietButton } from '../../members/components/styles';
import { saveDietPlanAction } from '../actions';
import {
  DIET_LIMITS,
  hasDietErrors,
  validateDietPlanInput,
} from '../lib/diet-plan-rules';
import type {
  DietMealType,
  DietPlan,
  DietPlanFieldErrors,
  DietPlanInput,
  DietPlanMemberOption,
} from '../types/diet-plans.types';
import { DIET_MEAL_TYPE_LABELS, primaryButton } from './diet-plan-status';

type MealRow = {
  key: string;
  day: number;
  mealType: DietMealType;
  foodItems: string;
  portion: string;
  calories: string;
  protein: string;
  carbs: string;
  fat: string;
  description: string;
};

let keySeq = 0;
const newKey = () => `meal-row-${++keySeq}`;

const emptyRow = (day: number): MealRow => ({
  key: newKey(),
  day,
  mealType: 'BREAKFAST',
  foodItems: '',
  portion: '',
  calories: '',
  protein: '',
  carbs: '',
  fat: '',
  description: '',
});

const toRows = (plan: Pick<DietPlan, 'meals'> | null): MealRow[] =>
  plan
    ? plan.meals.map((meal) => ({
        key: newKey(),
        day: meal.day,
        mealType: meal.mealType,
        foodItems: meal.foodItems,
        portion: meal.portion,
        calories: meal.calories === null ? '' : String(meal.calories),
        protein: meal.proteinGrams === null ? '' : String(meal.proteinGrams),
        carbs: meal.carbsGrams === null ? '' : String(meal.carbsGrams),
        fat: meal.fatGrams === null ? '' : String(meal.fatGrams),
        description: meal.description ?? '',
      }))
    : [emptyRow(1)];

const optionalInt = (raw: string) => (raw.trim() === '' ? null : Number(raw));

const toInput = (
  memberId: string,
  title: string,
  goal: string,
  durationWeeks: string,
  dailyCalorieTarget: string,
  notes: string,
  rows: MealRow[]
): DietPlanInput => ({
  memberId,
  title,
  goal,
  durationWeeks: optionalInt(durationWeeks),
  dailyCalorieTarget: optionalInt(dailyCalorieTarget),
  notes: notes.trim() ? notes : null,
  meals: rows.map((row) => ({
    day: row.day,
    mealType: row.mealType,
    foodItems: row.foodItems,
    portion: row.portion,
    calories: optionalInt(row.calories),
    proteinGrams: optionalInt(row.protein),
    carbsGrams: optionalInt(row.carbs),
    fatGrams: optionalInt(row.fat),
    description: row.description.trim() ? row.description : null,
  })),
});

const label = 'mb-1.5 block text-[11px] font-semibold tracking-[0.08em] text-white/60 uppercase';
const digitsOnly = (value: string) => value.replace(/[^0-9]/g, '');

/**
 * Create or edit a manual diet plan organized into Plan Overview & Assignment and Daily Meal
 * Schedules. AI diet plan generation stays separate on its Coming Soon destination.
 */
export function DietPlanForm({
  locale,
  members,
  plan,
  defaultMemberId,
}: {
  locale: Locale;
  members: DietPlanMemberOption[];
  plan: DietPlan | null;
  defaultMemberId?: string | null;
}) {
  const id = useId();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const [memberId, setMemberId] = useState(
    plan?.memberId ?? (members.some((m) => m.id === defaultMemberId) ? defaultMemberId! : '')
  );
  const [title, setTitle] = useState(plan?.title ?? '');
  const [goal, setGoal] = useState(plan?.goal ?? '');
  const [durationWeeks, setDurationWeeks] = useState(
    plan?.durationWeeks !== null && plan?.durationWeeks !== undefined
      ? String(plan.durationWeeks)
      : ''
  );
  const [dailyCalorieTarget, setDailyCalorieTarget] = useState(
    plan?.dailyCalorieTarget !== null && plan?.dailyCalorieTarget !== undefined
      ? String(plan.dailyCalorieTarget)
      : ''
  );
  const [notes, setNotes] = useState(plan?.notes ?? '');
  const [rows, setRows] = useState<MealRow[]>(() => toRows(plan));
  const [errors, setErrors] = useState<DietPlanFieldErrors | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const days = [...new Set(rows.map((r) => r.day))].sort((a, b) => a - b);
  const update = (key: string, patch: Partial<MealRow>) =>
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  const remove = (key: string) => setRows((current) => current.filter((row) => row.key !== key));
  const nextDay = [1, 2, 3, 4, 5, 6, 7].find((d) => !days.includes(d));
  const base = `/${locale}/trainer/diet-plans`;
  const cancelHref = plan ? `${base}/${plan.id}` : base;

  const submit = (activate: boolean) => {
    const input = toInput(
      memberId,
      title,
      goal,
      durationWeeks,
      dailyCalorieTarget,
      notes,
      rows
    );
    const found = validateDietPlanInput(input);
    if (hasDietErrors(found)) {
      setErrors(found);
      setMessage('Some details need attention.');
      return;
    }
    setErrors(null);
    setMessage(null);
    startTransition(async () => {
      const result = await saveDietPlanAction({ locale, planId: plan?.id, input, activate });
      if (!result.ok) {
        setErrors(result.errors ?? null);
        setMessage(result.message);
        return;
      }
      router.push(`${base}/${result.planId}`);
      router.refresh();
    });
  };

  const fieldError = (text?: string) =>
    text ? <p className="mt-1.5 text-sm text-rose-200">{text}</p> : null;

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit(false);
      }}
      className="py-1 text-white sm:py-2"
    >
      <Link
        href={cancelHref}
        className="mb-4 inline-flex min-h-10 items-center text-sm font-semibold text-white/70 hover:text-white"
      >
        ← {plan ? 'Back to diet plan' : 'Diet Plans'}
      </Link>
      <h2 className="font-heading mb-1 text-3xl font-semibold tracking-[0.02em] uppercase sm:text-4xl">
        {plan ? 'Edit Diet Plan' : 'Create Diet Plan'}
      </h2>
      <p className="mb-6 text-sm text-white/80">
        {plan
          ? 'Changes apply to this diet plan. Members only see active plans.'
          : 'Build a nutrition plan for one of your assigned members. Save as a draft until ready.'}
      </p>

      {!plan && (
        <Link
          href={memberId ? `${base}/generate?member=${encodeURIComponent(memberId)}` : `${base}/generate`}
          className="focus-visible:outline-brand-400 border-l-brand-400 mb-5 flex items-center gap-3 border border-l-2 border-white/15 bg-black/60 px-4 py-3 hover:bg-black/75 focus-visible:outline-2"
        >
          <SparklesIcon className="text-brand-400 size-4 shrink-0" />
          <span className="min-w-0 flex-1 text-sm">
            <span className="font-semibold">Let AI draft it</span>
            <span className="block text-xs text-white/60 sm:inline sm:before:content-['_·_']">
              From the member’s fitness profile, dietary notes and your nutrition preferences.
            </span>
          </span>
          <span className="text-brand-400 text-xs font-semibold">Generate with AI →</span>
        </Link>
      )}

      {message && (
        <p
          role="alert"
          className="mb-5 border-l-4 border-rose-400 bg-rose-400/10 px-4 py-3 text-sm"
        >
          {message}
        </p>
      )}

      <section
        aria-labelledby={`${id}-overview-heading`}
        className="mb-6 border border-white/15 bg-zinc-900/75 p-5"
      >
        <h3
          id={`${id}-overview-heading`}
          className="text-brand-400 mb-4 text-xs font-bold tracking-[0.14em] uppercase"
        >
          Plan Overview &amp; Assignment
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor={`${id}-member`} className={label}>
              Assigned member
            </label>
            <select
              id={`${id}-member`}
              value={memberId}
              onChange={(event) => setMemberId(event.target.value)}
              aria-invalid={errors?.memberId ? true : undefined}
              className={`${field} w-full px-3 aria-[invalid=true]:border-rose-400 sm:w-1/2`}
            >
              <option value="" className="bg-zinc-900">
                Choose an assigned member
              </option>
              {members.map((member) => (
                <option key={member.id} value={member.id} className="bg-zinc-900">
                  {member.fullName}
                </option>
              ))}
            </select>
            {fieldError(errors?.memberId)}
          </div>

          <div>
            <label htmlFor={`${id}-title`} className={label}>
              Plan name
            </label>
            <input
              id={`${id}-title`}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={DIET_LIMITS.title}
              placeholder="e.g. High-Protein Strength Support"
              aria-invalid={errors?.title ? true : undefined}
              className={`${field} w-full px-3 aria-[invalid=true]:border-rose-400`}
            />
            {fieldError(errors?.title)}
          </div>

          <div>
            <label htmlFor={`${id}-goal`} className={label}>
              Nutrition goal
            </label>
            <input
              id={`${id}-goal`}
              value={goal}
              onChange={(event) => setGoal(event.target.value)}
              maxLength={DIET_LIMITS.goal}
              placeholder="e.g. Gain lean muscle mass"
              aria-invalid={errors?.goal ? true : undefined}
              className={`${field} w-full px-3 aria-[invalid=true]:border-rose-400`}
            />
            {fieldError(errors?.goal)}
          </div>

          <div>
            <label htmlFor={`${id}-duration`} className={label}>
              Duration (weeks, optional)
            </label>
            <input
              id={`${id}-duration`}
              inputMode="numeric"
              value={durationWeeks}
              onChange={(event) => setDurationWeeks(digitsOnly(event.target.value))}
              placeholder="e.g. 8"
              aria-invalid={errors?.durationWeeks ? true : undefined}
              className={`${field} w-full px-3 aria-[invalid=true]:border-rose-400`}
            />
            {fieldError(errors?.durationWeeks)}
          </div>

          <div>
            <label htmlFor={`${id}-calories`} className={label}>
              Daily calorie target (kcal, optional)
            </label>
            <input
              id={`${id}-calories`}
              inputMode="numeric"
              value={dailyCalorieTarget}
              onChange={(event) => setDailyCalorieTarget(digitsOnly(event.target.value))}
              placeholder="e.g. 2200"
              aria-invalid={errors?.dailyCalorieTarget ? true : undefined}
              className={`${field} w-full px-3 aria-[invalid=true]:border-rose-400`}
            />
            {fieldError(errors?.dailyCalorieTarget)}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor={`${id}-notes`} className={label}>
              General plan notes (optional)
            </label>
            <input
              id={`${id}-notes`}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              maxLength={DIET_LIMITS.notes}
              placeholder="Hydration reminders, meal timing guidance, etc."
              aria-invalid={errors?.notes ? true : undefined}
              className={`${field} w-full px-3 aria-[invalid=true]:border-rose-400`}
            />
            {fieldError(errors?.notes)}
          </div>
        </div>
      </section>

      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold">
          Daily Meal Schedule <span className="text-white/60">({rows.length})</span>
        </h3>
        {nextDay && (
          <button
            type="button"
            onClick={() => setRows((r) => [...r, emptyRow(nextDay)])}
            className={quietButton}
          >
            <PlusIcon className="size-4" />
            Add day {nextDay}
          </button>
        )}
      </div>
      {fieldError(errors?.meals)}

      <div className="grid gap-4">
        {days.map((day) => (
          <section
            key={day}
            aria-label={`Day ${day}`}
            className="border border-white/15 bg-zinc-900/75"
          >
            <div className="flex items-center justify-between border-b border-white/10 bg-black/60 px-4 py-2.5">
              <h4 className="text-brand-400 text-xs font-bold tracking-[0.14em] uppercase">
                Day {day}
              </h4>
              <button
                type="button"
                onClick={() => setRows((r) => [...r, emptyRow(day)])}
                className="text-brand-400 hover:text-brand-300 inline-flex min-h-9 items-center gap-1 text-xs font-semibold"
              >
                <PlusIcon className="size-3.5" />
                Add meal
              </button>
            </div>
            <ul className="divide-y divide-white/10">
              {rows.map((row, index) =>
                row.day !== day ? null : (
                  <li key={row.key} className="space-y-2 px-4 py-3.5">
                    <div className="grid gap-2 sm:grid-cols-[8.5rem_minmax(0,1.5fr)_minmax(0,1fr)_2.5rem] sm:items-start">
                      <select
                        aria-label={`Day ${day} meal ${index + 1} slot`}
                        value={row.mealType}
                        onChange={(e) =>
                          update(row.key, { mealType: e.target.value as DietMealType })
                        }
                        className={`${field} w-full px-3`}
                      >
                        {(['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK'] as DietMealType[]).map(
                          (slot) => (
                            <option key={slot} value={slot} className="bg-zinc-900">
                              {DIET_MEAL_TYPE_LABELS[slot]}
                            </option>
                          )
                        )}
                      </select>
                      <input
                        aria-label={`Day ${day} meal ${index + 1} food items`}
                        value={row.foodItems}
                        onChange={(e) => update(row.key, { foodItems: e.target.value })}
                        maxLength={DIET_LIMITS.foodItems}
                        placeholder="Food items (e.g. Grilled chicken & brown rice)"
                        className={`${field} w-full px-3`}
                      />
                      <input
                        aria-label={`Day ${day} meal ${index + 1} portion`}
                        value={row.portion}
                        onChange={(e) => update(row.key, { portion: e.target.value })}
                        maxLength={DIET_LIMITS.portion}
                        placeholder="Portion / quantity (e.g. 180 g, 1 cup)"
                        className={`${field} w-full px-3`}
                      />
                      <button
                        type="button"
                        onClick={() => remove(row.key)}
                        aria-label={`Remove ${row.foodItems || 'meal'}`}
                        className="focus-visible:outline-brand-400 grid size-10 place-items-center border border-white/15 text-white/70 hover:bg-white/10 hover:text-white focus-visible:outline-2"
                      >
                        <CloseIcon className="size-4" />
                      </button>
                    </div>

                    <div className="grid gap-2 sm:grid-cols-[6rem_5.5rem_5.5rem_5.5rem_minmax(0,1fr)]">
                      <input
                        aria-label="Calories (optional)"
                        inputMode="numeric"
                        value={row.calories}
                        onChange={(e) => update(row.key, { calories: digitsOnly(e.target.value) })}
                        placeholder="kcal"
                        className={`${field} w-full px-3`}
                      />
                      <input
                        aria-label="Protein in grams (optional)"
                        inputMode="numeric"
                        value={row.protein}
                        onChange={(e) => update(row.key, { protein: digitsOnly(e.target.value) })}
                        placeholder="P (g)"
                        className={`${field} w-full px-3`}
                      />
                      <input
                        aria-label="Carbs in grams (optional)"
                        inputMode="numeric"
                        value={row.carbs}
                        onChange={(e) => update(row.key, { carbs: digitsOnly(e.target.value) })}
                        placeholder="C (g)"
                        className={`${field} w-full px-3`}
                      />
                      <input
                        aria-label="Fat in grams (optional)"
                        inputMode="numeric"
                        value={row.fat}
                        onChange={(e) => update(row.key, { fat: digitsOnly(e.target.value) })}
                        placeholder="F (g)"
                        className={`${field} w-full px-3`}
                      />
                      <input
                        aria-label="Meal description (optional)"
                        value={row.description}
                        onChange={(e) => update(row.key, { description: e.target.value })}
                        maxLength={DIET_LIMITS.description}
                        placeholder="Meal description / preparation notes (optional)"
                        className={`${field} w-full px-3`}
                      />
                    </div>

                    {errors?.rows?.[index] && (
                      <p className="text-sm text-rose-200">{errors.rows[index]}</p>
                    )}
                  </li>
                )
              )}
            </ul>
          </section>
        ))}

        {rows.length === 0 && (
          <p className="border border-dashed border-white/20 px-4 py-8 text-center text-sm text-white/60">
            No meals yet. Add a day to start building the nutrition schedule.
          </p>
        )}
      </div>

      <p className="mt-2 text-xs text-white/50">
        Calories (kcal) and macronutrients (Protein, Carbs, Fat in grams) are optional and entered
        directly by the trainer.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-white/10 pt-5">
        <Link href={cancelHref} className={quietButton}>
          Cancel
        </Link>
        {plan ? (
          <>
            <button
              type="submit"
              disabled={pending}
              className={plan.status === 'DRAFT' ? quietButton : primaryButton}
            >
              {pending ? 'Saving…' : 'Save changes'}
            </button>
            {plan.status === 'DRAFT' && (
              <button
                type="button"
                disabled={pending}
                onClick={() => submit(true)}
                className={primaryButton}
              >
                Save and activate
              </button>
            )}
          </>
        ) : (
          <>
            <button type="submit" disabled={pending} className={quietButton}>
              {pending ? 'Saving…' : 'Save as draft'}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => submit(true)}
              className={primaryButton}
            >
              Save and activate
            </button>
          </>
        )}
      </div>
    </form>
  );
}
