import Image, { type StaticImageData } from 'next/image';
import Link from 'next/link';
import { publicRoutes } from '@/shared/config/routes';
import type { Locale } from '@/shared/i18n/config';
import type { PublicDictionary } from '@/shared/i18n/get-dictionary';
import { localizedPath } from '@/shared/i18n/localized-path';
import { Container } from '@/shared/ui/container';
import { ArrowRightIcon, PauseIcon, PlayIcon } from '@/shared/ui/icons';
import deadliftImage from '../assets/strip-deadlift.jpg';
import dumbbellImage from '../assets/strip-dumbbell.jpg';
import gripImage from '../assets/strip-grip.jpg';
import squatImage from '../assets/strip-squat.jpg';
import { SectionHeader } from './section-parts';

type StripDictionary = PublicDictionary['home']['imageStrip'];

// Each photo opens the gym directory pre-searched for that training style (same ?q= as the
// search bar). Titles come from the dictionary, in the same order.
const styles: { image: StaticImageData; query: string }[] = [
  { image: gripImage, query: 'strength' },
  { image: squatImage, query: 'weightlifting' },
  { image: deadliftImage, query: 'functional' },
  { image: dumbbellImage, query: 'bodybuilding' },
];

type StyleLinkProps = { href: string; title: string; action: string; image: StaticImageData };

// Desktop: full-bleed panels. The hovered (or focused) panel widens and turns green, with the
// title and a "find gyms" prompt, after the inspiration's class strip.
function StylePanel({ href, title, action, image }: StyleLinkProps) {
  return (
    <li className="group relative min-w-0 flex-1 overflow-hidden hover:flex-[1.7] has-[a:focus-visible]:flex-[1.7] motion-safe:transition-[flex-grow] motion-safe:duration-500 motion-safe:ease-out">
      <Image
        src={image}
        alt=""
        fill
        placeholder="blur"
        sizes="(min-width: 768px) 40vw, 100vw"
        className="object-cover grayscale-[35%] group-hover:scale-105 group-hover:grayscale-0 motion-safe:transition motion-safe:duration-700"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent"
      />
      <div
        aria-hidden="true"
        className="bg-brand-700/80 absolute inset-0 opacity-0 group-hover:opacity-100 group-has-[a:focus-visible]:opacity-100 motion-safe:transition-opacity motion-safe:duration-500"
      />
      <Link
        href={href}
        className="absolute inset-0 flex flex-col justify-end p-6 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white lg:p-8"
      >
        <span className="font-heading text-2xl leading-none font-medium tracking-[0.03em] text-white uppercase lg:text-[1.75rem]">
          {title}
        </span>
        {/* Revealed with the green overlay; always in the accessible name. */}
        <span className="mt-3 inline-flex translate-y-2 items-center gap-2 text-xs font-bold tracking-[0.14em] text-white uppercase opacity-0 group-hover:translate-y-0 group-hover:opacity-100 group-has-[a:focus-visible]:translate-y-0 group-has-[a:focus-visible]:opacity-100 motion-safe:transition motion-safe:duration-500">
          {action}
          <ArrowRightIcon className="size-4" strokeWidth={2.25} />
        </span>
      </Link>
    </li>
  );
}

// Phones: one tile of the moving ticker.
function StyleTile({ href, title, action, image, hidden }: StyleLinkProps & { hidden: boolean }) {
  return (
    <li aria-hidden={hidden || undefined} inert={hidden} className="w-48 shrink-0 pr-3">
      <Link
        href={href}
        className="focus-visible:outline-brand-400 relative isolate flex aspect-[4/5] flex-col justify-end overflow-hidden p-4 focus-visible:outline-2 focus-visible:-outline-offset-2"
      >
        <Image
          src={image}
          alt=""
          fill
          placeholder="blur"
          sizes="192px"
          className="-z-10 object-cover"
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/10 to-transparent"
        />
        <span className="font-heading text-xl leading-none font-medium tracking-[0.03em] text-white uppercase">
          {title}
        </span>
        <span className="text-brand-400 mt-2 inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.14em] uppercase">
          {action}
          <ArrowRightIcon className="size-3.5" strokeWidth={2.25} />
        </span>
      </Link>
    </li>
  );
}

export function ImageStrip({ locale, t }: { locale: Locale; t: StripDictionary }) {
  const items = styles.map(({ image, query }, index) => ({
    image,
    title: t.styles[index] ?? '',
    href: `${localizedPath(locale, publicRoutes.gyms)}?q=${encodeURIComponent(query)}`,
  }));

  return (
    <section aria-labelledby="styles-title" className="bg-black pt-20 sm:pt-24">
      <Container>
        <SectionHeader id="styles-title" eyebrow={t.eyebrow} title={t.title} />
      </Container>

      <ul className="mt-12 hidden h-[max(15rem,25vw)] md:flex">
        {items.map((item) => (
          <StylePanel key={item.href} {...item} action={t.action} />
        ))}
      </ul>

      {/* Ticker: the list is rendered twice and slides by half its width, so it loops
          seamlessly. The copy is hidden from assistive tech and the keyboard. CSS only:
          the checkbox pauses it; so do hover and keyboard focus. Reduced motion: a plain
          swipeable row instead. */}
      <div className="mt-10 md:hidden">
        <input
          id="styles-ticker-pause"
          type="checkbox"
          aria-label={t.pause}
          className="peer sr-only"
        />
        <div className="overflow-hidden pl-5 motion-reduce:[scrollbar-width:none] motion-reduce:overflow-x-auto peer-checked:[&>ul]:[animation-play-state:paused]">
          <ul className="animate-marquee flex w-max focus-within:[animation-play-state:paused] hover:[animation-play-state:paused] motion-reduce:animate-none">
            {[...items, ...items].map((item, index) => (
              <StyleTile
                key={`${item.href}-${index}`}
                {...item}
                action={t.action}
                hidden={index >= items.length}
              />
            ))}
          </ul>
        </div>
        <label
          htmlFor="styles-ticker-pause"
          aria-hidden="true"
          className="peer-focus-visible:outline-brand-400 mx-5 mt-5 flex size-10 cursor-pointer items-center justify-center border border-white/20 text-white/70 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 hover:border-white/40 hover:text-white motion-reduce:hidden peer-checked:[&>.icon-pause]:hidden [&>.icon-play]:hidden peer-checked:[&>.icon-play]:block"
        >
          <PauseIcon className="icon-pause size-3.5" />
          <PlayIcon className="icon-play size-3.5" />
        </label>
      </div>
    </section>
  );
}
