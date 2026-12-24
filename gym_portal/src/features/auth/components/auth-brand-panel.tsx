import Image from 'next/image';
import Link from 'next/link';
import { publicRoutes } from '@/shared/config/routes';
import type { Locale } from '@/shared/i18n/config';
import { localizedPath } from '@/shared/i18n/localized-path';
import { BrandLogo } from '@/shared/layout/public/brand-logo';
import photo from '../assets/sign-in.jpg';
import type { AuthDictionary } from './types';

/**
 * Branding beside every sign-in and recovery page. Wide screens: a photo panel with the
 * welcome message. Smaller screens: a slim bar only, so the form stays near the top.
 */
export function AuthBrandPanel({
  locale,
  t,
  homeLabel,
}: {
  locale: Locale;
  t: AuthDictionary;
  homeLabel: string;
}) {
  const home = localizedPath(locale, publicRoutes.home);
  const back = (
    <Link
      href={home}
      className="focus-visible:outline-brand-400 inline-flex min-h-11 items-center text-sm font-semibold text-white/70 hover:text-white focus-visible:outline-2"
    >
      ← {t.brand.back}
    </Link>
  );
  return (
    <>
      <header className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-3 sm:px-10 lg:hidden">
        <BrandLogo href={home} homeLabel={homeLabel} />
        {back}
      </header>
      <aside className="relative isolate hidden h-dvh overflow-hidden lg:sticky lg:top-0 lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-14">
        <Image
          src={photo}
          alt=""
          fill
          priority
          sizes="(min-width: 1024px) 45vw, 1px"
          className="-z-20 object-cover object-[50%_40%] grayscale"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/70 to-black/40"
        />
        <BrandLogo href={home} homeLabel={homeLabel} />
        <div className="max-w-md">
          <p className="text-brand-400 text-xs font-bold tracking-[0.14em] uppercase">
            {t.brand.eyebrow}
          </p>
          <p className="font-heading mt-3 text-5xl leading-[1.02] font-semibold tracking-[0.01em] uppercase xl:text-6xl">
            {t.brand.title}
          </p>
          <p className="mt-4 text-[15px] leading-relaxed text-white/75">{t.brand.body}</p>
          <div className="mt-8 border-t border-white/15 pt-4">{back}</div>
        </div>
      </aside>
    </>
  );
}
