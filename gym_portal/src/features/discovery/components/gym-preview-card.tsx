import Image from 'next/image';
import Link from 'next/link';
import { publicRoutes } from '@/shared/config/routes';
import type { Locale } from '@/shared/i18n/config';
import type { PublicDictionary } from '@/shared/i18n/get-dictionary';
import { localizedPath } from '@/shared/i18n/localized-path';
import { ChevronRightIcon, DumbbellIcon, MapPinIcon } from '@/shared/ui/icons';
import { formatPrice } from '@/shared/utils/format-price';
import type { GymPreview } from '../types';

type DiscoveryDictionary = PublicDictionary['home']['discovery'];

// Public listing tile for one gym: the photo fills the tile and the details sit on a dark
// gradient over it. The whole tile links to the gym's public profile.
export function GymPreviewCard({
  gym,
  locale,
  t,
  periods,
}: {
  gym: GymPreview;
  locale: Locale;
  t: DiscoveryDictionary['card'];
  periods: DiscoveryDictionary['periods'];
}) {
  const location = [gym.location.area, gym.location.city].filter(Boolean).join(', ');
  const membership = gym.startingMembership;

  return (
    <article className="group has-[a:focus-visible]:outline-brand-400 relative isolate flex aspect-[4/5] flex-col justify-end overflow-hidden bg-[#161616] has-[a:focus-visible]:outline-2 has-[a:focus-visible]:-outline-offset-2 lg:has-[a:focus-visible]:outline-offset-4">
      {gym.coverImageUrl ? (
        <Image
          src={gym.coverImageUrl}
          alt=""
          fill
          sizes="(min-width: 1024px) 400px, (min-width: 768px) 56vw, (min-width: 640px) 64vw, 86vw"
          className="-z-20 object-cover brightness-[0.8] group-hover:scale-[1.05] group-hover:brightness-95 motion-safe:transition motion-safe:duration-700"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-20 grid place-items-center bg-[repeating-linear-gradient(135deg,#1a1a1a_0_14px,#141414_14px_28px)] pb-24 text-white/15"
        >
          <DumbbellIcon className="size-20" strokeWidth={1} />
        </div>
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/55 to-transparent to-75%"
      />

      {!gym.coverImageUrl && !gym.logoUrl && (
        <p className="absolute top-5 left-5 text-[11px] font-bold tracking-[0.16em] text-white/40 uppercase">
          {t.noImage}
        </p>
      )}

      {gym.logoUrl && (
        <div className="absolute top-5 left-5 size-12 overflow-hidden border border-white/20 bg-black">
          <Image src={gym.logoUrl} alt="" fill sizes="48px" className="object-cover" />
        </div>
      )}

      {membership && (
        <p className="absolute top-0 right-0 bg-black/80 px-4 py-3 text-right backdrop-blur-sm">
          <span className="block text-[10px] font-bold tracking-[0.18em] text-white/50 uppercase">
            {t.startingFrom}
          </span>
          <span className="font-heading mt-0.5 block text-xl leading-tight font-medium tracking-[0.02em] text-white">
            {formatPrice(membership.amount, membership.currency, locale)}
          </span>
          <span className="block text-xs text-white/55">{periods[membership.period]}</span>
        </p>
      )}

      <div className="p-6">
        {gym.services.length > 0 && (
          <p className="text-brand-400 truncate text-[11px] font-bold tracking-[0.14em] uppercase">
            <span className="sr-only">{t.services}: </span>
            {gym.services.slice(0, 2).join(' · ')}
          </p>
        )}

        <div className="mt-2 flex items-end justify-between gap-4">
          <div className="min-w-0">
            <h3 className="font-heading text-[1.75rem] leading-none font-medium tracking-[0.02em] text-white uppercase">
              {gym.name}
            </h3>
            {location && (
              <p className="mt-2.5 flex items-center gap-1.5 text-sm text-white/70">
                <MapPinIcon className="text-brand-400 size-4 shrink-0" />
                {location}
              </p>
            )}
          </div>
          <Link
            href={localizedPath(locale, publicRoutes.gymDetails(gym.slug))}
            aria-label={`${t.viewDetails}: ${gym.name}`}
            className="group-hover:bg-brand-400 grid size-11 shrink-0 place-items-center bg-white/10 text-white backdrop-blur-sm group-hover:text-black after:absolute after:inset-0 after:content-[''] focus-visible:outline-none motion-safe:transition-colors"
          >
            <ChevronRightIcon className="size-5" strokeWidth={2.25} />
          </Link>
        </div>

        {/* Facilities: always shown on touch screens; revealed on hover/focus with a mouse. */}
        {gym.facilities.length > 0 && (
          <div className="grid grid-rows-[1fr] motion-safe:transition-[grid-template-rows] motion-safe:duration-300 pointer-fine:grid-rows-[0fr] pointer-fine:group-hover:grid-rows-[1fr] pointer-fine:group-has-[a:focus-visible]:grid-rows-[1fr]">
            <div className="overflow-hidden">
              <p className="mt-4 border-t border-white/15 pt-4 text-[13px] leading-relaxed text-white/60">
                <span className="font-semibold text-white/80">{t.facilities}: </span>
                {gym.facilities.slice(0, 3).join(' · ')}
              </p>
            </div>
          </div>
        )}
      </div>

      <span
        aria-hidden="true"
        className="bg-brand-400 absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 group-hover:scale-x-100 motion-safe:transition-transform motion-safe:duration-500"
      />
    </article>
  );
}

export function GymPreviewCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex aspect-[4/5] flex-col justify-end gap-3 bg-[#161616] p-6 motion-safe:animate-pulse"
    >
      <div className="h-3 w-1/3 bg-white/10" />
      <div className="h-7 w-2/3 bg-white/10" />
      <div className="h-4 w-1/2 bg-white/5" />
    </div>
  );
}
