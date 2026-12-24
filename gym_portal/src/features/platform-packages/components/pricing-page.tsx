import Image from 'next/image';
import { connection } from 'next/server';
import { Suspense } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { Container } from '@/shared/ui/container';
import { CreditCardIcon } from '@/shared/ui/icons';
import { getActivePlatformPackages } from '../api/platform-packages-api';
import heroImage from '../assets/pricing-hero.jpg';
import { PackageCardSkeleton, type PricingDictionary } from './package-card';
import { PricingCatalog } from './pricing-catalog';
import { PricingRetry } from './pricing-retry';

/** Compact page header: dark photo under the transparent navbar, title and a short note. */
export function PricingHero({ t }: { t: PricingDictionary }) {
  return (
    <section
      aria-labelledby="pricing-title"
      className="relative isolate -mt-16 overflow-hidden lg:-mt-20"
    >
      <Image
        src={heroImage}
        alt=""
        fill
        preload
        placeholder="blur"
        sizes="100vw"
        className="-z-20 object-cover object-[50%_60%] grayscale"
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-black/80" />
      <Container className="pt-28 pb-12 sm:pt-32 lg:pt-36 lg:pb-14">
        <p className="text-brand-400 text-sm font-bold tracking-[0.12em] uppercase">
          {t.hero.eyebrow}
        </p>
        <h1
          id="pricing-title"
          className="font-heading mt-3 max-w-3xl text-[2.25rem] leading-[1.05] font-semibold tracking-[0.01em] text-balance text-white uppercase sm:text-5xl lg:text-6xl"
        >
          {t.hero.title}
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/70 sm:text-lg">
          {t.hero.description}
        </p>
      </Container>
    </section>
  );
}

function Notice({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="border-l-brand-400 flex flex-col items-start gap-5 border border-l-4 border-white/10 bg-[#141414] px-6 py-10 sm:flex-row sm:items-center sm:px-8">
      <span className="bg-brand-400 grid size-12 shrink-0 place-items-center text-black">
        <CreditCardIcon className="size-6" />
      </span>
      <div className="flex-1">
        <h2 className="font-heading text-2xl font-medium tracking-[0.03em] text-white uppercase">
          {title}
        </h2>
        <p className="mt-1.5 text-sm text-white/60">{description}</p>
      </div>
      {children}
    </div>
  );
}

/**
 * Active packages for the page. Rendered per request so a failed load can be retried; successful
 * loads are cached (see getActivePlatformPackages).
 */
async function PricingContent({ locale, t }: { locale: Locale; t: PricingDictionary }) {
  await connection();
  let packages;
  try {
    packages = await getActivePlatformPackages();
  } catch (error) {
    console.error('Platform packages failed to load', error);
    return (
      <div role="alert">
        <Notice title={t.error.title} description={t.error.description}>
          <PricingRetry label={t.error.retry} busyLabel={`${t.error.retry}…`} />
        </Notice>
      </div>
    );
  }
  if (packages.length === 0)
    return <Notice title={t.empty.title} description={t.empty.description} />;
  return <PricingCatalog packages={packages} locale={locale} t={t} />;
}

/** The /pricing page body below the hero. */
export function PricingSection({ locale, t }: { locale: Locale; t: PricingDictionary }) {
  return (
    <section aria-label={t.listLabel} className="bg-black pt-12 pb-20 lg:pt-16 lg:pb-28">
      <Container>
        <Suspense
          fallback={
            <div aria-busy="true">
              <div className="h-[104px] border border-white/10 bg-[#111]" />
              <div className="mt-12 grid grid-cols-1 gap-6 pt-3 md:grid-cols-2 lg:grid-cols-3">
                {[0, 1, 2].map((index) => (
                  <PackageCardSkeleton key={index} />
                ))}
              </div>
            </div>
          }
        >
          <PricingContent locale={locale} t={t} />
        </Suspense>
        <p className="mt-12 max-w-2xl text-sm text-white/45">{t.note}</p>
      </Container>
    </section>
  );
}
