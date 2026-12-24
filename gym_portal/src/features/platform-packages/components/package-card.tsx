import Link from 'next/link';
import { publicRoutes } from '@/shared/config/routes';
import type { Locale } from '@/shared/i18n/config';
import type { PublicDictionary } from '@/shared/i18n/get-dictionary';
import { localizedPath } from '@/shared/i18n/localized-path';
import { buttonClassName } from '@/shared/ui/button';
import { CheckIcon, SparklesIcon } from '@/shared/ui/icons';
import { formatCount, formatPrice } from '@/shared/utils/format-price';
import type { PlatformPackage } from '../types';

export type PricingDictionary = PublicDictionary['pricing'];

/** Registration link for a package (the existing `?package=` convention of the register flow). */
export const registerHref = (locale: Locale, pkg: PlatformPackage) =>
  `${localizedPath(locale, publicRoutes.registerGym)}?package=${encodeURIComponent(pkg.id)}`;

/** A limit as shown to visitors: null is the backend's explicit "unlimited"; 0 stays 0. */
export const limitLabel = (value: number | null, locale: Locale, unlimited: string) =>
  value === null ? unlimited : formatCount(value, locale);

/**
 * One platform subscription package. Everything shown comes from `pkg`: name, price and period,
 * limits, AI features and allowance, other features. A badge only appears when the backend marks
 * the package as featured.
 */
export function PackageCard({
  pkg,
  locale,
  t,
  periods,
  headingLevel = 'h3',
}: {
  pkg: PlatformPackage;
  locale: Locale;
  t: PricingDictionary['card'];
  periods: PricingDictionary['periods'];
  headingLevel?: 'h2' | 'h3';
}) {
  const Heading = headingLevel;
  const limits = [
    { label: t.branches, value: pkg.maxBranches },
    { label: t.members, value: pkg.maxMembers },
    { label: t.trainers, value: pkg.maxTrainers },
  ];
  const aiAllowance =
    pkg.aiMonthlyRequestLimit === 'unlimited'
      ? t.aiRequestsUnlimited
      : pkg.aiMonthlyRequestLimit === null
        ? null
        : t.aiRequests.replace('{count}', formatCount(pkg.aiMonthlyRequestLimit, locale));

  return (
    <article
      className={`group relative flex h-full flex-col border bg-[#161616] p-5 motion-safe:transition-colors min-[360px]:p-7 lg:p-8 ${pkg.isFeatured ? 'border-brand-400' : 'border-white/10 hover:border-white/20'}`}
    >
      <span
        aria-hidden="true"
        className={`bg-brand-400 absolute inset-x-0 -top-px h-1 origin-left motion-safe:transition-transform motion-safe:duration-500 ${pkg.isFeatured ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}`}
      />
      {pkg.isFeatured && (
        <p className="bg-brand-400 absolute -top-3 right-6 px-3 py-1 text-[11px] font-bold tracking-[0.14em] text-black uppercase">
          {t.featured}
        </p>
      )}

      <Heading className="text-brand-400 text-xs font-bold tracking-[0.16em] uppercase">
        {pkg.name}
      </Heading>
      <p className="mt-4 flex flex-wrap items-baseline gap-x-2">
        <span className="font-heading text-[2.25rem] leading-none font-medium tracking-[0.01em] text-white min-[360px]:text-[2.75rem]">
          {formatPrice(pkg.price, pkg.currency, locale)}
        </span>
        <span className="text-sm text-white/50">{periods[pkg.billingPeriod]}</span>
      </p>
      {pkg.description && (
        <p className="mt-4 text-sm leading-relaxed text-white/55">{pkg.description}</p>
      )}

      <dl className="mt-7 grid grid-cols-1 border-y border-white/10 min-[360px]:grid-cols-3">
        {limits.map(({ label, value }, index) => (
          <div
            key={label}
            className={`flex items-center justify-between gap-3 py-3 min-[360px]:flex-col-reverse min-[360px]:items-start min-[360px]:justify-start min-[360px]:gap-1 min-[360px]:py-4 ${index > 0 ? 'border-t border-white/10 min-[360px]:border-t-0 min-[360px]:border-l min-[360px]:pl-4' : ''}`}
          >
            <dt className="text-[10px] font-bold tracking-[0.14em] text-white/45 uppercase">
              {label}
            </dt>
            <dd
              className={`font-heading flex h-6 items-end leading-none font-medium text-white ${value === null ? 'text-base tracking-[0.06em] uppercase' : 'text-2xl'}`}
            >
              {limitLabel(value, locale, t.unlimited)}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-6">
        <p className="flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-white/50 uppercase">
          <SparklesIcon className="text-brand-400 size-4" />
          {t.aiTitle}
        </p>
        {pkg.aiCapabilities.length > 0 ? (
          <ul className="mt-3 space-y-2 text-sm text-white/80">
            {pkg.aiCapabilities.map((capability) => (
              <li key={capability} className="flex items-center gap-3">
                <span aria-hidden="true" className="bg-brand-400 size-1.5 shrink-0" />
                {capability}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-white/45">{t.noAi}</p>
        )}
        {aiAllowance && <p className="text-brand-200 mt-3 text-sm">{aiAllowance}</p>}
      </div>

      {pkg.features.length > 0 && (
        <div className="mt-6">
          <p className="text-[11px] font-bold tracking-[0.14em] text-white/50 uppercase">
            {t.features}
          </p>
          <ul className="mt-3 space-y-2 text-sm text-white/75">
            {pkg.features.map((feature) => (
              <li key={feature} className="flex gap-3">
                <CheckIcon className="text-brand-400 mt-0.5 size-4 shrink-0" />
                {feature}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-auto pt-8">
        <Link
          href={registerHref(locale, pkg)}
          className={buttonClassName({
            variant: pkg.isFeatured ? 'primary' : 'brandOutline',
            size: 'lg',
            className: 'w-full',
          })}
        >
          {t.cta}
          <span className="sr-only">: {pkg.name}</span>
        </Link>
      </div>
    </article>
  );
}

export function PackageCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="space-y-5 border border-white/10 bg-[#161616] p-5 motion-safe:animate-pulse min-[360px]:p-7"
    >
      <div className="h-3 w-1/3 bg-white/10" />
      <div className="h-10 w-2/3 bg-white/10" />
      <div className="h-16 bg-white/5" />
      <div className="h-20 bg-white/5" />
      <div className="h-[52px] bg-white/5" />
    </div>
  );
}
