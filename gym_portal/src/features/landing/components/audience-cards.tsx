import Image, { type StaticImageData } from 'next/image';
import Link from 'next/link';
import { publicRoutes } from '@/shared/config/routes';
import type { Locale } from '@/shared/i18n/config';
import type { PublicDictionary } from '@/shared/i18n/get-dictionary';
import { localizedPath } from '@/shared/i18n/localized-path';
import { ChevronRightIcon } from '@/shared/ui/icons';
import { SwipeCarousel, type SwipeCarouselLabels } from '@/shared/ui/swipe-carousel';
import membersImage from '../assets/audience-members.jpg';
import ownersImage from '../assets/audience-owners.jpg';
import trainersImage from '../assets/audience-trainers.jpg';

type Audiences = PublicDictionary['home']['intro']['audiences'];

// Each card leads to that audience's next *public* step (never into a private portal page).
const audiences: { key: keyof Audiences; image: StaticImageData; path: string }[] = [
  { key: 'owners', image: ownersImage, path: publicRoutes.registerGym },
  { key: 'trainers', image: trainersImage, path: publicRoutes.login },
  { key: 'members', image: membersImage, path: publicRoutes.gyms },
];

// Photo cards with a slanted bottom edge. A thin stripe runs along the slant (grey, green on
// hover) and the square arrow button sits beside the title, after the design inspiration.
// Below `lg` the cards form one swipeable, auto-advancing row; from `lg` up, three columns.
export function AudienceCards({
  locale,
  t,
  carousel,
}: {
  locale: Locale;
  t: Audiences;
  carousel: SwipeCarouselLabels;
}) {
  return (
    <SwipeCarousel labels={carousel}>
      {audiences.map(({ key, image, path }) => {
        const audience = t[key];
        return (
          <article
            key={key}
            // The focus ring sits inside the card below `lg`: the scrolling row would clip it.
            className="group has-[a:focus-visible]:outline-brand-400 relative flex h-full flex-col bg-[#0a0a0a] has-[a:focus-visible]:outline-2 has-[a:focus-visible]:-outline-offset-2 lg:has-[a:focus-visible]:outline-offset-4"
          >
            <div className="group-hover:bg-brand-400 relative aspect-[5/4] bg-zinc-700 [clip-path:polygon(0_0,100%_0,100%_84%,0_100%)] motion-safe:transition-colors motion-safe:duration-300">
              <div className="absolute -inset-px overflow-hidden [clip-path:polygon(0_0,100%_0,100%_calc(84%_-_6px),0_calc(100%_-_6px))]">
                <Image
                  src={image}
                  alt={audience.imageAlt}
                  fill
                  placeholder="blur"
                  sizes="(min-width: 1024px) 400px, (min-width: 768px) 56vw, (min-width: 640px) 64vw, 86vw"
                  className="object-cover brightness-[0.82] group-hover:scale-[1.04] group-hover:brightness-100 motion-safe:transition motion-safe:duration-700"
                />
              </div>
            </div>

            <div className="flex flex-1 flex-col px-7 pt-4 pb-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-brand-400 text-xs font-bold tracking-[0.14em] uppercase">
                    {audience.label}
                  </p>
                  <h3 className="font-heading mt-2 text-[1.75rem] leading-none font-medium tracking-[0.02em] text-white uppercase">
                    {audience.title}
                  </h3>
                </div>
                <Link
                  href={localizedPath(locale, path)}
                  aria-label={audience.action}
                  className="group-hover:bg-brand-400 grid size-11 shrink-0 place-items-center bg-zinc-800 text-white group-hover:text-black after:absolute after:inset-0 after:content-[''] focus-visible:outline-none motion-safe:transition-colors"
                >
                  <ChevronRightIcon className="size-5" strokeWidth={2.25} />
                </Link>
              </div>

              <p className="mt-4 text-[15px] leading-relaxed text-white/60">
                {audience.description}
              </p>

              <ul className="mt-6 space-y-3 border-t border-white/10 pt-6">
                {audience.points.map((point) => (
                  <li key={point} className="flex items-start gap-3 text-[15px] text-white/80">
                    <span
                      aria-hidden="true"
                      className="bg-brand-400 mt-[0.45rem] size-1.5 shrink-0"
                    />
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          </article>
        );
      })}
    </SwipeCarousel>
  );
}
