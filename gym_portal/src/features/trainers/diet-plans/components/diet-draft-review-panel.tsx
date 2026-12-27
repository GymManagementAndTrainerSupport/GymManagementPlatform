'use client';

import { useRouter } from 'next/navigation';
import { useId, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { CloseIcon, PlusIcon, SparklesIcon } from '@/shared/ui/icons';
import { field, quietButton } from '../../members/components/styles';
import { saveDietPlanAction } from '../actions';
import { DIET_LIMITS, hasDietErrors, validateDietPlanInput } from '../lib/diet-plan-rules';
import type { GeneratedDietDraft } from '../types/ai-diet-generator.types';
import type { DietMealType, DietPlanFieldErrors, DietPlanInput } from '../types/diet-plans.types';
import { DIET_MEAL_TYPE_LABELS, primaryButton } from './diet-plan-status';

type DraftRow = {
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

let seq = 0;
const nextKey = () => `ai-meal-${++seq}`;
const emptyRow = (day: number): DraftRow => ({
  key: nextKey(),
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

const digitsOnly = (value: string) => value.replace(/[^0-9]/g, '');
const optionalInt = (raw: string) => (raw.trim() === '' ? null : Number(raw));
const label = 'mb-1.5 block text-[11px] font-semibold tracking-[0.08em] text-white/60 uppercase';

/**
 * Editable review panel for a live GeneratedDietDraft. Clearly separates an unsaved AI draft
 * from persisted plans and requires explicit trainer confirmation before saving or assigning.
 */
export function DietDraftReviewPanel({
  locale,
  draft,
  onDiscard,
}: {
  locale: Locale;
  draft: GeneratedDietDraft;
  onDiscard: () => void;
}) {
  const id = useId();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const [title, setTitle] = useState(draft.title);
  const [goal, setGoal] = useState(draft.goal);
  const [durationWeeks, setDurationWeeks] = useState(
    draft.durationWeeks !== null ? String(draft.durationWeeks) : ''
  );
  const [dailyCalorieTarget, setDailyCalorieTarget] = useState(
    draft.dailyCalorieTarget !== null ? String(draft.dailyCalorieTarget) : ''
  );
  const [notes, setNotes] = useState(draft.notes ?? '');
  const [rows, setRows] = useState<DraftRow[]>(() =>
    draft.meals.map((meal) => ({
      key: nextKey(),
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
  );
  const [errors, setErrors] = useState<DietPlanFieldErrors | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const days = [...new Set(rows.map((r) => r.day))].sort((a, b) => a - b);
  const nextDay = [1, 2, 3, 4, 5, 6, 7].find((d) => !days.includes(d));
  const update = (key: string, patch: Partial<DraftRow>) =>
    setRows((cur) => cur.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const remove = (key: string) => setRows((cur) => cur.filter((r) => r.key !== key));

  const save = (activate: boolean) => {
    const input: DietPlanInput = {
      memberId: draft.memberId,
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
    };
    const found = validateDietPlanInput(input);
    if (hasDietErrors(found)) {
      setErrors(found);
      setMessage('Some draft fields need attention before saving.');
      return;
    }
    setErrors(null);
    setMessage(null);
    startTransition(async () => {
      const result = await saveDietPlanAction({ locale, input, activate });
      if (!result.ok) {
        setErrors(result.errors ?? null);
        setMessage(result.message);
        return;
      }
      router.push(`/${locale}/trainer/diet-plans/${result.planId}`);
      router.refresh();
    });
  };

  return (
    <section
      aria-labelledby={`${id}-draft-heading`}
      className="border-t-brand-400 border border-t-2 border-white/20 bg-zinc-900/80 p-5"
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 border border-amber-300/40 bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-bold tracking-[0.1em] text-amber-200 uppercase">
            <SparklesIcon className="size-3" />
            Unsaved AI Draft · Not Assigned to Member
          </span>
          <h3 id={`${id}-draft-heading`} className="mt-2 text-lg font-semibold text-white">
            Review &amp; Edit Generated Draft for {draft.memberName}
          </h3>
          {draft.rationale && <p className="mt-1 text-xs text-white/70">{draft.rationale}</p>}
        </div>
        <button type="button" onClick={onDiscard} disabled={pending} className={quietButton}>
          Discard draft
        </button>
      </div>

      {message && (
        <p
          role="alert"
          className="mb-4 border-l-4 border-rose-400 bg-rose-400/10 px-4 py-3 text-sm"
        >
          {message}
        </p>
      )}

      <div className="mb-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-title`} className={label}>
            Plan title
          </label>
          <input
            id={`${id}-title`}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={DIET_LIMITS.title}
            className={`${field} w-full px-3`}
          />
          {errors?.title && <p className="mt-1 text-xs text-rose-200">{errors.title}</p>}
        </div>
        <div>
          <label htmlFor={`${id}-goal`} className={label}>
            Goal
          </label>
          <input
            id={`${id}-goal`}
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            maxLength={DIET_LIMITS.goal}
            className={`${field} w-full px-3`}
          />
          {errors?.goal && <p className="mt-1 text-xs text-rose-200">{errors.goal}</p>}
        </div>
        <div>
          <label htmlFor={`${id}-duration`} className={label}>
            Duration (weeks, optional)
          </label>
          <input
            id={`${id}-duration`}
            inputMode="numeric"
            value={durationWeeks}
            onChange={(e) => setDurationWeeks(digitsOnly(e.target.value))}
            className={`${field} w-full px-3`}
          />
          {errors?.durationWeeks && (
            <p className="mt-1 text-xs text-rose-200">{errors.durationWeeks}</p>
          )}
        </div>
        <div>
          <label htmlFor={`${id}-kcal`} className={label}>
            Daily calorie target (kcal, optional)
          </label>
          <input
            id={`${id}-kcal`}
            inputMode="numeric"
            value={dailyCalorieTarget}
            onChange={(e) => setDailyCalorieTarget(digitsOnly(e.target.value))}
            className={`${field} w-full px-3`}
          />
          {errors?.dailyCalorieTarget && (
            <p className="mt-1 text-xs text-rose-200">{errors.dailyCalorieTarget}</p>
          )}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={`${id}-notes`} className={label}>
            Notes (optional)
          </label>
          <input
            id={`${id}-notes`}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={DIET_LIMITS.notes}
            className={`${field} w-full px-3`}
          />
        </div>
      </div>

      <div className="mb-3 flex items-center justify-between">
        <h4 className="text-sm font-semibold">Meals ({rows.length})</h4>
        {nextDay && (
          <button
            type="button"
            onClick={() => setRows((cur) => [...cur, emptyRow(nextDay)])}
            className={quietButton}
          >
            <PlusIcon className="size-4" />
            Add day {nextDay}
          </button>
        )}
      </div>
      {errors?.meals && <p className="mb-2 text-xs text-rose-200">{errors.meals}</p>}

      <div className="grid gap-3">
        {days.map((day) => (
          <div key={day} className="border border-white/15 bg-black/40">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
              <span className="text-brand-400 text-xs font-bold tracking-[0.14em] uppercase">
                Day {day}
              </span>
              <button
                type="button"
                onClick={() => setRows((cur) => [...cur, emptyRow(day)])}
                className="text-brand-400 hover:text-brand-300 inline-flex items-center gap-1 text-xs font-semibold"
              >
                <PlusIcon className="size-3.5" />
                Add meal
              </button>
            </div>
            <ul className="divide-y divide-white/10">
              {rows.map((row, idx) =>
                row.day !== day ? null : (
                  <li key={row.key} className="space-y-2 p-3">
                    <div className="grid gap-2 sm:grid-cols-[8rem_minmax(0,1.4fr)_minmax(0,1fr)_2.5rem]">
                      <select
                        aria-label={`Day ${day} meal ${idx + 1} type`}
                        value={row.mealType}
                        onChange={(e) =>
                          update(row.key, { mealType: e.target.value as DietMealType })
                        }
                        className={`${field} w-full px-2.5`}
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
                        aria-label="Food items"
                        value={row.foodItems}
                        onChange={(e) => update(row.key, { foodItems: e.target.value })}
                        placeholder="Food items"
                        className={`${field} w-full px-2.5`}
                      />
                      <input
                        aria-label="Portion"
                        value={row.portion}
                        onChange={(e) => update(row.key, { portion: e.target.value })}
                        placeholder="Portion"
                        className={`${field} w-full px-2.5`}
                      />
                      <button
                        type="button"
                        onClick={() => remove(row.key)}
                        aria-label="Remove meal"
                        className="grid size-10 place-items-center border border-white/15 text-white/70 hover:bg-white/10 hover:text-white"
                      >
                        <CloseIcon className="size-4" />
                      </button>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-[5.5rem_5rem_5rem_5rem_minmax(0,1fr)]">
                      <input
                        aria-label="Calories"
                        inputMode="numeric"
                        value={row.calories}
                        onChange={(e) => update(row.key, { calories: digitsOnly(e.target.value) })}
                        placeholder="kcal"
                        className={`${field} w-full px-2.5`}
                      />
                      <input
                        aria-label="Protein grams"
                        inputMode="numeric"
                        value={row.protein}
                        onChange={(e) => update(row.key, { protein: digitsOnly(e.target.value) })}
                        placeholder="P (g)"
                        className={`${field} w-full px-2.5`}
                      />
                      <input
                        aria-label="Carbs grams"
                        inputMode="numeric"
                        value={row.carbs}
                        onChange={(e) => update(row.key, { carbs: digitsOnly(e.target.value) })}
                        placeholder="C (g)"
                        className={`${field} w-full px-2.5`}
                      />
                      <input
                        aria-label="Fat grams"
                        inputMode="numeric"
                        value={row.fat}
                        onChange={(e) => update(row.key, { fat: digitsOnly(e.target.value) })}
                        placeholder="F (g)"
                        className={`${field} w-full px-2.5`}
                      />
                      <input
                        aria-label="Meal notes"
                        value={row.description}
                        onChange={(e) => update(row.key, { description: e.target.value })}
                        placeholder="Description (optional)"
                        className={`${field} w-full px-2.5`}
                      />
                    </div>
                    {errors?.rows?.[idx] && (
                      <p className="text-xs text-rose-200">{errors.rows[idx]}</p>
                    )}
                  </li>
                )
              )}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-white/10 pt-4">
        <button
          type="button"
          disabled={pending}
          onClick={() => save(false)}
          className={quietButton}
        >
          {pending ? 'Saving…' : 'Save as Draft'}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => save(true)}
          className={primaryButton}
        >
          {pending ? 'Saving…' : 'Confirm & Assign to Member'}
        </button>
      </div>
    </section>
  );
}
