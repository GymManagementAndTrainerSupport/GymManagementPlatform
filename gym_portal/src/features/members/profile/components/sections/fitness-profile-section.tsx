'use client';

import { useEffect, useId, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { portalField } from '@/shared/layout/portal/portal-styles';
import { PencilIcon } from '@/shared/ui/icons';
import { TagListEditor } from '@/shared/ui/profile/tag-list-editor';
import { saveMemberFitnessProfileAction } from '../../actions';
import {
  EXPERIENCE_LEVEL_LABELS,
  MEMBER_PROFILE_LIMITS,
  SUGGESTED_FITNESS_GOALS,
  SUGGESTED_FOOD_PREFERENCES,
  validateMemberFitnessProfile,
} from '../../lib/member-profile-rules';
import type {
  FitnessExperienceLevel,
  MemberFitnessProfileFieldErrors,
  MemberProfileRecord,
} from '../../types/member-profile.types';

const labelCls = 'mb-1.5 block text-[11px] font-semibold tracking-[0.06em] text-white/55 uppercase';
const EXPERIENCE_LEVELS: FitnessExperienceLevel[] = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'];

export function MemberFitnessProfileSection({
  locale,
  profile,
  onSaved,
  onDirtyChange,
}: {
  locale: Locale;
  profile: MemberProfileRecord;
  onSaved: (updated: MemberProfileRecord, notice: string) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const id = useId();
  const [editing, setEditing] = useState(false);

  const initialDays =
    profile.fitness.availableDaysPerWeek !== null
      ? String(profile.fitness.availableDaysPerWeek)
      : '';

  const [fitnessGoal, setFitnessGoal] = useState(profile.fitness.fitnessGoal);
  const [experienceLevel, setExperienceLevel] = useState<FitnessExperienceLevel>(
    profile.fitness.experienceLevel
  );
  const [availableDaysPerWeek, setAvailableDaysPerWeek] = useState(initialDays);
  const [foodPreferences, setFoodPreferences] = useState<string[]>(
    profile.fitness.foodPreferences
  );
  const [healthAndInjuryNotes, setHealthAndInjuryNotes] = useState(
    profile.fitness.healthAndInjuryNotes
  );
  const [errors, setErrors] = useState<MemberFitnessProfileFieldErrors | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const dirty =
    editing &&
    (fitnessGoal !== profile.fitness.fitnessGoal ||
      experienceLevel !== profile.fitness.experienceLevel ||
      availableDaysPerWeek !== initialDays ||
      JSON.stringify(foodPreferences) !== JSON.stringify(profile.fitness.foodPreferences) ||
      healthAndInjuryNotes !== profile.fitness.healthAndInjuryNotes);

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);

  const startEditing = () => {
    setFitnessGoal(profile.fitness.fitnessGoal);
    setExperienceLevel(profile.fitness.experienceLevel);
    setAvailableDaysPerWeek(initialDays);
    setFoodPreferences(profile.fitness.foodPreferences);
    setHealthAndInjuryNotes(profile.fitness.healthAndInjuryNotes);
    setErrors(null);
    setMessage(null);
    setEditing(true);
  };

  const cancelEditing = () => {
    setFitnessGoal(profile.fitness.fitnessGoal);
    setExperienceLevel(profile.fitness.experienceLevel);
    setAvailableDaysPerWeek(initialDays);
    setFoodPreferences(profile.fitness.foodPreferences);
    setHealthAndInjuryNotes(profile.fitness.healthAndInjuryNotes);
    setErrors(null);
    setMessage(null);
    setEditing(false);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const input = {
      fitnessGoal,
      experienceLevel,
      availableDaysPerWeek,
      foodPreferences,
      healthAndInjuryNotes,
    };
    const found = validateMemberFitnessProfile(input);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      setMessage('Please check the highlighted fitness profile fields.');
      return;
    }
    setErrors(null);
    setMessage(null);

    startTransition(async () => {
      const result = await saveMemberFitnessProfileAction({ locale, input });
      if (!result.ok) {
        setErrors(result.errors ?? null);
        setMessage(result.message);
        return;
      }
      setEditing(false);
      onDirtyChange(false);
      onSaved(result.profile, 'Fitness profile saved.');
    });
  };

  if (!editing) {
    return (
      <div className="relative space-y-5">
        <button
          type="button"
          onClick={startEditing}
          aria-label="Edit fitness profile"
          title="Edit"
          className="focus-visible:outline-brand-400 absolute top-0 right-0 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-white/60 hover:bg-white/[0.06] hover:text-white focus-visible:outline-2"
        >
          <PencilIcon className="size-3.5" />
          <span>Edit</span>
        </button>

        <dl className="space-y-4 pr-14">
          <div>
            <dd className="text-sm font-medium text-white">
              {profile.fitness.fitnessGoal || <span className="text-white/40">Not set</span>}
            </dd>
            <dt className="mt-0.5 text-xs text-white/50">Fitness goal</dt>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <dd className="text-sm font-medium text-white">
                {EXPERIENCE_LEVEL_LABELS[profile.fitness.experienceLevel]}
              </dd>
              <dt className="mt-0.5 text-xs text-white/50">Experience level</dt>
            </div>
            <div>
              <dd className="text-sm text-white">
                {profile.fitness.availableDaysPerWeek !== null ? (
                  `${profile.fitness.availableDaysPerWeek} days / week`
                ) : (
                  <span className="text-white/40">Not set</span>
                )}
              </dd>
              <dt className="mt-0.5 text-xs text-white/50">Training availability</dt>
            </div>
          </div>

          <div>
            <dd className="flex flex-wrap gap-1.5">
              {profile.fitness.foodPreferences.length > 0 ? (
                profile.fitness.foodPreferences.map((pref) => (
                  <span
                    key={pref}
                    className="bg-brand-400/15 text-brand-200 rounded-full px-2.5 py-1 text-xs font-medium"
                  >
                    {pref}
                  </span>
                ))
              ) : (
                <span className="text-sm text-white/40">None listed</span>
              )}
            </dd>
            <dt className="mt-1.5 text-xs text-white/50">Food preferences &amp; restrictions</dt>
          </div>

          <div>
            <dd className="text-sm leading-relaxed text-white/90">
              {profile.fitness.healthAndInjuryNotes || (
                <span className="text-white/40">No injuries or limitations recorded</span>
              )}
            </dd>
            <dt className="mt-0.5 text-xs text-white/50">Health &amp; injury notes</dt>
          </div>

          {profile.fitness.trainerConstraints && (
            <div className="border-t border-white/10 pt-3">
              <dd className="text-sm text-amber-200">{profile.fitness.trainerConstraints}</dd>
              <dt className="mt-0.5 text-xs text-white/50">
                Trainer safety constraint
                {profile.fitness.assignedTrainerName
                  ? ` · set by ${profile.fitness.assignedTrainerName}`
                  : ''}
              </dt>
            </div>
          )}
        </dl>

        <p className="border-t border-white/10 pt-3 text-[11px] leading-relaxed text-white/45">
          Health and injury details are private to you, your assigned trainer, and gym managers.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {message && (
        <p role="alert" className="rounded-md bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
          {message}
        </p>
      )}

      <div>
        <label htmlFor={`${id}-goal`} className={labelCls}>
          Fitness Goal
        </label>
        <input
          id={`${id}-goal`}
          type="text"
          maxLength={MEMBER_PROFILE_LIMITS.goalMax}
          value={fitnessGoal}
          onChange={(e) => setFitnessGoal(e.target.value)}
          placeholder="e.g. Build strength & improve endurance"
          className={`${portalField} w-full rounded-md px-3`}
        />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {SUGGESTED_FITNESS_GOALS.map((goal) => (
            <button
              key={goal}
              type="button"
              onClick={() => setFitnessGoal(goal)}
              className="rounded-full bg-white/[0.04] px-2.5 py-0.5 text-[11px] text-white/65 hover:bg-white/10 hover:text-white"
            >
              {goal}
            </button>
          ))}
        </div>
        {errors?.fitnessGoal && (
          <p className="mt-1 text-xs text-rose-300">{errors.fitnessGoal}</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={`${id}-exp`} className={labelCls}>
            Experience Level
          </label>
          <select
            id={`${id}-exp`}
            value={experienceLevel}
            onChange={(e) => setExperienceLevel(e.target.value as FitnessExperienceLevel)}
            className={`${portalField} w-full rounded-md px-2.5 text-xs`}
          >
            {EXPERIENCE_LEVELS.map((lvl) => (
              <option key={lvl} value={lvl} className="bg-zinc-950 text-white">
                {EXPERIENCE_LEVEL_LABELS[lvl]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={`${id}-days`} className={labelCls}>
            Days / Week
          </label>
          <input
            id={`${id}-days`}
            type="number"
            min={1}
            max={7}
            value={availableDaysPerWeek}
            onChange={(e) => setAvailableDaysPerWeek(e.target.value)}
            placeholder="e.g. 4"
            className={`${portalField} w-full rounded-md px-3 text-xs`}
          />
          {errors?.availableDaysPerWeek && (
            <p className="mt-1 text-xs text-rose-300">{errors.availableDaysPerWeek}</p>
          )}
        </div>
      </div>

      <TagListEditor
        id={`${id}-food`}
        label="Food Preferences & Restrictions"
        values={foodPreferences}
        placeholder="e.g. High protein"
        suggestions={SUGGESTED_FOOD_PREFERENCES}
        onChange={setFoodPreferences}
      />

      <div>
        <label htmlFor={`${id}-health`} className={labelCls}>
          Health &amp; Injury Information
        </label>
        <textarea
          id={`${id}-health`}
          rows={3}
          maxLength={MEMBER_PROFILE_LIMITS.healthNotesMax}
          value={healthAndInjuryNotes}
          onChange={(e) => setHealthAndInjuryNotes(e.target.value)}
          placeholder="Describe any injuries, joint discomfort, or physical limitations..."
          className={`${portalField} min-h-20 w-full rounded-md p-3 text-xs leading-relaxed`}
        />
        <p className="mt-1 text-right text-[11px] text-white/40">
          {healthAndInjuryNotes.length}/{MEMBER_PROFILE_LIMITS.healthNotesMax}
        </p>
        {errors?.healthAndInjuryNotes && (
          <p className="mt-1 text-xs text-rose-300">{errors.healthAndInjuryNotes}</p>
        )}
      </div>

      <div className="flex items-center justify-end gap-2 pt-2">
        <button
          type="button"
          disabled={pending}
          onClick={cancelEditing}
          className="inline-flex h-9 items-center rounded-md px-3.5 text-xs font-semibold text-white/75 hover:bg-white/[0.06] hover:text-white"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={pending}
          className="bg-brand-400 hover:bg-brand-300 focus-visible:outline-brand-400 inline-flex h-9 items-center justify-center rounded-md px-4 text-xs font-semibold text-black focus-visible:outline-2 disabled:opacity-50"
        >
          {pending ? 'Saving…' : 'Save'}
        </button>
      </div>
    </form>
  );
}
