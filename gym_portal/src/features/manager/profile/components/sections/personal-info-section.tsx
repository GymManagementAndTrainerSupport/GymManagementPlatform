'use client';

import { useEffect, useId, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { portalField } from '@/shared/layout/portal/portal-styles';
import { PencilIcon } from '@/shared/ui/icons';
import { formatShortDate } from '@/shared/utils/format-date';
import { saveManagerPersonalInfoAction } from '../../actions';
import {
  MANAGER_GENDER_LABELS,
  MANAGER_PROFILE_LIMITS,
  validateManagerPersonalInfo,
} from '../../lib/manager-profile-rules';
import type {
  ManagerGender,
  ManagerPersonalInfoFieldErrors,
  ManagerProfileRecord,
} from '../../types/manager-profile.types';

const labelCls = 'mb-1.5 block text-[11px] font-semibold tracking-[0.06em] text-white/55 uppercase';

export function ManagerPersonalInfoSection({
  locale,
  profile,
  onSaved,
  onDirtyChange,
}: {
  locale: Locale;
  profile: ManagerProfileRecord;
  onSaved: (updated: ManagerProfileRecord, notice: string) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const id = useId();
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(profile.personal.fullName);
  const [email, setEmail] = useState(profile.personal.email ?? '');
  const [phone, setPhone] = useState(profile.personal.phone);
  const [gender, setGender] = useState<ManagerGender>(profile.personal.gender);
  const [dateOfBirth, setDateOfBirth] = useState(profile.personal.dateOfBirth ?? '');
  const [errors, setErrors] = useState<ManagerPersonalInfoFieldErrors | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const dirty =
    editing &&
    (fullName !== profile.personal.fullName ||
      email !== (profile.personal.email ?? '') ||
      phone !== profile.personal.phone ||
      gender !== profile.personal.gender ||
      dateOfBirth !== (profile.personal.dateOfBirth ?? ''));

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);

  const startEditing = () => {
    setFullName(profile.personal.fullName);
    setEmail(profile.personal.email ?? '');
    setPhone(profile.personal.phone);
    setGender(profile.personal.gender);
    setDateOfBirth(profile.personal.dateOfBirth ?? '');
    setErrors(null);
    setMessage(null);
    setEditing(true);
  };

  const cancelEditing = () => {
    setFullName(profile.personal.fullName);
    setEmail(profile.personal.email ?? '');
    setPhone(profile.personal.phone);
    setGender(profile.personal.gender);
    setDateOfBirth(profile.personal.dateOfBirth ?? '');
    setErrors(null);
    setMessage(null);
    setEditing(false);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const input = { fullName, email, phone, gender, dateOfBirth };
    const found = validateManagerPersonalInfo(input);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      setMessage('Please fix the highlighted fields.');
      return;
    }
    setErrors(null);
    setMessage(null);

    startTransition(async () => {
      const result = await saveManagerPersonalInfoAction({ locale, input });
      if (!result.ok) {
        setErrors(result.errors ?? null);
        setMessage(result.message);
        return;
      }
      setEditing(false);
      onDirtyChange(false);
      onSaved(result.profile, 'Personal information saved.');
    });
  };

  if (!editing) {
    return (
      <div className="relative">
        <button
          type="button"
          onClick={startEditing}
          aria-label="Edit personal information"
          title="Edit"
          className="focus-visible:outline-brand-400 absolute top-0 right-0 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-white/60 hover:bg-white/[0.06] hover:text-white focus-visible:outline-2"
        >
          <PencilIcon className="size-3.5" />
          <span>Edit</span>
        </button>

        <dl className="space-y-4 pr-14">
          <div>
            <dd className="text-sm font-medium text-white">{profile.personal.fullName}</dd>
            <dt className="mt-0.5 text-xs text-white/50">Full name</dt>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <dd className="text-sm text-white">
                {MANAGER_GENDER_LABELS[profile.personal.gender]}
              </dd>
              <dt className="mt-0.5 text-xs text-white/50">Gender</dt>
            </div>
            <div>
              <dd className="text-sm text-white">
                {profile.personal.dateOfBirth ? (
                  formatShortDate(profile.personal.dateOfBirth, locale)
                ) : (
                  <span className="text-white/40">Not set</span>
                )}
              </dd>
              <dt className="mt-0.5 text-xs text-white/50">Date of birth</dt>
            </div>
          </div>
          <div>
            <dd className="text-sm text-white">
              {profile.personal.email ?? <span className="text-white/40">Not set</span>}
            </dd>
            <dt className="mt-0.5 text-xs text-white/50">Email</dt>
          </div>
          <div>
            <dd className="text-sm text-white">{profile.personal.phone}</dd>
            <dt className="mt-0.5 text-xs text-white/50">Mobile</dt>
          </div>
          <div className="grid grid-cols-2 gap-4 border-t border-white/10 pt-3">
            <div>
              <dd className="text-sm text-white/90">{profile.roleLabel}</dd>
              <dt className="mt-0.5 text-xs text-white/50">Role (read-only)</dt>
            </div>
            <div>
              <dd className="text-sm text-white/90">{profile.gymName}</dd>
              <dt className="mt-0.5 text-xs text-white/50">Assigned gym (read-only)</dt>
            </div>
          </div>
        </dl>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor={`${id}-name`} className={labelCls}>
          Full name *
        </label>
        <input
          id={`${id}-name`}
          type="text"
          value={fullName}
          maxLength={MANAGER_PROFILE_LIMITS.fullNameMax}
          onChange={(e) => setFullName(e.target.value)}
          className={`${portalField} w-full px-3`}
        />
        {errors?.fullName && <p className="mt-1 text-xs text-rose-300">{errors.fullName}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-gender`} className={labelCls}>
            Gender
          </label>
          <select
            id={`${id}-gender`}
            value={gender}
            onChange={(e) => setGender(e.target.value as ManagerGender)}
            className={`${portalField} w-full px-3`}
          >
            <option value="FEMALE" className="bg-zinc-900">
              {MANAGER_GENDER_LABELS.FEMALE}
            </option>
            <option value="MALE" className="bg-zinc-900">
              {MANAGER_GENDER_LABELS.MALE}
            </option>
            <option value="NOT_SPECIFIED" className="bg-zinc-900">
              {MANAGER_GENDER_LABELS.NOT_SPECIFIED}
            </option>
          </select>
        </div>

        <div>
          <label htmlFor={`${id}-dob`} className={labelCls}>
            Date of birth
          </label>
          <input
            id={`${id}-dob`}
            type="date"
            value={dateOfBirth}
            onChange={(e) => setDateOfBirth(e.target.value)}
            className={`${portalField} w-full px-3`}
          />
          {errors?.dateOfBirth && (
            <p className="mt-1 text-xs text-rose-300">{errors.dateOfBirth}</p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor={`${id}-email`} className={labelCls}>
          Email
        </label>
        <input
          id={`${id}-email`}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="manager@example.com"
          className={`${portalField} w-full px-3`}
        />
        {errors?.email && <p className="mt-1 text-xs text-rose-300">{errors.email}</p>}
      </div>

      <div>
        <label htmlFor={`${id}-phone`} className={labelCls}>
          Mobile *
        </label>
        <input
          id={`${id}-phone`}
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className={`${portalField} w-full px-3`}
        />
        {errors?.phone && <p className="mt-1 text-xs text-rose-300">{errors.phone}</p>}
      </div>

      <p className="text-xs text-white/50">
        Role ({profile.roleLabel}) and gym assignment ({profile.gymName}) are system-controlled and
        cannot be edited here.
      </p>

      {message && (
        <p role="alert" className="text-xs text-rose-300">
          {message}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-white/10 pt-3">
        <button
          type="button"
          onClick={cancelEditing}
          disabled={pending}
          className="h-9 px-3 text-xs font-medium text-white/70 hover:text-white"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={pending}
          className="bg-brand-400 hover:bg-brand-300 h-9 rounded-md px-4 text-xs font-semibold text-black disabled:opacity-50"
        >
          {pending ? 'Saving…' : 'Save Changes'}
        </button>
      </div>
    </form>
  );
}
