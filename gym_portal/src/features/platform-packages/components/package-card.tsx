import Link from 'next/link';
import { publicRoutes } from '@/shared/config/routes';
import type { Locale } from '@/shared/i18n/config';
import type { PublicDictionary } from '@/shared/i18n/get-dictionary';
import { localizedPath } from '@/shared/i18n/localized-path';
import { buttonClassName } from '@/shared/ui/button';
import { SparklesIcon } from '@/shared/ui/icons';
import { formatCount, formatPrice } from '@/shared/utils/format-price';
import type { PlatformPackage } from '../types';

type PricingDictionary = PublicDictionary['home']['pricing'];

// One platform subscription package for gym businesses. Everything shown comes from `pkg`.
// Squared card: name label, big condensed price, a three-cell limits strip, AI capabilities,
// and a green bar that sweeps across the top on hover.
export function PackageCard({
  pkg,
  locale,
  t,
  periods,
}: {
  pkg: PlatformPackage;
  locale: Locale;
  t: PricingDictionary['card'];
  periods: PricingDictionary['periods'];
}) {
  const limits = [
    { label: t.branches, value: pkg.maxBranches },
    { label: t.members, value: pkg.maxMembers },
    { label: t.trainers, value: pkg.maxTrainers },
  ];
  const registerHref = `${localizedPath(locale, publicRoutes.registerGym)}?package=${encodeURIComponent(pkg.id)}`;

  return (
    <article className="group relative flex h-full flex-col border border-white/10 bg-[#161616] p-7 hover:border-white/20 motion-safe:transition-colors lg:p-8">
      <span
        aria-hidden="true"
        className="bg-brand-400 absolute inset-x-0 -top-px h-1 origin-left scale-x-0 group-hover:scale-x-100 motion-safe:transition-transform motion-safe:duration-500"
      />

      <h3 className="text-brand-400 text-xs font-bold tracking-[0.16em] uppercase">{pkg.name}</h3>
      <p className="mt-4 flex flex-wrap items-baseline gap-x-2">
        <span className="font-heading text-[2.75rem] leading-none font-medium tracking-[0.01em] text-white">
          {formatPrice(pkg.price, pkg.currency, locale)}
        </span>
        <span className="text-sm text-white/50">{periods[pkg.billingPeriod]}</span>
      </p>
      {pkg.description && (
        <p className="mt-4 text-sm leading-relaxed text-white/55">{pkg.description}</p>
      )}

      <dl className="mt-7 grid grid-cols-3 border-y border-white/10">
        {limits.map(({ label, value }, index) => (
          <div
            key={label}
            className={`flex flex-col-reverse gap-1 py-4 ${index > 0 ? 'border-l border-white/10 pl-4' : ''}`}
          >
            <dt className="text-[10px] font-bold tracking-[0.14em] text-white/45 uppercase">
              {label}
            </dt>
            <dd
              className={`font-heading flex h-6 items-end leading-none font-medium text-white ${value === null ? 'text-base tracking-[0.06em] uppercase' : 'text-2xl'}`}
            >
              {value === null ? t.unlimited : formatCount(value, locale)}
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
      </div>

      <div className="mt-auto pt-8">
        <Link
          href={registerHref}
          className={buttonClassName({
            variant: 'brandOutline',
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
      className="space-y-5 border border-white/10 bg-[#161616] p-7 motion-safe:animate-pulse"
    >
      <div className="h-3 w-1/3 bg-white/10" />
      <div className="h-10 w-2/3 bg-white/10" />
      <div className="h-16 bg-white/5" />
      <div className="h-20 bg-white/5" />
      <div className="h-[52px] bg-white/5" />
    </div>
  );
}
