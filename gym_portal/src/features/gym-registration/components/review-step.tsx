'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import type { PlatformPackage, PricingDictionary } from '@/features/platform-packages/client';
import { publicRoutes } from '@/shared/config/routes';
import type { Locale } from '@/shared/i18n/config';
import { localizedPath } from '@/shared/i18n/localized-path';
import { buttonClassName } from '@/shared/ui/button';
import { CheckIcon } from '@/shared/ui/icons';
import { formatCount, formatPrice } from '@/shared/utils/format-price';
import { normalizePhone } from '../lib/validation';
import type { RegistrationForm, RegistrationResponse } from '../types';
import type { RegisterDictionary } from './register-gym-form';

function Section({
  title,
  onEdit,
  editLabel,
  children,
  wide = false,
}: {
  title: string;
  onEdit: () => void;
  editLabel: string;
  children: React.ReactNode;
  /** Spans both columns when the review shows two. */
  wide?: boolean;
}) {
  return (
    <section
      className={`min-w-0 border border-white/10 bg-[#111] p-4 sm:px-5 ${wide ? '@lg:col-span-2' : ''}`}
    >
      <div className="flex items-center justify-between gap-4">
        <h3 className="font-heading text-base font-medium tracking-[0.04em] text-white uppercase sm:text-lg @lg:text-base">
          {title}
        </h3>
        <button
          type="button"
          onClick={onEdit}
          className="text-brand-400 hover:text-brand-300 focus-visible:outline-brand-400 -mr-1 min-h-6 px-1 text-xs font-bold tracking-[0.12em] uppercase hover:underline focus-visible:outline-2"
        >
          {editLabel}
          <span className="sr-only">: {title}</span>
        </button>
      </div>
      <div className="mt-2">{children}</div>
    </section>
  );
}

/** Label above value, two columns (three in a full-width section where there is room). */
/** Term, value and whether it needs the full width (long values such as email addresses). */
type Row = [term: string, value: string, full?: boolean];

const Rows = ({ rows, wide = false }: { rows: Row[]; wide?: boolean }) => (
  <dl className={`grid grid-cols-2 gap-x-5 gap-y-2 text-sm ${wide ? '@lg:grid-cols-3' : ''}`}>
    {rows.map(([term, value, full]) => (
      <div key={term} className={`min-w-0 ${full ? 'col-span-full' : ''}`}>
        <dt className="text-xs text-white/50">{term}</dt>
        <dd className="mt-0.5 break-words text-white">{value}</dd>
      </div>
    ))}
  </dl>
);

/** Step 5: everything entered, by section, with Edit links. The password is left out. */
export function ReviewStep({
  form,
  pkg,
  locale,
  t,
  pricing,
  onEdit,
  submitError,
}: {
  form: RegistrationForm;
  pkg: PlatformPackage | undefined;
  locale: Locale;
  t: RegisterDictionary;
  pricing: PricingDictionary;
  onEdit: (step: number) => void;
  submitError?: string;
}) {
  const none = t.review.notProvided;
  const limit = (value: number | null) =>
    value === null ? pricing.card.unlimited : formatCount(value, locale);
  return (
    <div className="@container">
      <div className="grid gap-3 @lg:grid-cols-2">
        {submitError && (
          <p
            role="alert"
            className="border-l-4 border-red-400 bg-red-400/10 px-4 py-3 text-sm text-red-200 @lg:col-span-2"
          >
            {submitError}
          </p>
        )}
        <Section title={t.steps.gym} onEdit={() => onEdit(0)} editLabel={t.review.edit}>
          <Rows
            rows={[
              [t.gym.name, form.gym.name],
              [t.gym.code, form.gym.code],
              [t.gym.contactEmail, form.gym.contactEmail || none, true],
              [t.gym.contactPhone, normalizePhone(form.gym.contactPhone) || none, true],
            ]}
          />
        </Section>
        <Section title={t.steps.owner} onEdit={() => onEdit(1)} editLabel={t.review.edit}>
          <Rows
            rows={[
              [t.owner.fullName, form.owner.fullName, true],
              [t.owner.email, form.owner.email, true],
              [t.owner.phone, normalizePhone(form.owner.phone), true],
            ]}
          />
        </Section>
        <Section title={t.steps.package} onEdit={() => onEdit(2)} editLabel={t.review.edit} wide>
          {pkg ? (
            <Rows
              wide
              rows={[
                [t.package.title, pkg.name],
                [
                  pricing.compare.price,
                  `${formatPrice(pkg.price, pkg.currency, locale)} ${pricing.periods[pkg.billingPeriod]}`,
                ],
                [pricing.card.branches, limit(pkg.maxBranches)],
                [pricing.card.members, limit(pkg.maxMembers)],
                [pricing.card.trainers, limit(pkg.maxTrainers)],
                [
                  pricing.card.aiTitle,
                  pkg.aiCapabilities.length > 0 ? pkg.aiCapabilities.join(', ') : pricing.card.noAi,
                ],
                ...(pkg.aiMonthlyRequestLimit !== null
                  ? ([
                      [
                        pricing.compare.aiRequests,
                        pkg.aiMonthlyRequestLimit === 'unlimited'
                          ? pricing.card.unlimited
                          : formatCount(pkg.aiMonthlyRequestLimit, locale),
                      ],
                    ] as [string, string][])
                  : []),
              ]}
            />
          ) : (
            <p className="text-sm text-red-300">{t.package.required}</p>
          )}
        </Section>
        <Section title={t.steps.branches} onEdit={() => onEdit(3)} editLabel={t.review.edit} wide>
          <ol className="grid gap-3 text-sm @lg:grid-cols-2">
            {form.branches.map((branch, index) => (
              <li key={branch.key} className="border-l-2 border-white/15 pl-4">
                <p className="font-semibold text-white">
                  {index + 1}. {branch.name}
                </p>
                <p className="text-white/65">
                  {[branch.area, branch.city].filter(Boolean).join(', ')}
                </p>
                {branch.phone && <p className="text-white/55">{normalizePhone(branch.phone)}</p>}
              </li>
            ))}
          </ol>
        </Section>
        {/* Wide screens show these next steps in the photo panel beside the form. */}
        <section className="border-l-brand-400 border-l-4 bg-[#111] p-4 sm:px-5 lg:hidden @lg:col-span-2">
          <h3 className="font-heading text-xl font-medium tracking-[0.02em] text-white uppercase">
            {t.review.next.title}
          </h3>
          <NextSteps t={t} />
        </section>
      </div>
    </div>
  );
}

