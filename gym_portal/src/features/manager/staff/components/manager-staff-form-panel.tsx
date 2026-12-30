'use client';

import { useEffect, useId, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { PortalAvatar } from '@/shared/layout/portal/portal-avatar';
import {
  portalField,
  portalFieldSurface,
  portalPrimaryButton,
  portalQuietButton,
} from '@/shared/layout/portal/portal-styles';
import { CloseIcon } from '@/shared/ui/icons';
import { TagListEditor } from '@/shared/ui/profile/tag-list-editor';
import { createManagerStaffAction, updateManagerStaffAction } from '../actions';
import {
  TRAINER_CERTIFICATION_SUGGESTIONS,
  TRAINER_LANGUAGE_SUGGESTIONS,
  TRAINER_SPECIALTY_SUGGESTIONS,
} from '../lib/manager-staff-rules';
import type {
  SaveStaffFieldErrors,
  SaveStaffInput,
  StaffAccountStatus,
  StaffBranchOption,
  StaffMemberRecord,
  StaffRole,
} from '../types/manager-staff.types';

const LABEL_CLASS =
  'mb-1 block text-[11px] font-semibold tracking-[0.06em] text-white/60 uppercase';
const SECTION_CLASS = 'text-brand-400 text-[11px] font-semibold tracking-[0.12em] uppercase';

function buildInitialInput(
  editing: StaffMemberRecord | null,
  branches: StaffBranchOption[],
  defaultRole: StaffRole
): SaveStaffInput {
  if (editing) {
    return {
      fullName: editing.fullName,
      email: editing.email,
      phone: editing.phone,
      avatarUrl: editing.avatarUrl ?? '',
      role: editing.role,
      branchIds: [...editing.branchIds],
      status: editing.status,
      professionalTitle: editing.trainerProfile?.professionalTitle ?? '',
      bio: editing.trainerProfile?.bio ?? '',
      specialties: editing.trainerProfile?.specialties ?? [],
      certifications: editing.trainerProfile?.certifications ?? [],
      yearsOfExperience:
        editing.trainerProfile?.yearsOfExperience !== null &&
        editing.trainerProfile?.yearsOfExperience !== undefined
          ? String(editing.trainerProfile.yearsOfExperience)
          : '',
      languages: editing.trainerProfile?.languages ?? [],
      isPublished: editing.trainerProfile?.isPublished ?? false,
    };
  }

  return {
    fullName: '',
    email: '',
    phone: '',
    avatarUrl: '',
    role: defaultRole,
    branchIds: branches[0] ? [branches[0].id] : [],
    status: 'ACTIVE',
    professionalTitle: '',
    bio: '',
    specialties: [],
    certifications: [],
    yearsOfExperience: '',
    languages: ['English', 'Amharic'],
    isPublished: false,
  };
}

/**
 * Role-aware Add / Edit Staff side panel (desktop) or full-width drawer (mobile).
 * Shows Trainer professional profile fields only when role === 'TRAINER'.
 */
export function ManagerStaffFormPanel({
  locale,
  branches,
  editing,
  defaultRole = 'RECEPTIONIST',
  onClose,
  onSaved,
}: {
  locale: Locale;
  branches: StaffBranchOption[];
  editing: StaffMemberRecord | null;
  defaultRole?: StaffRole;
  onClose: () => void;
  onSaved: (saved: StaffMemberRecord, isEdit: boolean) => void;
}) {
  const id = useId();
  const [form, setForm] = useState<SaveStaffInput>(() =>
    buildInitialInput(editing, branches, defaultRole)
  );
  const [errors, setErrors] = useState<SaveStaffFieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !pending) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, pending]);

  const setField = <K extends keyof SaveStaffInput>(key: K, value: SaveStaffInput[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    if (key in errors) {
      setErrors((current) => {
        const next = { ...current };
        delete next[key as keyof SaveStaffFieldErrors];
        return next;
      });
    }
  };

  const toggleBranch = (branchId: string) => {
    setForm((current) => {
      const exists = current.branchIds.includes(branchId);
      return {
        ...current,
        branchIds: exists
          ? current.branchIds.filter((item) => item !== branchId)
          : [...current.branchIds, branchId],
      };
    });
    if (errors.branchIds) {
      setErrors((current) => {
        const next = { ...current };
        delete next.branchIds;
        return next;
      });
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setErrors({});
    setSubmitError(null);

    startTransition(async () => {
      const result = editing
        ? await updateManagerStaffAction(locale, editing.id, form)
        : await createManagerStaffAction(locale, form);

      if (!result.ok) {
        if (result.fieldErrors) setErrors(result.fieldErrors);
        setSubmitError(result.message);
        return;
      }

      onSaved(result.staff, Boolean(editing));
    });
  };

  const isTrainer = form.role === 'TRAINER';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${id}-title`}
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
      onClick={(event) => {
        if (event.target === event.currentTarget && !pending) onClose();
      }}
    >
      <div className="border-t-brand-400 sm:border-l-brand-400 mt-auto flex max-h-[94dvh] w-full flex-col border border-t-2 border-white/15 bg-zinc-950 text-white shadow-[-16px_0_48px_rgba(0,0,0,0.6)] sm:mt-0 sm:h-full sm:max-h-none sm:max-w-lg sm:border-t-0 sm:border-l">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div>
            <h2
              id={`${id}-title`}
              className="font-heading text-xl font-semibold tracking-[0.02em] uppercase"
            >
              {editing ? 'Edit Staff Account' : 'Add Staff Account'}
            </h2>
            <p className="mt-0.5 text-xs text-white/60">
              {editing
                ? 'Update account details, role, and branch assignments.'
                : 'Create a Receptionist or Trainer account for your gym.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            aria-label="Close staff form"
            className="focus-visible:outline-brand-400 grid size-9 shrink-0 place-items-center border border-white/15 text-white/75 hover:bg-white/10 hover:text-white focus-visible:outline-2 disabled:opacity-40"
          >
            <CloseIcon className="size-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
            {submitError && (
              <p
                role="alert"
                className="border border-rose-400/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
              >
                {submitError}
              </p>
            )}

            {/* Role Selection */}
            <div>
              <span className={LABEL_CLASS}>Staff Role</span>
              <div className="grid grid-cols-2 gap-2" role="group" aria-label="Staff role">
                {(['RECEPTIONIST', 'TRAINER'] as const).map((roleOption) => {
                  const active = form.role === roleOption;
                  return (
                    <button
                      key={roleOption}
                      type="button"
                      aria-pressed={active}
                      disabled={pending}
                      onClick={() => setField('role', roleOption)}
                      className={`focus-visible:outline-brand-400 h-10 border px-3 text-sm font-semibold focus-visible:outline-2 motion-safe:transition-colors ${
                        active
                          ? 'border-brand-400 bg-brand-400 text-black'
                          : 'border-white/20 bg-black/35 text-white/80 hover:border-white/40 hover:text-white'
                      }`}
                    >
                      {roleOption === 'TRAINER' ? 'Trainer' : 'Receptionist'}
                    </button>
                  );
                })}
              </div>
              {errors.role && <p className="mt-1 text-xs text-rose-300">{errors.role}</p>}
            </div>

            {/* Account & Contact Info */}
            <div className="space-y-3 border-t border-white/10 pt-4">
              <h3 className={SECTION_CLASS}>Account &amp; Contact</h3>

              <div>
                <label htmlFor={`${id}-name`} className={LABEL_CLASS}>
                  Full Name <span className="text-rose-300">*</span>
                </label>
                <input
                  id={`${id}-name`}
                  type="text"
                  value={form.fullName}
                  onChange={(e) => setField('fullName', e.target.value)}
                  placeholder="e.g. Samuel Bekele"
                  disabled={pending}
                  className={`${portalField} w-full px-3`}
                />
                {errors.fullName && <p className="mt-1 text-xs text-rose-300">{errors.fullName}</p>}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor={`${id}-email`} className={LABEL_CLASS}>
                    Email Address <span className="text-rose-300">*</span>
                  </label>
                  <input
                    id={`${id}-email`}
                    type="email"
                    value={form.email}
                    onChange={(e) => setField('email', e.target.value)}
                    placeholder="staff@yourgym.com"
                    disabled={pending}
                    className={`${portalField} w-full px-3`}
                  />
                  {errors.email && <p className="mt-1 text-xs text-rose-300">{errors.email}</p>}
                </div>

                <div>
                  <label htmlFor={`${id}-phone`} className={LABEL_CLASS}>
                    Phone Number <span className="text-rose-300">*</span>
                  </label>
                  <input
                    id={`${id}-phone`}
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setField('phone', e.target.value)}
                    placeholder="0911000000"
                    disabled={pending}
                    className={`${portalField} w-full px-3`}
                  />
                  {errors.phone && <p className="mt-1 text-xs text-rose-300">{errors.phone}</p>}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_9.5rem]">
                <div>
                  <label htmlFor={`${id}-avatar`} className={LABEL_CLASS}>
                    Profile Photo URL <span className="font-normal text-white/40">(optional)</span>
                  </label>
                  <div className="flex items-center gap-2.5">
                    <PortalAvatar
                      name={form.fullName || 'Staff'}
                      avatarUrl={form.avatarUrl.trim() || null}
                      sizeClass="size-10"
                      className="shrink-0 border-white/20 bg-white/10 text-xs text-white"
                    />
                    <input
                      id={`${id}-avatar`}
                      type="text"
                      value={form.avatarUrl}
                      onChange={(e) => setField('avatarUrl', e.target.value)}
                      placeholder="https://... or /images/..."
                      disabled={pending}
                      className={`${portalField} min-w-0 flex-1 px-3`}
                    />
                  </div>
                  {errors.avatarUrl && (
                    <p className="mt-1 text-xs text-rose-300">{errors.avatarUrl}</p>
                  )}
                </div>

                <div>
                  <label htmlFor={`${id}-status`} className={LABEL_CLASS}>
                    Account Status
                  </label>
                  <select
                    id={`${id}-status`}
                    value={form.status}
                    onChange={(e) => setField('status', e.target.value as StaffAccountStatus)}
                    disabled={pending}
                    className={`${portalField} w-full px-3`}
                  >
                    <option value="ACTIVE" className="bg-zinc-900">
                      Active
                    </option>
                    <option value="INACTIVE" className="bg-zinc-900">
                      Inactive
                    </option>
                  </select>
                </div>
              </div>
            </div>

            {/* Assigned Branches */}
            <div className="space-y-2.5 border-t border-white/10 pt-4">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className={SECTION_CLASS}>Assigned Branches</h3>
                <span className="text-[11px] text-white/50">Select one or more</span>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {branches.map((branch) => {
                  const checked = form.branchIds.includes(branch.id);
                  return (
                    <label
                      key={branch.id}
                      className={`flex cursor-pointer items-center gap-2.5 border px-3 py-2.5 text-sm motion-safe:transition-colors ${
                        checked
                          ? 'border-brand-400/70 bg-brand-400/10 text-white'
                          : 'border-white/15 bg-black/30 text-white/75 hover:border-white/35 hover:text-white'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={pending}
                        onChange={() => toggleBranch(branch.id)}
                        className="accent-brand-400 size-4 shrink-0"
                      />
                      <span className="truncate">{branch.name}</span>
                    </label>
                  );
                })}
              </div>
              {errors.branchIds && <p className="text-xs text-rose-300">{errors.branchIds}</p>}
            </div>

            {/* Trainer-Only Professional Profile */}
            {isTrainer && (
              <div className="space-y-4 border-t border-white/10 pt-4">
                <h3 className={SECTION_CLASS}>Trainer Professional Profile</h3>

                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
                  <div>
                    <label htmlFor={`${id}-title-role`} className={LABEL_CLASS}>
                      Professional Title
                    </label>
                    <input
                      id={`${id}-title-role`}
                      type="text"
                      value={form.professionalTitle}
                      onChange={(e) => setField('professionalTitle', e.target.value)}
                      placeholder="e.g. Strength & Mobility Coach"
                      disabled={pending}
                      className={`${portalField} w-full px-3`}
                    />
                    {errors.professionalTitle && (
                      <p className="mt-1 text-xs text-rose-300">{errors.professionalTitle}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor={`${id}-years`} className={LABEL_CLASS}>
                      Years Exp.
                    </label>
                    <input
                      id={`${id}-years`}
                      type="number"
                      min={0}
                      max={60}
                      step={1}
                      value={form.yearsOfExperience}
                      onChange={(e) => setField('yearsOfExperience', e.target.value)}
                      placeholder="e.g. 5"
                      disabled={pending}
                      className={`${portalField} w-full px-3 tabular-nums`}
                    />
                    {errors.yearsOfExperience && (
                      <p className="mt-1 text-xs text-rose-300">{errors.yearsOfExperience}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor={`${id}-bio`} className={LABEL_CLASS}>
                    Short Bio
                  </label>
                  <textarea
                    id={`${id}-bio`}
                    rows={3}
                    maxLength={600}
                    value={form.bio}
                    onChange={(e) => setField('bio', e.target.value)}
                    placeholder="Coaching background and focus areas shown on the public trainer directory."
                    disabled={pending}
                    className={`${portalFieldSurface} w-full p-3 text-sm`}
                  />
                  {errors.bio && <p className="mt-1 text-xs text-rose-300">{errors.bio}</p>}
                </div>

                <TagListEditor
                  id={`${id}-specialties`}
                  label="Specialties"
                  values={form.specialties}
                  placeholder="Add specialty"
                  suggestions={TRAINER_SPECIALTY_SUGGESTIONS}
                  onChange={(next) => setField('specialties', next)}
                />

                <TagListEditor
                  id={`${id}-certifications`}
                  label="Certifications & Qualifications"
                  values={form.certifications}
                  placeholder="Add certification"
                  suggestions={TRAINER_CERTIFICATION_SUGGESTIONS}
                  onChange={(next) => setField('certifications', next)}
                />

                <TagListEditor
                  id={`${id}-languages`}
                  label="Languages"
                  values={form.languages}
                  placeholder="Add language"
                  suggestions={TRAINER_LANGUAGE_SUGGESTIONS}
                  onChange={(next) => setField('languages', next)}
                />

                <label className="flex cursor-pointer items-start gap-2.5 border border-white/15 bg-black/30 px-3 py-2.5 text-xs">
                  <input
                    type="checkbox"
                    checked={form.status === 'ACTIVE' && form.isPublished}
                    disabled={pending || form.status !== 'ACTIVE'}
                    onChange={(e) => setField('isPublished', e.target.checked)}
                    className="accent-brand-400 mt-0.5 size-4 shrink-0"
                  />
                  <span>
                    <span className="block font-semibold text-white">
                      Publish in public trainer directory
                    </span>
                    <span className="mt-0.5 block text-white/55">
                      {form.status === 'ACTIVE'
                        ? 'Visible to guests searching trainers once published.'
                        : 'Activate this trainer account to publish their public profile.'}
                    </span>
                  </span>
                </label>
              </div>
            )}
          </div>

          {/* Sticky Footer */}
          <div className="flex shrink-0 items-center justify-end gap-2 border-t border-white/10 px-5 py-4">
            <button
              type="button"
              onClick={onClose}
              disabled={pending}
              className={`${portalQuietButton} disabled:opacity-40`}
            >
              Cancel
            </button>
            <button type="submit" disabled={pending} className={portalPrimaryButton}>
              {pending ? 'Saving...' : editing ? 'Save Changes' : 'Add Staff'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
