'use client';

import { useId, useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { CheckIcon, EyeIcon, EyeOffIcon } from '@/shared/ui/icons';
import { normalizePhone } from '@/shared/utils/field-rules';
import { formatPrice } from '@/shared/utils/format-price';
import { fill } from '../../lib/content';
import type { QuoteResult } from '../api/join-api';
import { priceAt, priceRange, type DetailsDraft } from '../lib/validation';
import type { JoinBranch, JoinFieldErrors, JoinPlan } from '../types';
import type { JoinDictionary, JoinShared } from './join-gym';

// The four steps before payment. Each is presentational: JoinFlow owns the state.

/** "ETB 1,500", or "from ETB 1,200" when the price depends on the branch. */
export function planPriceLabel(plan: JoinPlan, t: JoinDictionary, locale: Locale): string {
  const { min, max } = priceRange(plan);
  const price = formatPrice(min, plan.currency, locale);
  return min === max ? price : fill(t.plan.from, { price });
}

const place = (branch: JoinBranch) => [branch.area, branch.city].filter(Boolean).join(', ');

function StepHeading({
  shared,
  title,
  intro,
}: {
  shared: JoinShared;
  title: string;
  intro: string;
}) {
  return (
    <div className="mb-6">
      <h3 data-step-heading tabIndex={-1} className={`${shared.theme.heading} focus:outline-none`}>
        {title}
      </h3>
      <p className={`mt-2 ${shared.theme.muted}`}>{intro}</p>
    </div>
  );
}

export function PlanStep({
  shared,
  plans,
  branches,
  planId,
  onSelect,
  error,
}: {
  shared: JoinShared;
  plans: JoinPlan[];
  branches: JoinBranch[];
  planId: string | null;
  onSelect: (planId: string) => void;
  error: string | null;
}) {
  const { t, theme, gym } = shared;
  const errorId = useId();
  return (
    <fieldset aria-describedby={error ? errorId : undefined}>
      <legend className="sr-only">{t.plan.title}</legend>
      <StepHeading
        shared={shared}
        title={t.plan.title}
        intro={fill(t.plan.intro, { gym: gym.name })}
      />
      {error && (
        <p id={errorId} role="alert" className={`${theme.alert} mb-4`}>
          {error}
        </p>
      )}
      <div className="grid gap-3">
        {plans.map((plan) => {
          const names = branches.filter((b) => plan.branchIds.includes(b.id)).map((b) => b.name);
          return (
            <label key={plan.id} className={`${theme.option} flex cursor-pointer gap-4 p-4 sm:p-5`}>
              <input
                type="radio"
                name="plan"
                value={plan.id}
                checked={plan.id === planId}
                onChange={() => onSelect(plan.id)}
                className="accent-gym-primary mt-1 size-5 shrink-0"
              />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <span className="text-lg font-semibold">{plan.name}</span>
                  <span>
                    <span className="font-semibold">{planPriceLabel(plan, t, gym.locale)}</span>{' '}
                    <span className={`text-sm ${theme.muted}`}>· {t.periods[plan.period]}</span>
                  </span>
                </span>
                {plan.description && (
                  <span className={`mt-1 block ${theme.muted}`}>{plan.description}</span>
                )}
                <span className={`mt-2 block text-sm ${theme.muted}`}>
                  {plan.coverage === 'all_branches' ? t.plan.allBranches : t.plan.oneBranch}
                  {names.length > 0 && names.length < branches.length && (
                    <> · {fill(t.plan.availableAt, { branches: names.join(', ') })}</>
                  )}
                </span>
                {plan.benefits.length > 0 && (
                  <span className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5">
                    {plan.benefits.map((benefit) => (
                      <span key={benefit} className="flex items-center gap-1.5 text-sm">
                        <CheckIcon className="text-gym-primary-ink size-4 shrink-0" aria-hidden />
                        {benefit}
                      </span>
                    ))}
                  </span>
                )}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function BranchStep({
  shared,
  plan,
  branches,
  branchId,
  onSelect,
  error,
}: {
  shared: JoinShared;
  plan: JoinPlan;
  /** The branches where the plan can be bought. */
  branches: JoinBranch[];
  branchId: string | null;
  onSelect: (branchId: string) => void;
  error: string | null;
}) {
  const { t, theme, gym } = shared;
  const errorId = useId();

  if (!plan.requiresBranch) {
    return (
      <div>
        <StepHeading
          shared={shared}
          title={t.branch.title}
          intro={fill(t.branch.introAll, { gym: gym.name })}
        />
        <ul className={`divide-y border-y ${theme.line}`}>
          {branches.map((branch) => (
            <li key={branch.id} className={`flex justify-between gap-4 py-3 ${theme.line}`}>
              <span className="font-semibold">{branch.name}</span>
              <span className={theme.muted}>{place(branch)}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <fieldset aria-describedby={error ? errorId : undefined}>
      <legend className="sr-only">{t.branch.title}</legend>
      <StepHeading
        shared={shared}
        title={t.branch.title}
        intro={plan.coverage === 'single_branch' ? t.branch.introOne : t.branch.introHome}
      />
      {error && (
        <p id={errorId} role="alert" className={`${theme.alert} mb-4`}>
          {error}
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {branches.map((branch) => {
          const price = priceAt(plan, branch.id);
          return (
            <label key={branch.id} className={`${theme.option} flex cursor-pointer gap-3 p-4`}>
              <input
                type="radio"
                name="branch"
                value={branch.id}
                checked={branch.id === branchId}
                onChange={() => onSelect(branch.id)}
                className="accent-gym-primary mt-1 size-5 shrink-0"
              />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{branch.name}</span>
                <span className={`block text-sm ${theme.muted}`}>{place(branch)}</span>
                {plan.pricing.kind === 'per_branch' && price !== null && (
                  <span className="mt-2 block font-semibold">
                    {formatPrice(price, plan.currency, gym.locale)}{' '}
                    <span className={`text-sm font-normal ${theme.muted}`}>
                      · {t.periods[plan.period]}
                    </span>
                  </span>
                )}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

type FieldName = keyof DetailsDraft;

export function DetailsStep({
  shared,
  details,
  onChange,
  errors,
  existingAccount,
}: {
  shared: JoinShared;
  details: DetailsDraft;
  onChange: (name: FieldName, value: string) => void;
  /** Error message keys (dictionary `join.errors`) per field. */
  errors: JoinFieldErrors;
  /** The backend found an account with this email or phone. */
  existingAccount: boolean;
}) {
  const { t, theme, gym } = shared;
  const id = useId();
  const today = new Date().toISOString().slice(0, 10);

  const field = (name: FieldName) => {
    const key = errors[name];
    const message = key ? (t.errors[key as keyof typeof t.errors] ?? t.errors.validation) : null;
    return {
      inputProps: {
        id: `${id}-${name}`,
        name,
        value: details[name],
        'aria-invalid': message ? true : undefined,
        'aria-describedby': message ? `${id}-${name}-error` : undefined,
        onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
          onChange(name, event.target.value),
      },
      error: message && (
        <p id={`${id}-${name}-error`} className={theme.error}>
          {fill(message, { gym: gym.name })}
        </p>
      ),
      label: (text: string) => (
        <label htmlFor={`${id}-${name}`} className={theme.label}>
          {text}
        </label>
      ),
    };
  };

  const fullName = field('fullName');
  const email = field('email');
  const phone = field('phone');
  const gender = field('gender');
  const dateOfBirth = field('dateOfBirth');

  return (
    <div>
      <StepHeading
        shared={shared}
        title={t.details.title}
        intro={fill(t.details.intro, { gym: gym.name })}
      />
      {existingAccount && (
        <div role="status" className={`${theme.info} mb-6`}>
          <p className="font-semibold">{t.details.existingTitle}</p>
          <p className="mt-1">{fill(t.details.existingBody, { gym: gym.name })}</p>
          <a href={gym.contactHref} className={`${theme.link} mt-2 inline-block`}>
            {t.unavailable.contact}
          </a>
        </div>
      )}
      <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          {fullName.label(t.details.fullName)}
          <input
            {...fullName.inputProps}
            autoComplete="name"
            maxLength={100}
            className={theme.input}
          />
          {fullName.error}
        </div>
        <div>
          {email.label(t.details.email)}
          <input
            {...email.inputProps}
            type="email"
            autoComplete="email"
            inputMode="email"
            maxLength={254}
            className={theme.input}
          />
          {email.error}
        </div>
        <div>
          {phone.label(t.details.phone)}
          <input
            {...phone.inputProps}
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            maxLength={20}
            className={theme.input}
          />
          {phone.error}
        </div>
        <div>
          {gender.label(t.details.gender)}
          <select {...gender.inputProps} autoComplete="sex" className={theme.input}>
            <option value="" disabled>
              {t.details.genderPlaceholder}
            </option>
            <option value="female">{t.details.genders.female}</option>
            <option value="male">{t.details.genders.male}</option>
          </select>
          {gender.error}
        </div>
        <div>
          {dateOfBirth.label(t.details.dateOfBirth)}
          <input
            {...dateOfBirth.inputProps}
            type="date"
            autoComplete="bday"
            max={today}
            className={theme.input}
          />
          {dateOfBirth.error}
        </div>
        <PasswordField
          shared={shared}
          field={field('password')}
          label={t.details.password}
          hint={t.details.passwordHint}
        />
        <PasswordField
          shared={shared}
          field={field('confirmPassword')}
          label={t.details.confirmPassword}
        />
      </div>
    </div>
  );
}

function PasswordField({
  shared: { t, theme },
  field,
  label,
  hint,
}: {
  shared: JoinShared;
  field: {
    inputProps: React.InputHTMLAttributes<HTMLInputElement> & { id: string };
    error: React.ReactNode;
    label: (text: string) => React.ReactNode;
  };
  label: string;
  hint?: string;
}) {
  const [visible, setVisible] = useState(false);
  const hintId = `${field.inputProps.id}-hint`;
  const describedBy =
    [hint ? hintId : null, field.inputProps['aria-describedby']].filter(Boolean).join(' ') ||
    undefined;
  return (
    <div>
      {field.label(label)}
      <div className="relative">
        <input
          {...field.inputProps}
          aria-describedby={describedBy}
          type={visible ? 'text' : 'password'}
          autoComplete="new-password"
          maxLength={128}
          className={`${theme.input} pr-12`}
        />
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? t.details.hidePassword : t.details.showPassword}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 grid w-12 place-items-center opacity-70 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-current"
        >
          {visible ? <EyeOffIcon className="size-5" /> : <EyeIcon className="size-5" />}
        </button>
      </div>
      {hint && (
        <p id={hintId} className={`mt-1.5 text-sm ${theme.muted}`}>
          {hint}
        </p>
      )}
      {field.error}
    </div>
  );
}

function ReviewGroup({
  shared: { t, theme },
  title,
  step,
  rows,
  onEdit,
}: {
  shared: JoinShared;
  title: string;
  step: number;
  rows: [string, string][];
  onEdit: (step: number) => void;
}) {
  return (
    <section className={`border-b pb-5 ${theme.line}`}>
      <div className="flex items-center justify-between gap-4">
        <h4 className="font-semibold">{title}</h4>
        <button
          type="button"
          onClick={() => onEdit(step)}
          aria-label={`${t.review.edit}: ${title}`}
          className={`${theme.link} min-h-11 text-sm`}
        >
          {t.review.edit}
        </button>
      </div>
      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-3">
        {rows.map(([term, value]) => (
          <div key={term} className="min-w-0">
            <dt className={`text-sm ${theme.muted}`}>{term}</dt>
            <dd className="break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function ReviewStep({
  shared,
  plan,
  branch,
  details,
  quote,
  onEdit,
  onRetryQuote,
}: {
  shared: JoinShared;
  plan: JoinPlan;
  branch: JoinBranch | null;
  details: DetailsDraft;
  /** Null while the backend calculates the total. */
  quote: QuoteResult | null;
  onEdit: (step: number) => void;
  onRetryQuote: () => void;
}) {
  const { t, theme, gym } = shared;
  const money = (amount: number, currency: string) => formatPrice(amount, currency, gym.locale);

  return (
    <div>
      <StepHeading
        shared={shared}
        title={t.review.title}
        intro={fill(t.review.intro, { gym: gym.name })}
      />
      <div className="grid gap-5">
        <ReviewGroup
          shared={shared}
          onEdit={onEdit}
          title={t.review.membership}
          step={0}
          rows={[
            [t.review.membership, plan.name],
            [t.review.duration, t.periods[plan.period]],
            [
              plan.coverage === 'all_branches' ? t.review.coverage : t.review.branch,
              plan.coverage === 'all_branches'
                ? t.plan.allBranches
                : (branch?.name ?? t.plan.oneBranch),
            ],
            ...(plan.coverage === 'all_branches' && branch
              ? ([[t.review.branch, branch.name]] as [string, string][])
              : []),
          ]}
        />
        <ReviewGroup
          shared={shared}
          onEdit={onEdit}
          title={t.review.member}
          step={2}
          rows={[
            [t.details.fullName, details.fullName.trim()],
            [t.details.email, details.email.trim()],
            [t.details.phone, normalizePhone(details.phone)],
          ]}
        />
        <section aria-live="polite" aria-busy={quote === null}>
          {quote === null ? (
            <p className={`${theme.muted} motion-safe:animate-pulse`}>{t.review.loading}</p>
          ) : quote.ok ? (
            <dl className="grid gap-2">
              {quote.quote.lines.map((line) => (
                <div key={line.label} className="flex justify-between gap-4">
                  <dt className={theme.muted}>{line.label}</dt>
                  <dd>{money(line.amount, quote.quote.currency)}</dd>
                </div>
              ))}
              <div
                className={`flex items-baseline justify-between gap-4 border-t pt-3 ${theme.line}`}
              >
                <dt className="font-semibold">{t.review.total}</dt>
                <dd className="text-2xl font-bold">
                  {money(quote.quote.total, quote.quote.currency)}
                </dd>
              </div>
            </dl>
          ) : (
            <div role="alert" className={theme.alert}>
              <p>
                {quote.code === 'PLAN_UNAVAILABLE'
                  ? t.errors.planUnavailable
                  : quote.code === 'BRANCH_UNAVAILABLE'
                    ? t.errors.branchUnavailable
                    : t.review.quoteError}
              </p>
              <button
                type="button"
                onClick={() =>
                  quote.code === 'PLAN_UNAVAILABLE'
                    ? onEdit(0)
                    : quote.code === 'BRANCH_UNAVAILABLE'
                      ? onEdit(1)
                      : onRetryQuote()
                }
                className={`${theme.link} mt-2 min-h-11`}
              >
                {quote.code === 'UNKNOWN' ? t.actions.tryAgain : t.review.edit}
              </button>
            </div>
          )}
        </section>
        <p className={theme.info}>{t.review.chapaNote}</p>
      </div>
    </div>
  );
}
