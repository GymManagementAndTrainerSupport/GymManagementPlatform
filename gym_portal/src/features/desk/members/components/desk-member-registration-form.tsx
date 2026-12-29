'use client';

import Link from 'next/link';
import { useEffect, useId, useMemo, useRef, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import {
  portalField,
  portalGlassPanel,
  portalPageTitle,
  portalPrimaryButton,
  portalQuietButton,
} from '@/shared/layout/portal/portal-styles';
import { CheckIcon, ChevronLeftIcon, CloseIcon } from '@/shared/ui/icons';
import { registerDeskMemberAction } from '../actions';
import {
  calculateMembershipEndDate,
  createEmptyRegisterDeskMemberInput,
  getPlansForBranch,
  getTrainersForBranch,
  todayIsoDate,
  validateDeskMemberRegistration,
} from '../lib/desk-member-registration';
import type {
  DeskBranchOption,
  DeskInviteMethod,
  DeskMemberRecord,
  DeskPlanOption,
  DeskTrainerOption,
  RegisterDeskMemberFieldErrors,
  RegisterDeskMemberInput,
  RegisterDeskMemberResult,
} from '../types/desk-members.types';

const LABEL_CLASS =
  'mb-1 block text-[10px] font-semibold tracking-[0.08em] text-white/65 uppercase';

const SECTION_HEADING_CLASS =
  'text-brand-400 text-[11px] font-semibold tracking-[0.12em] uppercase';

const COMPACT_FIELD = `${portalField} !h-9 px-2.5 text-sm`;

const FIELD_ERROR_CLASS = 'mt-1 text-[11px] leading-tight text-red-400';

const formatReadableDate = (isoDate: string) =>
  new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(`${isoDate}T00:00:00Z`));

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className={FIELD_ERROR_CLASS}>
      {message}
    </p>
  );
}

type CreatedConfirmation = Extract<RegisterDeskMemberResult, { ok: true }>;

