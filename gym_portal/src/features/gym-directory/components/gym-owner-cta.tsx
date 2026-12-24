import Link from 'next/link';
import { publicRoutes } from '@/shared/config/routes';
import type { Locale } from '@/shared/i18n/config';
import { localizedPath } from '@/shared/i18n/localized-path';
import { buttonClassName } from '@/shared/ui/button';
import { Container } from '@/shared/ui/container';
import { ArrowRightIcon, BuildingIcon } from '@/shared/ui/icons';
import type { GymsDictionary } from './gym-card';

// Compact band for gym owners after the results: separate from the search, easy to skip.
export function GymOwnerCta({ locale, t }: { locale: Locale; t: GymsDictionary }) {
  return (
    <section
      aria-labelledby="gym-owner-cta-title"
      className="border-t border-white/10 bg-[#121212] py-14 lg:py-16"
    >
      <Container>
        <div className="border-l-brand-400 flex flex-col gap-6 border-l-4 pl-6 md:flex-row md:items-center md:justify-between md:gap-10 lg:pl-8">
          <div className="flex gap-5">
            <span className="bg-brand-400 hidden size-12 shrink-0 place-items-center text-black sm:grid">
              <BuildingIcon className="size-6" />
            </span>
            <div>
              <p className="text-brand-400 text-xs font-bold tracking-[0.16em] uppercase">
                {t.ownerCta.eyebrow}
              </p>
              <h2
                id="gym-owner-cta-title"
                className="font-heading mt-2 text-3xl leading-tight font-semibold tracking-[0.01em] text-white uppercase sm:text-4xl"
              >
                {t.ownerCta.title}
              </h2>
              <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-white/60">
                {t.ownerCta.description}
              </p>
            </div>
          </div>
          <Link
            href={localizedPath(locale, publicRoutes.registerGym)}
            className={buttonClassName({
              variant: 'primary',
              size: 'lg',
              className: 'w-full md:w-auto',
            })}
          >
            {t.ownerCta.cta}
            <ArrowRightIcon className="size-4" />
          </Link>
        </div>
      </Container>
    </section>
  );
}
