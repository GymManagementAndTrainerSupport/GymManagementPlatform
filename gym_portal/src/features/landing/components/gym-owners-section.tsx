import Image from 'next/image';
import Link from 'next/link';
import { publicRoutes } from '@/shared/config/routes';
import type { Locale } from '@/shared/i18n/config';
import type { PublicDictionary } from '@/shared/i18n/get-dictionary';
import { localizedPath } from '@/shared/i18n/localized-path';
import { buttonClassName } from '@/shared/ui/button';
import { Container } from '@/shared/ui/container';
import { ArrowRightIcon } from '@/shared/ui/icons';
import gymFloorImage from '../assets/owners-gym-floor.jpg';
import { SectionHeader } from './section-parts';

type OwnersDictionary = PublicDictionary['home']['owners'];

// Full-bleed gym photo. On desktop a black panel with a slanted, green-edged right side
// carries the content (the slant echoes the audience cards); on phones the photo sits on
// top with the same slanted edge at its bottom.
export function GymOwnersSection({ locale, t }: { locale: Locale; t: OwnersDictionary }) {
  return (
    <section aria-labelledby="owners-title" className="relative isolate overflow-hidden bg-black">
      <div className="relative aspect-[16/10] sm:aspect-[2/1] lg:absolute lg:inset-y-0 lg:right-0 lg:left-[30%] lg:aspect-auto">
        <Image
          src={gymFloorImage}
          alt={t.imageAlt}
          fill
          placeholder="blur"
          sizes="(min-width: 1024px) 70vw, 100vw"
          className="object-cover object-[65%_60%]"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-black/30" />

        {/* Phones: slanted bottom edge with a green stripe. */}
        <div
          aria-hidden="true"
          className="bg-brand-400 absolute inset-x-0 bottom-0 h-14 [clip-path:polygon(0_100%,100%_0,100%_100%)] lg:hidden"
        >
          <div className="absolute inset-0 bg-black [clip-path:polygon(0_100%,100%_8px,100%_100%)]" />
        </div>
      </div>

      {/* Desktop: black panel with a slanted, green-edged right side. */}
      <div
        aria-hidden="true"
        className="bg-brand-400 absolute inset-y-0 left-0 hidden w-[72%] [clip-path:polygon(0_0,100%_0,80%_100%,0_100%)] lg:block xl:w-[62%]"
      >
        <div className="absolute -inset-y-px right-0 -left-px bg-black [clip-path:polygon(0_0,calc(100%_-_14px)_0,calc(80%_-_14px)_100%,0_100%)]" />
      </div>

      <Container className="relative pt-6 pb-20 sm:pb-24 lg:py-28 xl:py-32">
        <div className="lg:max-w-[32rem]">
          <SectionHeader
            id="owners-title"
            eyebrow={t.eyebrow}
            title={t.title}
            description={t.description}
          />

          <ul className="mt-8 grid border-t border-white/10 sm:grid-cols-2 sm:gap-x-8">
            {t.points.map((point) => (
              <li
                key={point}
                className="flex items-center gap-3 border-b border-white/10 py-3.5 text-[15px] text-white/80"
              >
                <span aria-hidden="true" className="bg-brand-400 size-1.5 shrink-0" />
                {point}
              </li>
            ))}
          </ul>

          <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-8">
            <Link
              href={localizedPath(locale, publicRoutes.registerGym)}
              className={buttonClassName({ variant: 'primary', size: 'lg' })}
            >
              {t.primaryCta}
            </Link>
            <Link
              href={localizedPath(locale, publicRoutes.pricing)}
              className="group hover:text-brand-300 focus-visible:outline-brand-400 inline-flex min-h-11 items-center justify-center gap-2 rounded text-[13px] font-bold tracking-[0.1em] text-white/80 uppercase focus-visible:outline-2 focus-visible:outline-offset-4 sm:justify-start"
            >
              {t.secondaryCta}
              <ArrowRightIcon className="size-4 group-hover:translate-x-1 motion-safe:transition-transform" />
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
