'use client';

import { useEffect, useId, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { PencilIcon } from '@/shared/ui/icons';
import { TagListEditor } from '@/shared/ui/profile/tag-list-editor';
import { field } from '../../../members/components/styles';
import { saveProfessionalInfoAction } from '../../actions';
import {
  PROFILE_LIMITS,
  SUGGESTED_SPECIALTIES,
  validateProfessionalInfo,
} from '../../lib/profile-rules';
import type {
  ProfessionalInfoFieldErrors,
  TrainerProfileRecord,
} from '../../types/trainer-profile.types';

const labelCls = 'mb-1.5 block text-[11px] font-semibold tracking-[0.06em] text-white/55 uppercase';

export function ProfessionalInfoSection({
  locale,
  profile,
  onSaved,
  onDirtyChange,
}: {
  locale: Locale;
  profile: TrainerProfileRecord;
  onSaved: (updated: TrainerProfileRecord, notice: string) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const id = useId();
  const [editing, setEditing] = useState(false);
  const [professionalTitle, setProfessionalTitle] = useState(
    profile.professional.professionalTitle
  );
  const [yearsOfExperience, setYearsOfExperience] = useState(
    profile.professional.yearsOfExperience !== null
      ? String(profile.professional.yearsOfExperience)
      : ''
  );
  const [specialties, setSpecialties] = useState<string[]>(profile.professional.specialties);
  const [certifications, setCertifications] = useState<string[]>(
    profile.professional.certifications
  );
  const [languages, setLanguages] = useState<string[]>(profile.professional.languages);
  const [bio, setBio] = useState(profile.professional.bio ?? '');
  const [errors, setErrors] = useState<ProfessionalInfoFieldErrors | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const dirty =
    editing &&
    (professionalTitle !== profile.professional.professionalTitle ||
      yearsOfExperience !==
        (profile.professional.yearsOfExperience !== null
          ? String(profile.professional.yearsOfExperience)
          : '') ||
      bio !== (profile.professional.bio ?? '') ||
      JSON.stringify(specialties) !== JSON.stringify(profile.professional.specialties) ||
      JSON.stringify(certifications) !== JSON.stringify(profile.professional.certifications) ||
      JSON.stringify(languages) !== JSON.stringify(profile.professional.languages));

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);

  const resetForm = () => {
    setProfessionalTitle(profile.professional.professionalTitle);
    setYearsOfExperience(
      profile.professional.yearsOfExperience !== null
        ? String(profile.professional.yearsOfExperience)
        : ''
    );
    setSpecialties(profile.professional.specialties);
    setCertifications(profile.professional.certifications);
    setLanguages(profile.professional.languages);
    setBio(profile.professional.bio ?? '');
    setErrors(null);
    setMessage(null);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const input = {
      professionalTitle,
      bio,
      specialties,
      certifications,
      yearsOfExperience,
      languages,
    };
    const found = validateProfessionalInfo(input);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      setMessage('Please fix the highlighted professional details.');
      return;
    }
    setErrors(null);
    setMessage(null);

    startTransition(async () => {
      const result = await saveProfessionalInfoAction({ locale, input });
      if (!result.ok) {
        setErrors(result.errors ?? null);
        setMessage(result.message);
        return;
      }
      setEditing(false);
      onDirtyChange(false);
      onSaved(result.profile, 'Professional information saved.');
    });
  };

  if (!editing) {
    const pro = profile.professional;
    return (
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            resetForm();
            setEditing(true);
          }}
          aria-label="Edit professional information"
          title="Edit"
          className="focus-visible:outline-brand-400 absolute top-0 right-0 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-white/60 hover:bg-white/[0.06] hover:text-white focus-visible:outline-2"
        >
          <PencilIcon className="size-3.5" />
          <span>Edit</span>
        </button>

        <dl className="space-y-4">
          <div className="pr-14">
            <dd className="text-sm font-medium text-white">
              {pro.professionalTitle || <span className="text-white/40">Not set</span>}
            </dd>
            <dt className="mt-0.5 text-xs text-white/50">Title</dt>
          </div>

          <div>
            <dd className="text-sm leading-relaxed text-white/95">
              {pro.bio ?? <span className="text-white/40">No biography added yet.</span>}
            </dd>
            <dt className="mt-0.5 text-xs text-white/50">Bio</dt>
          </div>

          <div>
            <dd className="flex flex-wrap gap-1.5">
              {pro.specialties.length > 0 ? (
                pro.specialties.map((s) => (
                  <span
                    key={s}
                    className="bg-brand-400/15 text-brand-300 rounded-full px-2.5 py-0.5 text-xs font-medium"
                  >
                    {s}
                  </span>
                ))
              ) : (
                <span className="text-sm text-white/40">None listed</span>
              )}
            </dd>
            <dt className="mt-1 text-xs text-white/50">Specialties</dt>
          </div>

          <div>
            <dd className="text-sm text-white/90">
              {pro.certifications.length > 0 ? (
                pro.certifications.join(' · ')
              ) : (
                <span className="text-white/40">None listed</span>
              )}
            </dd>
            <dt className="mt-0.5 text-xs text-white/50">Certifications</dt>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <dd className="text-sm text-white">
                {pro.yearsOfExperience !== null ? (
                  `${pro.yearsOfExperience} years`
                ) : (
                  <span className="text-white/40">Not set</span>
                )}
              </dd>
              <dt className="mt-0.5 text-xs text-white/50">Experience</dt>
            </div>
            <div>
              <dd className="text-sm">
                <span className={pro.isPublished ? 'text-brand-400 font-medium' : 'text-white/60'}>
                  {pro.isPublished ? 'Published' : 'Hidden'}
                </span>
              </dd>
              <dt className="mt-0.5 text-xs text-white/50">Directory visibility</dt>
            </div>
          </div>

          <div>
            <dd className="text-sm text-white/90">
              {pro.languages.length > 0 ? (
                pro.languages.join(', ')
              ) : (
                <span className="text-white/40">Not set</span>
              )}
            </dd>
            <dt className="mt-0.5 text-xs text-white/50">Languages</dt>
          </div>
        </dl>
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

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_7.5rem]">
        <div>
          <label htmlFor={`${id}-title`} className={labelCls}>
            Title
          </label>
          <input
            id={`${id}-title`}
            type="text"
            maxLength={PROFILE_LIMITS.titleMax}
            value={professionalTitle}
            onChange={(e) => setProfessionalTitle(e.target.value)}
            placeholder="Strength & Conditioning Coach"
            className={`${field} w-full rounded-md px-3`}
          />
          {errors?.professionalTitle && (
            <p className="mt-1 text-xs text-rose-300">{errors.professionalTitle}</p>
          )}
        </div>

        <div>
          <label htmlFor={`${id}-years`} className={labelCls}>
            Experience
          </label>
          <input
            id={`${id}-years`}
            type="number"
            min={0}
            max={PROFILE_LIMITS.maxYearsExperience}
            value={yearsOfExperience}
            onChange={(e) => setYearsOfExperience(e.target.value)}
            className={`${field} w-full rounded-md px-3`}
          />
          {errors?.yearsOfExperience && (
            <p className="mt-1 text-xs text-rose-300">{errors.yearsOfExperience}</p>
          )}
        </div>
      </div>

      <TagListEditor
        id={`${id}-spec`}
        label="Specialties"
        values={specialties}
        placeholder="Add specialty..."
        suggestions={SUGGESTED_SPECIALTIES}
        onChange={setSpecialties}
      />

      <TagListEditor
        id={`${id}-cert`}
        label="Certifications"
        values={certifications}
        placeholder="Add certification..."
        onChange={setCertifications}
      />

      <TagListEditor
        id={`${id}-lang`}
        label="Languages"
        values={languages}
        placeholder="Add language..."
        onChange={setLanguages}
      />

      <div>
        <label htmlFor={`${id}-bio`} className={labelCls}>
          Bio
        </label>
        <textarea
          id={`${id}-bio`}
          rows={3}
          maxLength={PROFILE_LIMITS.bioMax}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="Describe your coaching focus..."
          className="focus-visible:border-brand-400 w-full rounded-md border border-white/20 bg-black/40 p-3 text-sm text-white placeholder:text-white/45 focus-visible:outline-none"
        />
        <p className="mt-1 text-right text-[11px] text-white/45">
          {bio.trim().length}/{PROFILE_LIMITS.bioMax}
        </p>
        {errors?.bio && <p className="mt-1 text-xs text-rose-300">{errors.bio}</p>}
      </div>

      <div className="flex items-center justify-end gap-2 pt-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            resetForm();
            setEditing(false);
          }}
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
