import Link from 'next/link';
import { Suspense } from 'react';
import {
  getActivePlatformPackages,
  PackageCard,
  PackageCardSkeleton,
} from '@/features/platform-packages';
import { publicRoutes } from '@/shared/config/routes';
import type { Locale } from '@/shared/i18n/config';
import type { PublicDictionary } from '@/shared/i18n/get-dictionary';
import { localizedPath } from '@/shared/i18n/localized-path';
import { buttonClassName } from '@/shared/ui/button';
import { Container } from '@/shared/ui/container';
import { ArrowRightIcon, CreditCardIcon } from '@/shared/ui/icons';
import { EmptyState, SectionHeader, sectionSpacing } from './section-parts';

type PricingDictionary = PublicDictionary['home']['pricing'];

// Below `lg` the cards sit in one swipeable row, centred one at a time. Where the browser
// supports scroll-driven animations, the centred card is full size and its neighbours shrink
// and dim as they move away (`animate-coverflow`, tracking the row's own scroll). From `lg` up:
// three columns.
const rowClassName =
  '-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-[11vw] pt-2 pb-4 [scrollbar-width:none] sm:-mx-6 sm:px-[20vw] md:px-[25vw] lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-6 lg:overflow-visible lg:p-0 [&::-webkit-scrollbar]:hidden';
const itemClassName = 'w-[78vw] shrink-0 snap-center sm:w-[60vw] md:w-[50vw] lg:w-auto';
const coverflowClassName =
  'max-lg:scroll-driven:animate-coverflow max-lg:scroll-driven:[animation-timeline:view(inline)]';

async function PackageList({ locale, t }: { locale: Locale; t: PricingDictionary }) {
  const { packages } = await getActivePlatformPackages(3);

  if (packages.length === 0) {
    return (
      <EmptyState
        icon={<CreditCardIcon className="size-6" />}
        title={t.empty.title}
        description={t.empty.description}
      />
    );
  }

  return (
    <>
      <ul aria-label={t.listLabel} className={rowClassName}>
        {packages.map((pkg) => (
          <li key={pkg.id} className={`${itemClassName} ${coverflowClassName}`}>
            <PackageCard pkg={pkg} locale={locale} t={t.card} periods={t.periods} />
          </li>
        ))}
      </ul>
      {packages.length > 1 && (
        <p
          aria-hidden="true"
          className="mt-4 flex items-center justify-center gap-3 text-[11px] font-bold tracking-[0.16em] text-white/40 uppercase lg:hidden"
        >
          <ArrowRightIcon className="size-3.5 rotate-180" />
          {t.swipeHint}
          <ArrowRightIcon className="size-3.5" />
        </p>
      )}
    </>
  );
}

// Platform subscription packages for gym businesses (not gym membership plans).
export function PricingPreview({ locale, t }: { locale: Locale; t: PricingDictionary }) {
  const allHref = localizedPath(locale, publicRoutes.pricing);

  return (
    <section
      aria-labelledby="pricing-title"
      className={`overflow-x-clip bg-black ${sectionSpacing}`}
    >
      <Container>
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeader
            id="pricing-title"
            eyebrow={t.eyebrow}
            title={t.title}
            description={t.description}
          />
          <div className="hidden shrink-0 sm:block">
            <Link href={allHref} className={buttonClassName({ variant: 'outline', size: 'lg' })}>
              {t.viewAll}
            </Link>
          </div>
        </div>

        <div className="mt-12 lg:mt-14">
          <Suspense
            fallback={
              <div className={rowClassName}>
                {[0, 1, 2].map((index) => (
                  <div key={index} className={itemClassName}>
                    <PackageCardSkeleton />
                  </div>
                ))}
              </div>
            }
          >
            <PackageList locale={locale} t={t} />
          </Suspense>
        </div>

        <Link
          href={allHref}
          className={buttonClassName({
            variant: 'outline',
            size: 'lg',
            className: 'mt-8 w-full sm:hidden',
          })}
        >
          {t.viewAll}
        </Link>
      </Container>
    </section>
  );
}
