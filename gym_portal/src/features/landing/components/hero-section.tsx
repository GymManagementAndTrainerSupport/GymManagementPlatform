import Image from 'next/image';
import Link from 'next/link';
import { publicRoutes } from '@/shared/config/routes';
import type { Locale } from '@/shared/i18n/config';
import type { PublicDictionary } from '@/shared/i18n/get-dictionary';
import { localizedPath } from '@/shared/i18n/localized-path';
import { buttonClassName } from '@/shared/ui/button';
import { Container } from '@/shared/ui/container';
import {
  ActivityIcon,
  CompassIcon,
  CreditCardIcon,
  UserCheckIcon,
  type IconComponent,
} from '@/shared/ui/icons';
import heroImage from '../assets/hero-trainer-coaching.jpg';

type HeroDictionary = PublicDictionary['home']['hero'];

// Same order as `hero.highlights` in the dictionaries.
const highlightIcons: IconComponent[] = [CompassIcon, UserCheckIcon, ActivityIcon, CreditCardIcon];

// Full-bleed photo hero with a large centred headline, followed by a black band of platform
// highlights (the inspiration's counter row, without invented numbers).
// The section pulls itself up under the transparent sticky header (-mt = header height).
export function HeroSection({ locale, t }: { locale: Locale; t: HeroDictionary }) {
  return (
    <section aria-labelledby="hero-title" className="-mt-16 lg:-mt-20">
      <div className="relative isolate flex min-h-[100svh] items-center overflow-hidden">
        <Image
          src={heroImage}
          alt={t.imageAlt}
          fill
          preload
          placeholder="blur"
          sizes="100vw"
          className="-z-20 object-cover object-[55%_35%]"
        />
        {/* Darken the photo so white text stays readable, and fade into the band below. */}
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-black/65" />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-black/70 to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 -z-10 h-56 bg-gradient-to-t from-black to-transparent"
        />

        <Container className="pt-32 pb-24 text-center lg:pt-40 lg:pb-32">
          <h1
            id="hero-title"
            className="mx-auto max-w-6xl text-[2.75rem] leading-[1.02] font-black tracking-[-0.02em] text-white sm:text-6xl lg:text-7xl xl:text-[5.5rem]"
          >
            <span className="block">{t.titleLead}</span>
            <span className="block">{t.titleAccent}</span>
          </h1>

          <p className="mx-auto mt-8 max-w-3xl text-lg leading-relaxed text-balance text-white/80 sm:text-xl">
            {t.description}
          </p>

          <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
            <Link
              href={localizedPath(locale, publicRoutes.gyms)}
              className={buttonClassName({ variant: 'primary', size: 'lg' })}
            >
              {t.primaryCta}
            </Link>
            <Link
              href={localizedPath(locale, publicRoutes.registerGym)}
              className={buttonClassName({ variant: 'outline', size: 'lg' })}
            >
              {t.secondaryCta}
            </Link>
          </div>

          <p className="mt-10 text-xs font-bold tracking-[0.2em] text-white/60 uppercase">
            {t.statement}
          </p>
        </Container>
      </div>

      <div className="bg-black">
        <Container>
          <h2 className="sr-only">{t.highlightsLabel}</h2>
          <ul className="grid gap-x-8 gap-y-10 py-14 sm:grid-cols-2 lg:grid-cols-4 lg:py-20">
            {t.highlights.map((item, index) => {
              const Icon = highlightIcons[index] ?? CompassIcon;
              return (
                <li key={item.title} className="flex items-center gap-5">
                  <Icon className="text-brand-400 size-12 shrink-0" strokeWidth={1.4} />
                  <div>
                    <p className="text-xl leading-tight font-extrabold text-white">{item.title}</p>
                    <p className="mt-1.5 text-[15px] leading-snug text-white/55">{item.text}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </Container>
      </div>
    </section>
  );
}