function RegistrationConfirmation({
  locale,
  confirmation,
  onRegisterAnother,
  onDone,
}: {
  locale: Locale;
  confirmation: CreatedConfirmation;
  onRegisterAnother: () => void;
  onDone: () => void;
}) {
  const [copiedPassword, setCopiedPassword] = useState(false);
  const { member, inviteMethod, temporaryPassword } = confirmation;

  const copyTempPassword = async () => {
    if (!temporaryPassword || typeof navigator === 'undefined' || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(temporaryPassword);
      setCopiedPassword(true);
      window.setTimeout(() => setCopiedPassword(false), 2000);
    } catch {
      // Ignore clipboard permission denials cleanly.
    }
  };

  return (
    <div className="space-y-5">
      <div className="border-brand-400/40 bg-brand-400/15 flex items-start gap-3 border p-4">
        <span className="bg-brand-400 mt-0.5 grid size-6 shrink-0 place-items-center text-black">
          <CheckIcon className="size-4" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white">Member registered</p>
          <p className="mt-0.5 text-xs text-white/75">
            {member.fullName} has been added to {member.branchName}.
          </p>
        </div>
      </div>

      <dl className="grid gap-4 border border-white/15 bg-black/40 p-4 sm:grid-cols-2">
        <div>
          <dt className="text-[11px] font-semibold tracking-[0.08em] text-white/55 uppercase">
            Member code
          </dt>
          <dd className="text-brand-400 mt-1 font-mono text-base font-semibold tracking-wide">
            {member.memberCode}
          </dd>
        </div>

        <div>
          <dt className="text-[11px] font-semibold tracking-[0.08em] text-white/55 uppercase">
            Phone number
          </dt>
          <dd className="mt-1 font-mono text-sm text-white">{member.phone}</dd>
        </div>

        <div>
          <dt className="text-[11px] font-semibold tracking-[0.08em] text-white/55 uppercase">
            Account invite
          </dt>
          <dd className="mt-1 text-sm text-white">
            {inviteMethod === 'EMAIL'
              ? `Invite queued for ${member.email}`
              : 'Phone-only login (password change required at first sign-in)'}
          </dd>
        </div>

        {member.assignedTrainerName && (
          <div>
            <dt className="text-[11px] font-semibold tracking-[0.08em] text-white/55 uppercase">
              Assigned trainer
            </dt>
            <dd className="mt-1 text-sm text-white">{member.assignedTrainerName}</dd>
          </div>
        )}
      </dl>

      {temporaryPassword && (
        <div className="border border-amber-300/35 bg-amber-400/10 p-4">
          <p className="text-[11px] font-semibold tracking-[0.08em] text-amber-200 uppercase">
            Temporary password (FR-ACC-06)
          </p>
          <div className="mt-2 flex items-center justify-between gap-3">
            <code className="font-mono text-base font-semibold tracking-wider text-white">
              {temporaryPassword}
            </code>
            <button
              type="button"
              onClick={copyTempPassword}
              className={`${portalQuietButton} h-8 px-3 text-xs`}
            >
              {copiedPassword ? 'Copied' : 'Copy'}
            </button>
          </div>
          <p className="mt-2 text-xs text-white/75">
            Share this one-time password with the member; they will set a new password on first
            sign-in.
          </p>
        </div>
      )}

      {member.membershipPlanName ? (
        <div className="border border-white/15 bg-black/40 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.08em] text-white/55 uppercase">
                Initial membership plan
              </p>
              <p className="mt-1 text-sm font-semibold text-white">{member.membershipPlanName}</p>
              <p className="mt-0.5 text-xs text-white/65">
                Status: Pending payment · Activates once payment is recorded (FR-MEM-07)
              </p>
            </div>
            <Link
              href={`/${locale}/desk/sales?mode=pending&memberCode=${encodeURIComponent(member.memberCode)}`}
              className={portalPrimaryButton}
            >
              Record Cash Payment
            </Link>
          </div>
        </div>
      ) : (
        <p className="text-xs text-white/65">
          No membership plan was sold yet. You can sell a plan anytime from Sales.
        </p>
      )}

      <p className="text-xs text-white/45">
        Demo mode: registration and member code were generated locally for this session.
      </p>

      <div className="flex flex-wrap justify-end gap-2 border-t border-white/10 pt-4">
        <button type="button" onClick={onRegisterAnother} className={portalQuietButton}>
          Register another
        </button>
        <button type="button" onClick={onDone} className={portalPrimaryButton}>
          Done
        </button>
      </div>
    </div>
  );
}

function buildInitialRegistrationInput(
  branchOptions: DeskBranchOption[],
  initialValues?: Partial<RegisterDeskMemberInput>
): RegisterDeskMemberInput {
  const base = createEmptyRegisterDeskMemberInput(branchOptions);
  if (!initialValues) return base;
  const resolvedBranchId =
    initialValues.branchId && branchOptions.some((b) => b.id === initialValues.branchId)
      ? initialValues.branchId
      : base.branchId;
  return {
    ...base,
    ...initialValues,
    branchId: resolvedBranchId,
    sellPlan: initialValues.sellPlan ?? false,
  };
}

