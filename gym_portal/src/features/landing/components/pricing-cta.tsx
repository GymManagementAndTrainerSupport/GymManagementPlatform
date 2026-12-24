import Link from 'next/link';
import { publicRoutes } from '@/shared/config/routes';
import type { Locale } from '@/shared/i18n/config';
import type { PublicDictionary } from '@/shared/i18n/get-dictionary';
import { localizedPath } from '@/shared/i18n/localized-path';
import { buttonClassName } from '@/shared/ui/button';
import { Container } from '@/shared/ui/container';
import { ArrowRightIcon } from '@/shared/ui/icons';

// Short pointer to the /pricing page. The full package cards and comparison live there, not on Home.
export function PricingCta({
  locale,
  t,
}: {
  locale: Locale;
  t: PublicDictionary['home']['pricingCta'];
}) {
  return (
    <section
      aria-labelledby="pricing-cta-title"
      className="border-y border-white/10 bg-[#0b0b0b] py-14 lg:py-16"
    >
      <Container className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between md:gap-10">
        <div>
          <p className="text-brand-400 text-sm font-bold tracking-[0.12em] uppercase">
            {t.eyebrow}
          </p>
          <h2
            id="pricing-cta-title"
            className="font-heading mt-2 text-3xl leading-tight font-semibold tracking-[0.01em] text-white uppercase sm:text-4xl"
          >
            {t.title}
          </h2>
          <p className="mt-2 max-w-xl text-[15px] text-white/60">{t.description}</p>
        </div>
        <Link
          href={localizedPath(locale, publicRoutes.pricing)}
          className={buttonClassName({
            variant: 'outline',
            size: 'lg',
            className: 'w-full md:w-auto',
          })}
        >
          {t.cta}
          <ArrowRightIcon className="size-4" />
        </Link>
      </Container>
    </section>
  );
}
