'use client';

import { useEffect, useId, useRef, useState } from 'react';
import {
  PricingRetry,
  type PlatformPackage,
  type PricingDictionary,
} from '@/features/platform-packages/client';
import type { Locale } from '@/shared/i18n/config';
import type { PublicDictionary } from '@/shared/i18n/get-dictionary';
import { buttonClassName } from '@/shared/ui/button';
import { checkCode, registerGym } from '../actions';
import {
  GYM_CODE,
  branchLimitError,
  normalizePhone,
  suggestGymCode,
  validateBranch,
  validateGym,
  validateOwner,
  type FieldErrors,
} from '../lib/validation';
import type {
  BranchDraft,
  CodeAvailability,
  RegistrationErrorCode,
  RegistrationForm,
  RegistrationRequest,
  RegistrationResponse,
} from '../types';
import { BranchesStep } from './branches-step';
import { Field, PasswordField } from '@/shared/ui/form-fields';
import { useRegistrationModal } from './register-gym-modal';
import { PackageStep } from './package-step';
import { RegistrationSuccess, ReviewStep } from './review-step';
import { Stepper } from './stepper';

export type RegisterDictionary = PublicDictionary['registerGym'];
type ErrorKey = keyof RegisterDictionary['errors'];

const STEP_KEYS = ['gym', 'owner', 'package', 'branches', 'review'] as const;
const GYM = 0;
const OWNER = 1;
const PACKAGE = 2;
const BRANCHES = 3;
const REVIEW = 4;

let branchCounter = 0;
const newBranch = (city: string): BranchDraft => ({
  key: `branch-${++branchCounter}`,
  name: '',
  city,
  area: '',
  phone: '',
});

/** Which step a server-side field error belongs to (e.g. "owner.email" → Owner account). */
const stepOfField = (field: string) =>
  field.startsWith('gym.')
    ? GYM
    : field.startsWith('owner.')
      ? OWNER
      : field.startsWith('branches')
        ? BRANCHES
        : REVIEW;

const SERVER_ERRORS: Partial<
  Record<RegistrationErrorCode, { step: number; field?: string; key: ErrorKey }>
> = {
  GYM_CODE_TAKEN: { step: GYM, field: 'gym.code', key: 'codeTaken' },
  EMAIL_TAKEN: { step: OWNER, field: 'owner.email', key: 'emailTaken' },
  PHONE_TAKEN: { step: OWNER, field: 'owner.phone', key: 'phoneTaken' },
  BRANCH_LIMIT_EXCEEDED: { step: BRANCHES, key: 'branchLimit' },
  PACKAGE_UNAVAILABLE: { step: PACKAGE, key: 'packageUnavailable' },
};

/**
 * The whole registration (FR-GYM-01): five steps sharing one form state, so going back and forth
 * never loses input. Each step is validated before moving on; the server checks everything again.
 */