function useRegistrationState({
  locale,
  branchOptions,
  planOptions,
  trainerOptions,
  initialValues,
  onMemberRegistered,
}: {
  locale: Locale;
  branchOptions: DeskBranchOption[];
  planOptions: DeskPlanOption[];
  trainerOptions: DeskTrainerOption[];
  initialValues?: Partial<RegisterDeskMemberInput>;
  onMemberRegistered: (member: DeskMemberRecord) => void;
}) {
  const [form, setForm] = useState<RegisterDeskMemberInput>(() =>
    buildInitialRegistrationInput(branchOptions, initialValues)
  );
  const [errors, setErrors] = useState<RegisterDeskMemberFieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<CreatedConfirmation | null>(null);
  const [pending, startTransition] = useTransition();

  const branchPlans = useMemo(
    () => getPlansForBranch(planOptions, form.branchId),
    [planOptions, form.branchId]
  );
  const branchTrainers = useMemo(
    () => getTrainersForBranch(trainerOptions, form.branchId),
    [trainerOptions, form.branchId]
  );

  const selectedPlan = useMemo(
    () => branchPlans.find((plan) => plan.id === form.planId) ?? null,
    [branchPlans, form.planId]
  );

  const computedEndDate = useMemo(() => {
    if (!form.sellPlan || !selectedPlan || !form.startDate) return null;
    return calculateMembershipEndDate(form.startDate, selectedPlan.period);
  }, [form.sellPlan, selectedPlan, form.startDate]);

  const setField = <K extends keyof RegisterDeskMemberInput>(
    key: K,
    value: RegisterDeskMemberInput[K]
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const copy = { ...current };
      delete copy[key];
      return copy;
    });
    setSubmitError(null);
  };

  const handleBranchChange = (nextBranchId: string) => {
    const validPlans = getPlansForBranch(planOptions, nextBranchId);
    const validTrainers = getTrainersForBranch(trainerOptions, nextBranchId);
    setForm((current) => ({
      ...current,
      branchId: nextBranchId,
      planId: validPlans.some((plan) => plan.id === current.planId) ? current.planId : '',
      assignedTrainerId: validTrainers.some((trainer) => trainer.id === current.assignedTrainerId)
        ? current.assignedTrainerId
        : '',
    }));
    setErrors((current) => {
      const copy = { ...current };
      delete copy.branchId;
      delete copy.planId;
      delete copy.assignedTrainerId;
      return copy;
    });
    setSubmitError(null);
  };

  const toggleSellPlan = (checked: boolean) => {
    setForm((current) => ({
      ...current,
      sellPlan: checked,
      planId: checked && !current.planId ? (branchPlans[0]?.id ?? '') : current.planId,
    }));
    setErrors((current) => {
      const copy = { ...current };
      delete copy.planId;
      delete copy.startDate;
      return copy;
    });
    setSubmitError(null);
  };

  const resetForm = () => {
    setForm(buildInitialRegistrationInput(branchOptions, initialValues));
    setErrors({});
    setSubmitError(null);
    setConfirmation(null);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const validationErrors = validateDeskMemberRegistration(form, {
      branchOptions,
      planOptions,
      trainerOptions,
    });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setSubmitError('Please fix the highlighted fields before registering the member.');
      return;
    }

    setErrors({});
    setSubmitError(null);

    startTransition(async () => {
      try {
        const result = await registerDeskMemberAction({ locale, ...form });
        if (!result.ok) {
          setErrors(result.fieldErrors ?? {});
          setSubmitError(result.message);
          return;
        }
        onMemberRegistered(result.member);
        setConfirmation(result);
      } catch {
        setSubmitError('Could not register the member right now. Please try again.');
      }
    });
  };

  return {
    form,
    errors,
    submitError,
    confirmation,
    pending,
    branchPlans,
    branchTrainers,
    selectedPlan,
    computedEndDate,
    setField,
    handleBranchChange,
    toggleSellPlan,
    resetForm,
    handleSubmit,
  };
}

