import Image, { type StaticImageData } from 'next/image';
import Link from 'next/link';
import { publicRoutes } from '@/shared/config/routes';
import type { Locale } from '@/shared/i18n/config';
import type { PublicDictionary } from '@/shared/i18n/get-dictionary';
import { localizedPath } from '@/shared/i18n/localized-path';
import { Container } from '@/shared/ui/container';
import { ArrowRightIcon } from '@/shared/ui/icons';
import gymInteriorImage from '../assets/cta-gym-interior.jpg';
import membersImage from '../assets/cta-member-training.jpg';

type FinalCtaDictionary = PublicDictionary['home']['finalCta'];
type Door = FinalCtaDictionary['members'];

// The two doors meet at a slanted seam with an 8px black gap: stacked on phones (horizontal
// seam), side by side from `lg` (vertical seam). Clip-path also clips the click area, so the
// overlapping corners never send a click to the wrong door.
const doorShapes = {
  first:
    '[clip-path:polygon(0_0,100%_0,100%_calc(100%_-_28px),0_100%)] lg:[clip-path:polygon(0_0,100%_0,calc(100%_-_60px)_100%,0_100%)]',
  second:
    '-mt-5 [clip-path:polygon(0_28px,100%_0,100%_100%,0_100%)] lg:mt-0 lg:-ml-[52px] lg:[clip-path:polygon(60px_0,100%_0,100%_100%,0_100%)]',
};

function CtaDoor({
  href,
  door,
  image,
  position,
  shape,
  slide,
  contentClassName,
}: {
  href: string;
  door: Door;
  image: StaticImageData;
  position: string;
  shape: string;
  slide: string;
  contentClassName: string;
}) {
  return (
    <Link
      href={href}
      className={`group relative isolate flex h-72 flex-col justify-end overflow-hidden bg-zinc-900 focus-visible:outline-none sm:h-80 lg:h-[28rem] ${shape} ${slide}`}
    >
      {/* With a mouse: black and white at rest, colour and a slow push-in on hover or keyboard
          focus. Touch screens have no hover, so they get the colour photo straight away. */}
      <Image
        src={image}
        alt=""
        fill
        placeholder="blur"
        sizes="(min-width: 1024px) 50vw, 100vw"
        className={`-z-20 object-cover ${position} group-hover:scale-105 group-hover:grayscale-0 group-focus-visible:scale-105 group-focus-visible:grayscale-0 motion-safe:transition-[scale,filter] motion-safe:duration-700 pointer-fine:grayscale`}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/55 to-black/20 group-hover:via-black/40 group-focus-visible:via-black/40"
      />
      <span
        aria-hidden="true"
        className="bg-brand-400 absolute inset-x-0 bottom-0 h-1.5 origin-left scale-x-0 group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-safe:transition-transform motion-safe:duration-500"
      />

      <span
        aria-hidden="true"
        className="group-hover:bg-brand-400 group-focus-visible:bg-brand-400 group-focus-visible:outline-brand-200 absolute top-7 right-6 grid size-12 place-items-center border border-white/30 text-white group-hover:border-transparent group-hover:text-black group-focus-visible:border-transparent group-focus-visible:text-black group-focus-visible:outline-2 group-focus-visible:outline-offset-4 motion-safe:transition-colors sm:top-8 sm:right-8 lg:size-14"
      >
        <ArrowRightIcon className="size-5 -rotate-45 group-hover:rotate-0 group-focus-visible:rotate-0 motion-safe:transition-transform motion-safe:duration-300" />
      </span>

      <div className={`px-6 pb-12 sm:px-8 lg:pb-12 ${contentClassName}`}>
        <p className="text-brand-400 text-xs font-bold tracking-[0.16em] uppercase">{door.label}</p>
        <h3 className="font-heading mt-2 text-[2rem] leading-none font-semibold tracking-[0.01em] text-white uppercase sm:text-4xl lg:text-5xl">
          {door.title}
        </h3>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/70 sm:text-[15px]">
          {door.text}
        </p>
      </div>
    </Link>
  );
}

// Closing call to action: two doors, one for people looking for a gym and one for gym owners.
export function FinalCTA({ locale, t }: { locale: Locale; t: FinalCtaDictionary }) {
  return (
    <section
      aria-labelledby="final-cta-title"
      className="overflow-x-clip bg-black py-20 sm:py-24 lg:py-28"
    >
      <Container>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <div>
            <p className="text-brand-400 text-sm font-bold tracking-[0.12em] uppercase">
              {t.eyebrow}
            </p>
            <h2
              id="final-cta-title"
              className="font-heading mt-3 text-[2.75rem] leading-[1.02] font-semibold tracking-[0.01em] text-white uppercase sm:text-6xl lg:text-7xl"
            >
              {t.titleLead}{' '}
              <span className="text-transparent [-webkit-text-stroke:1.5px_var(--color-brand-400)]">
                {t.titleAccent}
              </span>
            </h2>
          </div>
          <p className="max-w-sm text-base leading-relaxed text-white/60 sm:text-lg lg:pb-2">
            {t.description}
          </p>
        </div>

        <div className="mt-12 grid lg:mt-14 lg:grid-cols-2">
          <CtaDoor
            href={localizedPath(locale, publicRoutes.gyms)}
            door={t.members}
            image={membersImage}
            position="object-[50%_30%]"
            shape={doorShapes.first}
            slide="scroll-driven:animate-door-left scroll-driven:[animation-timeline:view()] scroll-driven:[animation-range:entry_5%_cover_35%]"
            contentClassName="lg:pr-24"
          />
          <CtaDoor
            href={localizedPath(locale, publicRoutes.registerGym)}
            door={t.owners}
            image={gymInteriorImage}
            position="object-[50%_50%]"
            shape={doorShapes.second}
            slide="scroll-driven:animate-door-right scroll-driven:[animation-timeline:view()] scroll-driven:[animation-range:entry_5%_cover_35%]"
            contentClassName="pt-10 lg:pt-0 lg:pl-24"
          />
        </div>
      </Container>
    </section>
  );
}