function NextSteps({ t }: { t: RegisterDictionary }) {
  return (
    <ol className="mt-3 space-y-2 text-sm text-white/70">
      {[t.review.next.approval, t.review.next.payment, t.review.next.setup].map((step, index) => (
        <li key={step} className="flex gap-3">
          <span className="font-heading text-brand-400 shrink-0">{index + 1}.</span>
          {step}
        </li>
      ))}
    </ol>
  );
}

/** After submission: the status the backend returned, and what happens next. Nothing is implied. */
export function RegistrationSuccess({
  response,
  gymName,
  gymCode,
  locale,
  t,
}: {
  response: RegistrationResponse;
  gymName: string;
  gymCode: string;
  locale: Locale;
  t: RegisterDictionary;
}) {
  const s = t.success;
  const headingRef = useRef<HTMLHeadingElement>(null);
  // Announce the result: move focus to it and bring it into view.
  useEffect(() => {
    headingRef.current?.focus();
    headingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, []);
  return (
    <div
      role="status"
      className="border-l-brand-400 border border-l-4 border-white/10 bg-[#111] p-6 sm:p-10"
    >
      <span className="bg-brand-400 grid size-12 place-items-center text-black">
        <CheckIcon className="size-6" />
      </span>
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="font-heading mt-5 text-3xl font-semibold tracking-[0.01em] text-white uppercase focus:outline-none sm:text-4xl"
      >
        {s.title}
      </h2>
      <p className="mt-3 max-w-2xl text-white/75">
        {s.body.replace('{gym}', gymName).replace('{code}', gymCode)}
      </p>
      <dl className="mt-6 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[8rem_1fr]">
        <dt className="text-white/50">{s.status}</dt>
        <dd className="text-white">{s.statuses[response.status] ?? response.status}</dd>
        <dt className="text-white/50">{s.reference}</dt>
        <dd className="break-all text-white">{response.registrationId}</dd>
      </dl>
      <div className="mt-8">
        <h3 className="font-heading text-xl font-medium text-white uppercase">
          {t.review.next.title}
        </h3>
        <NextSteps t={t} />
      </div>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        {response.nextStep ? (
          <a
            href={response.nextStep.url}
            className={buttonClassName({ variant: 'primary', size: 'lg' })}
          >
            {response.nextStep.label}
          </a>
        ) : (
          <Link
            href={localizedPath(locale, publicRoutes.login)}
            className={buttonClassName({ variant: 'primary', size: 'lg' })}
          >
            {s.signIn}
          </Link>
        )}
        <Link
          href={localizedPath(locale, publicRoutes.home)}
          className={buttonClassName({ variant: 'outline', size: 'lg' })}
        >
          {s.home}
        </Link>
      </div>
    </div>
  );
}