function RegistrationFields({
  branchOptions,
  state,
  layout,
  includePlanOption = true,
}: {
  branchOptions: DeskBranchOption[];
  state: ReturnType<typeof useRegistrationState>;
  layout: 'panel' | 'page';
  includePlanOption?: boolean;
}) {
  const id = useId();
  const today = useMemo(() => todayIsoDate(), []);
  const {
    form,
    errors,
    submitError,
    pending,
    branchPlans,
    branchTrainers,
    selectedPlan,
    computedEndDate,
    setField,
    handleBranchChange,
  } = state;

  const isPanel = layout === 'panel';
  const fieldClass = isPanel ? COMPACT_FIELD : `${portalField} px-3`;

  const fullNameField = (
    <div>
      <label htmlFor={`${id}-fullName`} className={LABEL_CLASS}>
        Full name <span className="text-red-400">*</span>
      </label>
      <input
        id={`${id}-fullName`}
        type="text"
        autoComplete="name"
        maxLength={100}
        value={form.fullName}
        onChange={(event) => setField('fullName', event.target.value)}
        placeholder="e.g. Abebe Bikila"
        aria-invalid={errors.fullName ? true : undefined}
        aria-describedby={errors.fullName ? `${id}-fullName-err` : undefined}
        className={`${fieldClass} w-full`}
      />
      <FieldError id={`${id}-fullName-err`} message={errors.fullName} />
    </div>
  );

  const phoneField = (
    <div>
      <label htmlFor={`${id}-phone`} className={LABEL_CLASS}>
        Phone number <span className="text-red-400">*</span>
      </label>
      <input
        id={`${id}-phone`}
        type="tel"
        autoComplete="tel"
        inputMode="tel"
        maxLength={20}
        value={form.phone}
        onChange={(event) => setField('phone', event.target.value)}
        placeholder="0911223344 or +251..."
        aria-invalid={errors.phone ? true : undefined}
        aria-describedby={errors.phone ? `${id}-phone-err` : undefined}
        className={`${fieldClass} w-full`}
      />
      <FieldError id={`${id}-phone-err`} message={errors.phone} />
    </div>
  );

  const genderField = (
    <div>
      <span className={LABEL_CLASS}>
        Gender <span className="text-red-400">*</span>
      </span>
      <div className={isPanel ? 'inline-flex gap-1.5' : 'grid grid-cols-2 gap-2'}>
        {(['FEMALE', 'MALE'] as const).map((gender) => {
          const active = form.gender === gender;
          return (
            <button
              key={gender}
              type="button"
              aria-pressed={active}
              onClick={() => setField('gender', gender)}
              className={`focus-visible:outline-brand-400 border font-semibold focus-visible:outline-2 motion-safe:transition-colors ${
                isPanel ? 'h-9 px-3 text-xs' : 'h-10 px-3 text-sm'
              } ${
                active
                  ? 'border-brand-400 bg-brand-400/20 text-brand-300'
                  : 'border-white/20 bg-black/40 text-white/75 hover:border-white/35 hover:text-white'
              }`}
            >
              {gender === 'FEMALE' ? 'Female' : 'Male'}
            </button>
          );
        })}
      </div>
      <FieldError id={`${id}-gender-err`} message={errors.gender} />
    </div>
  );

  const dobField = (
    <div>
      <label htmlFor={`${id}-dob`} className={LABEL_CLASS}>
        Date of birth <span className="text-red-400">*</span>
      </label>
      <input
        id={`${id}-dob`}
        type="date"
        max={today}
        value={form.dateOfBirth}
        onChange={(event) => setField('dateOfBirth', event.target.value)}
        aria-invalid={errors.dateOfBirth ? true : undefined}
        aria-describedby={errors.dateOfBirth ? `${id}-dob-err` : undefined}
        className={`${fieldClass} w-full`}
      />
      <FieldError id={`${id}-dob-err`} message={errors.dateOfBirth} />
    </div>
  );

  const emailField = (
    <div>
      <label htmlFor={`${id}-email`} className={LABEL_CLASS}>
        Email{' '}
        {form.inviteMethod === 'EMAIL' ? (
          <span className="text-red-400">*</span>
        ) : (
          <span className="font-normal text-white/45 normal-case">(optional)</span>
        )}
      </label>
      <input
        id={`${id}-email`}
        type="email"
        autoComplete="email"
        inputMode="email"
        maxLength={254}
        value={form.email}
        onChange={(event) => setField('email', event.target.value)}
        placeholder="member@example.com"
        aria-invalid={errors.email ? true : undefined}
        aria-describedby={errors.email ? `${id}-email-err` : undefined}
        className={`${fieldClass} w-full`}
      />
      <FieldError id={`${id}-email-err`} message={errors.email} />
    </div>
  );

  const branchField = (
    <div>
      <label htmlFor={`${id}-branch`} className={LABEL_CLASS}>
        Home branch <span className="text-red-400">*</span>
      </label>
      <select
        id={`${id}-branch`}
        value={form.branchId}
        onChange={(event) => handleBranchChange(event.target.value)}
        aria-invalid={errors.branchId ? true : undefined}
        className={`${fieldClass} w-full`}
      >
        {branchOptions.map((branch) => (
          <option key={branch.id} value={branch.id} className="bg-zinc-900">
            {branch.name}
          </option>
        ))}
      </select>
      <FieldError id={`${id}-branch-err`} message={errors.branchId} />
    </div>
  );

  const trainerField = (
    <div>
      <label htmlFor={`${id}-trainer`} className={LABEL_CLASS}>
        Trainer <span className="font-normal text-white/45 normal-case">(optional)</span>
      </label>
      <select
        id={`${id}-trainer`}
        value={form.assignedTrainerId}
        onChange={(event) => setField('assignedTrainerId', event.target.value)}
        aria-invalid={errors.assignedTrainerId ? true : undefined}
        className={`${fieldClass} w-full`}
      >
        <option value="" className="bg-zinc-900">
          Unassigned
        </option>
        {branchTrainers.map((trainer) => (
          <option key={trainer.id} value={trainer.id} className="bg-zinc-900">
            {trainer.name}
          </option>
        ))}
      </select>
      <FieldError id={`${id}-trainer-err`} message={errors.assignedTrainerId} />
    </div>
  );

  const inviteField = (
    <div>
      <span className={LABEL_CLASS}>
        Invite via <span className="text-red-400">*</span>
      </span>
      <div className={isPanel ? 'inline-flex gap-1.5' : 'grid grid-cols-2 gap-2'}>
        {(
          [
            ['PHONE', 'Phone'],
            ['EMAIL', 'Email'],
          ] as [DeskInviteMethod, string][]
        ).map(([method, label]) => {
          const active = form.inviteMethod === method;
          return (
            <button
              key={method}
              type="button"
              aria-pressed={active}
              onClick={() => setField('inviteMethod', method)}
              className={`focus-visible:outline-brand-400 border font-semibold focus-visible:outline-2 motion-safe:transition-colors ${
                isPanel ? 'h-9 px-3 text-xs' : 'h-10 px-3 text-sm'
              } ${
                active
                  ? 'border-brand-400 bg-brand-400/20 text-brand-300'
                  : 'border-white/20 bg-black/40 text-white/75 hover:border-white/35 hover:text-white'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className={isPanel ? 'space-y-4' : 'space-y-5'}>
      {submitError && (
        <div
          role="alert"
          className="border-l-2 border-red-500 bg-red-500/10 px-3 py-2 text-xs text-red-200"
        >
          {submitError}
        </div>
      )}

      {/* 1. Required Member Details (SRS FR-MEM-16) */}
      <fieldset disabled={pending} className={isPanel ? 'space-y-2.5' : 'space-y-3.5'}>
        <legend className={SECTION_HEADING_CLASS}>Member Details</legend>

        {isPanel ? (
          <>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
              {fullNameField}
              {genderField}
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)_10.5rem] gap-3">
              {phoneField}
              {dobField}
            </div>
          </>
        ) : (
          <>
            {fullNameField}
            {phoneField}
            {genderField}
            {dobField}
            {emailField}
          </>
        )}
      </fieldset>

      {/* 2. Branch, Account Invite & Trainer (SRS FR-MEM-03/14, FR-ACC-06, FR-TRN-02) */}
      <fieldset
        disabled={pending}
        className={`border-t border-white/10 ${isPanel ? 'space-y-2.5 pt-3.5' : 'space-y-3.5 pt-4'}`}
      >
        <legend className={SECTION_HEADING_CLASS}>Branch &amp; Access</legend>

        {isPanel ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              {branchField}
              {trainerField}
            </div>
            <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
              {inviteField}
              {emailField}
            </div>
          </>
        ) : (
          <>
            {branchField}
            {trainerField}
            {inviteField}
          </>
        )}

        <p className="text-[11px] text-white/55">
          {form.inviteMethod === 'PHONE'
            ? 'Phone invite generates a temporary password (member resets it on first sign-in).'
            : 'Email invite sends an activation link to set a password.'}
        </p>
      </fieldset>

      {/* 3. Optional Initial Membership Sale (SRS FR-MEM-03/07/08/14) */}
      {includePlanOption && (
        <fieldset
          disabled={pending}
          className={`border-t border-white/10 ${isPanel ? 'space-y-2.5 pt-3.5' : 'space-y-3.5 pt-4'}`}
        >
          <legend className={SECTION_HEADING_CLASS}>Initial Membership Plan (Optional)</legend>

          <label className="flex cursor-pointer items-center gap-2.5">
            <input
              type="checkbox"
              checked={form.sellPlan}
              onChange={(event) => state.toggleSellPlan(event.target.checked)}
              className="accent-brand-400 focus-visible:outline-brand-400 size-4 shrink-0 focus-visible:outline-2"
            />
            <span className="text-sm text-white/85">
              Sell an initial membership plan with registration
            </span>
          </label>

          {form.sellPlan && (
            <div className="space-y-2.5 border border-white/15 bg-black/35 p-3">
              <div
                className={isPanel ? 'grid grid-cols-[minmax(0,1fr)_10.5rem] gap-3' : 'grid gap-3'}
              >
                <div>
                  <label htmlFor={`${id}-plan`} className={LABEL_CLASS}>
                    Membership plan <span className="text-red-400">*</span>
                  </label>
                  <select
                    id={`${id}-plan`}
                    value={form.planId}
                    onChange={(event) => setField('planId', event.target.value)}
                    aria-invalid={errors.planId ? true : undefined}
                    className={`${fieldClass} w-full`}
                  >
                    <option value="" className="bg-zinc-900">
                      Select plan…
                    </option>
                    {branchPlans.map((plan) => (
                      <option key={plan.id} value={plan.id} className="bg-zinc-900">
                        {plan.name} — {plan.price.toLocaleString()} {plan.currency} /{' '}
                        {plan.period === 'monthly' ? 'mo' : 'yr'}
                      </option>
                    ))}
                  </select>
                  <FieldError id={`${id}-plan-err`} message={errors.planId} />
                </div>

                <div>
                  <label htmlFor={`${id}-startDate`} className={LABEL_CLASS}>
                    Start date <span className="text-red-400">*</span>
                  </label>
                  <input
                    id={`${id}-startDate`}
                    type="date"
                    min={today}
                    value={form.startDate}
                    onChange={(event) => setField('startDate', event.target.value)}
                    aria-invalid={errors.startDate ? true : undefined}
                    className={`${fieldClass} w-full`}
                  />
                  <FieldError id={`${id}-startDate-err`} message={errors.startDate} />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/70">
                <span>
                  {selectedPlan && computedEndDate
                    ? `Covers ${formatReadableDate(form.startDate)} – ${formatReadableDate(computedEndDate)}`
                    : 'Select a plan to preview coverage dates.'}
                </span>
                <span className="text-amber-200/90">Starts Pending until payment</span>
              </div>
            </div>
          )}
        </fieldset>
      )}
    </div>
  );
}

/**
 * Large-screen right-hand slide-over side panel for receptionist member registration.
 */
export function DeskMemberRegistrationSidePanel({
  locale,
  branchOptions,
  planOptions,
  trainerOptions,
  includePlanOption = true,
  initialValues,
  onMemberRegistered,
  onClose,
}: {
  locale: Locale;
  branchOptions: DeskBranchOption[];
  planOptions: DeskPlanOption[];
  trainerOptions: DeskTrainerOption[];
  includePlanOption?: boolean;
  initialValues?: Partial<RegisterDeskMemberInput>;
  onMemberRegistered: (member: DeskMemberRecord) => void;
  onClose: () => void;
}) {
  const titleId = useId();
  const formId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const state = useRegistrationState({
    locale,
    branchOptions,
    planOptions,
    trainerOptions,
    initialValues,
    onMemberRegistered,
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    document.documentElement.classList.add('overflow-hidden');

    return () => {
      document.documentElement.classList.remove('overflow-hidden');
      if (dialog?.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!state.pending) onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current && !state.pending) onClose();
      }}
      className="font-display border-t-brand-400 m-0 ml-auto h-dvh max-h-dvh w-full max-w-[31rem] overflow-hidden border-t-2 border-l border-white/15 bg-zinc-950 p-0 text-white shadow-[0_24px_60px_rgba(0,0,0,0.65)] backdrop:bg-black/65 backdrop:backdrop-blur-sm open:flex open:flex-col"
    >
      <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-3">
        <div>
          <h2
            id={titleId}
            className="font-heading text-xl font-semibold tracking-[0.02em] uppercase"
          >
            Register Member
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          disabled={state.pending}
          aria-label="Close registration panel"
          className="focus-visible:outline-brand-400 grid size-9 shrink-0 place-items-center border border-white/15 text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-2 disabled:opacity-40"
        >
          <CloseIcon className="size-4.5" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        {state.confirmation ? (
          <RegistrationConfirmation
            locale={locale}
            confirmation={state.confirmation}
            onRegisterAnother={state.resetForm}
            onDone={onClose}
          />
        ) : (
          <form id={formId} onSubmit={state.handleSubmit} noValidate>
            <RegistrationFields
              layout="panel"
              branchOptions={branchOptions}
              state={state}
              includePlanOption={includePlanOption}
            />
          </form>
        )}
      </div>

      {!state.confirmation && (
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-white/10 px-5 py-3">
          <p className="text-xs text-white/45">Demo registration</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={state.pending}
              className={`${portalQuietButton} !h-9`}
            >
              Cancel
            </button>
            <button
              type="submit"
              form={formId}
              disabled={state.pending}
              className={`${portalPrimaryButton} !h-9`}
            >
              {state.pending ? 'Registering…' : 'Register Member'}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}

/**
 * Small-screen full-page registration form without any modal wrapper.
 */
export function DeskMemberRegistrationFullPage({
  locale,
  branchOptions,
  planOptions,
  trainerOptions,
  includePlanOption = true,
  backLabel = 'Back to Members',
  initialValues,
  onMemberRegistered,
  onClose,
}: {
  locale: Locale;
  branchOptions: DeskBranchOption[];
  planOptions: DeskPlanOption[];
  trainerOptions: DeskTrainerOption[];
  includePlanOption?: boolean;
  backLabel?: string;
  initialValues?: Partial<RegisterDeskMemberInput>;
  onMemberRegistered: (member: DeskMemberRecord) => void;
  onClose: () => void;
}) {
  const formId = useId();
  const state = useRegistrationState({
    locale,
    branchOptions,
    planOptions,
    trainerOptions,
    initialValues,
    onMemberRegistered,
  });

  return (
    <div className="space-y-6 py-1">
      <div>
        <button
          type="button"
          onClick={onClose}
          disabled={state.pending}
          className="focus-visible:outline-brand-400 inline-flex items-center gap-1.5 text-sm font-medium text-white/75 hover:text-white focus-visible:outline-2"
        >
          <ChevronLeftIcon className="size-4" />
          {backLabel}
        </button>

        <h2 className={`${portalPageTitle} mt-3`}>Register Member</h2>
        <p className="mt-1 text-sm text-white/75">
          Create a walk-in member account and optionally attach a membership plan.
        </p>
      </div>

      {state.confirmation ? (
        <div className={`${portalGlassPanel} p-4`}>
          <RegistrationConfirmation
            locale={locale}
            confirmation={state.confirmation}
            onRegisterAnother={state.resetForm}
            onDone={onClose}
          />
        </div>
      ) : (
        <form id={formId} onSubmit={state.handleSubmit} noValidate className="space-y-6">
          <RegistrationFields
            layout="page"
            branchOptions={branchOptions}
            state={state}
            includePlanOption={includePlanOption}
          />

          <div className="flex flex-col-reverse gap-2 border-t border-white/10 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={state.pending}
              className={`${portalQuietButton} w-full sm:w-auto`}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={state.pending}
              className={`${portalPrimaryButton} w-full sm:w-auto`}
            >
              {state.pending ? 'Registering…' : 'Register Member'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