export function RegisterGymForm({
  locale,
  t,
  pricing,
  packages,
  initialPackageId,
  defaultCity,
}: {
  locale: Locale;
  t: RegisterDictionary;
  pricing: PricingDictionary;
  /** Active platform packages, or null when they couldn't be loaded. */
  packages: PlatformPackage[] | null;
  /** From ?package= (e.g. "Choose package" on /pricing); kept only if it is an active package. */
  initialPackageId: string | null;
  defaultCity: string;
}) {
  const id = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [form, setForm] = useState<RegistrationForm>(() => {
    const first = newBranch(defaultCity);
    return {
      gym: { name: '', code: '', codeEdited: false, contactEmail: '', contactPhone: '' },
      owner: { fullName: '', email: '', phone: '', password: '', confirmPassword: '' },
      packageId: packages?.some((p) => p.id === initialPackageId) ? initialPackageId : null,
      branches: [first],
    };
  });
  const [step, setStep] = useState(GYM);
  const [reached, setReached] = useState(GYM);
  const [attempted, setAttempted] = useState<Set<number>>(new Set());
  const [editingKey, setEditingKey] = useState<string | null>(() => form.branches[0].key);
  const [branchAttempted, setBranchAttempted] = useState(false);
  const [serverErrors, setServerErrors] = useState<Record<string, ErrorKey>>({});
  const [stepErrors, setStepErrors] = useState<Partial<Record<number, ErrorKey>>>({});
  const [codeCheck, setCodeCheck] = useState<{
    code: string;
    state: CodeAvailability | 'checking';
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<RegistrationResponse | null>(null);
  const [moved, setMoved] = useState(false);

  const pkg = packages?.find((p) => p.id === form.packageId);

  // The form fills the modal's height: stepper on top, actions at the bottom, and only the step's
  // own content scrolls if it doesn't fit. It also tells the modal whether closing now would
  // lose anything the visitor typed.
  const modal = useRegistrationModal();
  const reportDirty = modal?.reportDirty;
  const dirty =
    !result &&
    Boolean(
      form.gym.name ||
      form.gym.contactEmail ||
      form.gym.contactPhone ||
      Object.values(form.owner).some(Boolean) ||
      form.branches.some((b) => b.name || b.area || b.phone)
    );
  useEffect(() => {
    reportDirty?.(dirty);
  }, [dirty, reportDirty]);
  const message = (key: string | undefined) =>
    key ? (t.errors[key as ErrorKey] ?? key) : undefined;

  // Gym code availability (FR-GYM-02), checked shortly after the code stops changing.
  const code = form.gym.code;
  useEffect(() => {
    if (!GYM_CODE.test(code)) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      setCodeCheck({ code, state: 'checking' });
      checkCode(code)
        .then((state) => !cancelled && setCodeCheck({ code, state }))
        .catch(() => !cancelled && setCodeCheck({ code, state: 'unknown' }));
    }, 450);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [code]);
  const codeState = codeCheck?.code === code ? codeCheck.state : null;

  // Move focus to the new step's heading (and bring it into view) after a step change.
  useEffect(() => {
    if (!moved) return;
    headingRef.current?.focus({ preventScroll: true });
    if (scrollerRef.current) scrollerRef.current.scrollTop = 0;
  }, [step, moved]);

  const goTo = (next: number) => {
    setStep(next);
    setReached((r) => Math.max(r, next));
    setMoved(true);
  };

  /** A server error on a field goes away as soon as the visitor edits that field. */
  const clearServerErrors = (group: 'gym' | 'owner', fields: string[]) =>
    setServerErrors((errors) => {
      const next = { ...errors };
      for (const field of fields) delete next[`${group}.${field}`];
      return next;
    });

  const updateGym = (patch: Partial<RegistrationForm['gym']>) => {
    setForm((f) => ({ ...f, gym: { ...f.gym, ...patch } }));
    clearServerErrors('gym', Object.keys(patch));
  };
  const updateOwner = (patch: Partial<RegistrationForm['owner']>) => {
    setForm((f) => ({ ...f, owner: { ...f.owner, ...patch } }));
    clearServerErrors('owner', Object.keys(patch));
  };

  // Errors shown for a step: its validation once the visitor tried to continue, plus server errors.
  const shown = (stepIndex: number, errors: FieldErrors) => ({
    ...(attempted.has(stepIndex) ? errors : {}),
    ...Object.fromEntries(
      Object.entries(serverErrors).filter(([field]) => stepOfField(field) === stepIndex)
    ),
  });
  const gymErrors: FieldErrors = {
    ...validateGym(form.gym),
    ...(codeState === 'taken' ? { 'gym.code': 'codeTaken' } : {}),
  };
  const ownerErrors = validateOwner(form.owner);
  const editing = form.branches.find((b) => b.key === editingKey);
  const editingErrors = editing ? validateBranch(editing) : {};

  const stepValid = (index: number): boolean => {
    if (index === GYM) return Object.keys(gymErrors).length === 0 && !serverErrors['gym.code'];
    if (index === OWNER)
      return (
        Object.keys(ownerErrors).length === 0 &&
        !serverErrors['owner.email'] &&
        !serverErrors['owner.phone']
      );
    if (index === PACKAGE) return Boolean(pkg);
    if (index === BRANCHES)
      return (
        form.branches.length > 0 &&
        form.branches.every((b) => Object.keys(validateBranch(b)).length === 0) &&
        !branchLimitError(form.branches.length, pkg?.maxBranches)
      );
    return true;
  };

  const saveBranch = (): boolean => {
    if (!editing) return true;
    if (Object.keys(editingErrors).length > 0) {
      setBranchAttempted(true);
      return false;
    }
    setEditingKey(null);
    setBranchAttempted(false);
    return true;
  };

  const next = () => {
    setAttempted((a) => new Set(a).add(step));
    if (step === PACKAGE && !pkg) return;
    if (step === BRANCHES) {
      if (!saveBranch()) return;
      if (branchLimitError(form.branches.length, pkg?.maxBranches) || !pkg) return;
    }
    if (!stepValid(step)) return;
    setStepErrors((e) => ({ ...e, [step]: undefined }));
    goTo(step + 1);
  };

  const submit = async () => {
    for (const index of [GYM, OWNER, PACKAGE, BRANCHES]) {
      if (!stepValid(index)) {
        setAttempted((a) => new Set(a).add(index));
        goTo(index);
        return;
      }
    }
    const request: RegistrationRequest = {
      gym: {
        name: form.gym.name.trim(),
        code: form.gym.code,
        contactEmail: form.gym.contactEmail.trim() || null,
        contactPhone: normalizePhone(form.gym.contactPhone) || null,
      },
      owner: {
        fullName: form.owner.fullName.trim(),
        email: form.owner.email.trim(),
        phone: normalizePhone(form.owner.phone),
        password: form.owner.password,
      },
      packageId: form.packageId!,
      branches: form.branches.map((b) => ({
        name: b.name.trim(),
        city: b.city.trim(),
        area: b.area.trim() || null,
        phone: normalizePhone(b.phone) || null,
      })),
    };
    setSubmitting(true);
    setStepErrors({});
    try {
      const outcome = await registerGym(request);
      if (outcome.ok) {
        setResult(outcome.response);
        return;
      }
      const known = SERVER_ERRORS[outcome.code];
      if (known) {
        if (known.field) setServerErrors((e) => ({ ...e, [known.field!]: known.key }));
        else setStepErrors({ [known.step]: known.key });
        if (outcome.code === 'GYM_CODE_TAKEN')
          setCodeCheck({ code: form.gym.code, state: 'taken' });
        goTo(known.step);
      } else if (
        outcome.code === 'VALIDATION' &&
        outcome.fieldErrors &&
        Object.keys(outcome.fieldErrors).length > 0
      ) {
        const mapped = Object.fromEntries(
          Object.entries(outcome.fieldErrors).map(([field, key]) => [
            field,
            (key in t.errors ? key : 'validation') as ErrorKey,
          ])
        );
        setServerErrors(mapped);
        goTo(Math.min(...Object.keys(mapped).map(stepOfField)));
      } else {
        setStepErrors({
          [REVIEW]:
            outcome.code === 'NETWORK'
              ? 'network'
              : outcome.code === 'VALIDATION'
                ? 'validation'
                : 'unknown',
        });
      }
    } catch {
      setStepErrors({ [REVIEW]: 'network' });
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    const success = (
      <RegistrationSuccess
        response={result}
        gymName={form.gym.name}
        gymCode={form.gym.code}
        locale={locale}
        t={t}
      />
    );
    return (
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-6 sm:px-8">
        {success}
      </div>
    );
  }

  const stepTitles = STEP_KEYS.map((key) => t.steps[key]);
  const stepIntros = [
    t.gym.intro,
    t.owner.intro,
    t.package.intro,
    t.branches.intro,
    t.review.intro,
  ];
  const gShown = shown(GYM, gymErrors);
  const oShown = shown(OWNER, ownerErrors);
  const suggestion = suggestGymCode(form.gym.name);
  const blockedPackages = packages === null || packages.length === 0;

  const fieldGrid = 'grid gap-4 sm:grid-cols-2';

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 px-5 pt-5 sm:px-8 lg:pr-20">
        <Stepper
          steps={stepTitles}
          current={step}
          reached={reached}
          onGo={goTo}
          label={t.steps.label}
          progress={t.steps.progress}
          completedLabel={t.steps.completed}
          currentLabel={t.steps.current}
        />
      </div>

      <form
        noValidate
        aria-labelledby={`${id}-title`}
        onSubmit={(event) => {
          event.preventDefault();
          if (step === REVIEW) void submit();
          else next();
        }}
        className="flex min-h-0 flex-1 flex-col"
      >
        <div
          ref={scrollerRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-8"
        >
          {modal && step === GYM && (
            <p className="mb-5 text-sm leading-relaxed text-white/60 lg:hidden">{modal.lead}</p>
          )}
          <h2
            ref={headingRef}
            id={`${id}-title`}
            tabIndex={-1}
            className="font-heading text-2xl font-semibold tracking-[0.01em] text-white uppercase focus:outline-none sm:text-[1.75rem]"
          >
            {stepTitles[step]}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/60">{stepIntros[step]}</p>

          <div className="mt-5">
            {step === GYM && (
              <div className={fieldGrid}>
                <Field
                  id={`${id}-gym-name`}
                  label={t.gym.name}
                  value={form.gym.name}
                  onChange={(name) =>
                    updateGym(form.gym.codeEdited ? { name } : { name, code: suggestGymCode(name) })
                  }
                  error={message(gShown['gym.name'])}
                  required
                  maxLength={100}
                  autoComplete="organization"
                  className="sm:col-span-2"
                />
                <Field
                  id={`${id}-gym-code`}
                  label={t.gym.code}
                  value={form.gym.code}
                  onChange={(value) =>
                    updateGym({
                      code: value
                        .toUpperCase()
                        .replace(/[^A-Z]/g, '')
                        .slice(0, 3),
                      codeEdited: true,
                    })
                  }
                  error={message(gShown['gym.code'])}
                  hint={t.gym.codeHint}
                  required
                  maxLength={3}
                  autoComplete="off"
                  inputClass="font-heading text-xl tracking-[0.3em] uppercase"
                  after={
                    <div className="mt-2 min-h-5 text-sm" aria-live="polite">
                      {codeState === 'checking' && (
                        <span className="text-white/55">{t.gym.checking}</span>
                      )}
                      {codeState === 'available' && (
                        <span className="text-brand-300">
                          {t.gym.available.replace('{code}', code)}
                        </span>
                      )}
                      {codeState === 'unknown' && (
                        <span className="text-white/55">{t.gym.unknown}</span>
                      )}
                      {form.gym.codeEdited && suggestion && suggestion !== code && (
                        <button
                          type="button"
                          onClick={() => updateGym({ code: suggestion, codeEdited: false })}
                          className="text-brand-400 mt-1 block font-semibold hover:underline"
                        >
                          {t.gym.useSuggestion.replace('{code}', suggestion)}
                        </button>
                      )}
                    </div>
                  }
                />
                <div className="hidden sm:block" />
                <Field
                  id={`${id}-gym-email`}
                  label={t.gym.contactEmail}
                  value={form.gym.contactEmail}
                  onChange={(contactEmail) => updateGym({ contactEmail })}
                  error={message(gShown['gym.contactEmail'])}
                  optionalLabel={t.optional}
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                />
                <Field
                  id={`${id}-gym-phone`}
                  label={t.gym.contactPhone}
                  value={form.gym.contactPhone}
                  onChange={(contactPhone) => updateGym({ contactPhone })}
                  error={message(gShown['gym.contactPhone'])}
                  optionalLabel={t.optional}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  maxLength={20}
                />
              </div>
            )}

            {step === OWNER && (
              <div className={fieldGrid}>
                <Field
                  id={`${id}-owner-name`}
                  label={t.owner.fullName}
                  value={form.owner.fullName}
                  onChange={(fullName) => updateOwner({ fullName })}
                  error={message(oShown['owner.fullName'])}
                  required
                  maxLength={100}
                  autoComplete="name"
                  className="sm:col-span-2"
                />
                <Field
                  id={`${id}-owner-email`}
                  label={t.owner.email}
                  value={form.owner.email}
                  onChange={(email) => updateOwner({ email })}
                  error={message(oShown['owner.email'])}
                  required
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                />
                <Field
                  id={`${id}-owner-phone`}
                  label={t.owner.phone}
                  value={form.owner.phone}
                  onChange={(phone) => updateOwner({ phone })}
                  error={message(oShown['owner.phone'])}
                  required
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  maxLength={20}
                />
                <PasswordField
                  id={`${id}-owner-password`}
                  label={t.owner.password}
                  value={form.owner.password}
                  onChange={(password) => updateOwner({ password })}
                  error={message(oShown['owner.password'])}
                  hint={t.owner.passwordHint}
                  autoComplete="new-password"
                  showLabel={t.owner.show}
                  hideLabel={t.owner.hide}
                />
                <PasswordField
                  id={`${id}-owner-confirm`}
                  label={t.owner.confirmPassword}
                  value={form.owner.confirmPassword}
                  onChange={(confirmPassword) => updateOwner({ confirmPassword })}
                  error={message(oShown['owner.confirmPassword'])}
                  autoComplete="new-password"
                  showLabel={t.owner.show}
                  hideLabel={t.owner.hide}
                />
              </div>
            )}

            {step === PACKAGE &&
              (packages === null ? (
                <div
                  role="alert"
                  className="flex flex-col items-start gap-4 border border-l-4 border-white/10 border-l-red-400 bg-[#141414] p-6"
                >
                  <div>
                    <p className="font-heading text-xl text-white uppercase">
                      {t.package.loadError.title}
                    </p>
                    <p className="mt-1 text-sm text-white/60">{t.package.loadError.description}</p>
                  </div>
                  <PricingRetry
                    label={t.package.loadError.retry}
                    busyLabel={`${t.package.loadError.retry}…`}
                  />
                </div>
              ) : packages.length === 0 ? (
                <div className="border-l-brand-400 border border-l-4 border-white/10 bg-[#141414] p-6">
                  <p className="font-heading text-xl text-white uppercase">
                    {t.package.empty.title}
                  </p>
                  <p className="mt-1 text-sm text-white/60">{t.package.empty.description}</p>
                </div>
              ) : (
                <PackageStep
                  packages={packages}
                  selectedId={form.packageId}
                  onSelect={(packageId) => {
                    setForm((f) => ({ ...f, packageId }));
                    setStepErrors((e) => ({ ...e, [PACKAGE]: undefined, [BRANCHES]: undefined }));
                  }}
                  branchCount={form.branches.length}
                  locale={locale}
                  t={t}
                  pricing={pricing}
                  error={
                    stepErrors[PACKAGE]
                      ? message(stepErrors[PACKAGE])
                      : attempted.has(PACKAGE) && !pkg
                        ? t.package.required
                        : undefined
                  }
                />
              ))}

            {step === BRANCHES && (
              <BranchesStep
                branches={form.branches}
                editingKey={editingKey}
                branchErrors={Object.fromEntries(
                  Object.entries(branchAttempted ? editingErrors : {}).map(([field, key]) => [
                    field,
                    message(key)!,
                  ])
                )}
                pkg={pkg}
                t={t}
                stepError={message(stepErrors[BRANCHES])}
                onChange={(key, patch) =>
                  setForm((f) => ({
                    ...f,
                    branches: f.branches.map((b) => (b.key === key ? { ...b, ...patch } : b)),
                  }))
                }
                onEdit={(key) => {
                  if (saveBranch()) setEditingKey(key);
                }}
                onSave={saveBranch}
                onCancel={() => {
                  // A new branch that was never filled in disappears; an existing one keeps its saved state.
                  if (editing && !editing.name && !editing.area && !editing.phone) {
                    setForm((f) => ({
                      ...f,
                      branches: f.branches.filter((b) => b.key !== editing.key),
                    }));
                  }
                  setEditingKey(null);
                  setBranchAttempted(false);
                }}
                onRemove={(key) => {
                  if (form.branches.length <= 1) return;
                  setForm((f) => ({ ...f, branches: f.branches.filter((b) => b.key !== key) }));
                  if (editingKey === key) setEditingKey(null);
                  setStepErrors((e) => ({ ...e, [BRANCHES]: undefined }));
                }}
                onAdd={() => {
                  if (!saveBranch()) return;
                  const branch = newBranch(defaultCity);
                  setForm((f) => ({ ...f, branches: [...f.branches, branch] }));
                  setEditingKey(branch.key);
                }}
                onChangePackage={() => goTo(PACKAGE)}
              />
            )}

            {step === REVIEW && (
              <ReviewStep
                form={form}
                pkg={pkg}
                locale={locale}
                t={t}
                pricing={pricing}
                onEdit={goTo}
                submitError={message(stepErrors[REVIEW])}
              />
            )}
          </div>

          {attempted.has(step) && !stepValid(step) && step !== REVIEW && (
            <p role="alert" className="mt-6 text-sm text-red-300">
              {t.actions.fixErrors}
            </p>
          )}
        </div>

        <div className="flex shrink-0 justify-between gap-3 border-t border-white/10 px-5 py-3 sm:px-8">
          {step > GYM ? (
            <button
              type="button"
              onClick={() => goTo(step - 1)}
              disabled={submitting}
              className={buttonClassName({ variant: 'outline', size: 'lg' })}
            >
              {t.actions.back}
            </button>
          ) : (
            <span />
          )}
          <button
            type="submit"
            disabled={submitting || (step === PACKAGE && blockedPackages)}
            className={buttonClassName({ variant: 'primary', size: 'lg' })}
          >
            {step === REVIEW
              ? submitting
                ? t.actions.submitting
                : t.actions.submit
              : t.actions.continue}
          </button>
        </div>
      </form>
    </div>
  );
}
