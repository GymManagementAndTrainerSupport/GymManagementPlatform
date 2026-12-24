'use client';

import { useEffect, useId, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { PencilIcon } from '@/shared/ui/icons';
import { field } from '../../../members/components/styles';
import { savePersonalInfoAction } from '../../actions';
import { PROFILE_LIMITS, validatePersonalInfo } from '../../lib/profile-rules';
import type {
  PersonalInfoFieldErrors,
  TrainerProfileRecord,
} from '../../types/trainer-profile.types';

const labelCls = 'mb-1.5 block text-[11px] font-semibold tracking-[0.06em] text-white/55 uppercase';

export function PersonalInfoSection({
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
  const [fullName, setFullName] = useState(profile.personal.fullName);
  const [email, setEmail] = useState(profile.personal.email ?? '');
  const [phone, setPhone] = useState(profile.personal.phone);
  const [errors, setErrors] = useState<PersonalInfoFieldErrors | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const dirty =
    editing &&
    (fullName !== profile.personal.fullName ||
      email !== (profile.personal.email ?? '') ||
      phone !== profile.personal.phone);

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);

  const startEditing = () => {
    setFullName(profile.personal.fullName);
    setEmail(profile.personal.email ?? '');
    setPhone(profile.personal.phone);
    setErrors(null);
    setMessage(null);
    setEditing(true);
  };

  const cancelEditing = () => {
    setFullName(profile.personal.fullName);
    setEmail(profile.personal.email ?? '');
    setPhone(profile.personal.phone);
    setErrors(null);
    setMessage(null);
    setEditing(false);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const input = { fullName, email, phone };
    const found = validatePersonalInfo(input);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      setMessage('Please fix the highlighted fields.');
      return;
    }
    setErrors(null);
    setMessage(null);

    startTransition(async () => {
      const result = await savePersonalInfoAction({ locale, input });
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
          <div>
            <dd className="text-sm text-white/90">
              {profile.gymName}
              {profile.branches.length > 0 ? ` · ${profile.branches.join(', ')}` : ''}
            </dd>
            <dt className="mt-0.5 text-xs text-white/50">
              Gym &amp; branches · managed by Gym Manager
            </dt>
          </div>
        </dl>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {message && (
        <p
          role="alert"
          className="rounded-md bg-rose-500/15 px-3 py-2 text-xs text-rose-200"
        >
          {message}
        </p>
      )}

      <div>
        <label htmlFor={`${id}-name`} className={labelCls}>
          Full Name
        </label>
        <input
          id={`${id}-name`}
          type="text"
          maxLength={PROFILE_LIMITS.fullNameMax}
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className={`${field} w-full rounded-md px-3`}
        />
        {errors?.fullName && <p className="mt-1 text-xs text-rose-300">{errors.fullName}</p>}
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
          placeholder="trainer@example.com"
          className={`${field} w-full rounded-md px-3`}
        />
        {errors?.email && <p className="mt-1 text-xs text-rose-300">{errors.email}</p>}
      </div>

      <div>
        <label htmlFor={`${id}-phone`} className={labelCls}>
          Mobile
        </label>
        <input
          id={`${id}-phone`}
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="0911000205"
          className={`${field} w-full rounded-md px-3`}
        />
        {errors?.phone && <p className="mt-1 text-xs text-rose-300">{errors.phone}</p>}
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
