'use client';

import Image from 'next/image';
import { useId, useState } from 'react';
import type { PublicDictionary } from '@/shared/i18n/get-dictionary';
import {
  ArrowRightIcon,
  BuildingIcon,
  CalendarIcon,
  ClipboardListIcon,
  CreditCardIcon,
  PlusIcon,
  QrCodeIcon,
  SparklesIcon,
  TrendingUpIcon,
  UserCheckIcon,
  type IconComponent,
} from '@/shared/ui/icons';
import { useMediaQuery } from '@/shared/ui/use-media-query';
import panelImage from '../assets/features-gym-floor.jpg';

type FeatureItems = PublicDictionary['home']['features']['items'];

// Display order.
const features: { key: keyof FeatureItems; Icon: IconComponent }[] = [
  { key: 'branches', Icon: BuildingIcon },
  { key: 'memberships', Icon: CreditCardIcon },
  { key: 'attendance', Icon: QrCodeIcon },
  { key: 'trainers', Icon: UserCheckIcon },
  { key: 'plans', Icon: ClipboardListIcon },
  { key: 'progress', Icon: TrendingUpIcon },
  { key: 'appointments', Icon: CalendarIcon },
  { key: 'ai', Icon: SparklesIcon },
];

const pad = (n: number) => String(n).padStart(2, '0');

// A numbered list of feature names. Each name is a disclosure button for its description:
// - below `lg` the description opens inline (an accordion; tap again to close);
// - from `lg` up, hovering or clicking a name shows it in the photo panel on the right.
//   The inline descriptions stay in the accessibility tree there (visually hidden), so the
//   panel itself is decorative.
export function FeatureExplorer({ items }: { items: FeatureItems }) {
  const baseId = useId();
  const [active, setActive] = useState(0);
  const desktop = useMediaQuery('(min-width: 64rem)');

  // The panel always shows something, even when every accordion row is closed.
  const shown = active < 0 ? 0 : active;
  const { key: shownKey, Icon: ShownIcon } = features[shown];

  return (
    <div className="lg:grid lg:grid-cols-12 lg:gap-14">
      <ul className="border-t border-white/10 lg:col-span-6">
        {features.map(({ key }, index) => {
          const open = active === index;
          const buttonId = `${baseId}-button-${index}`;
          const regionId = `${baseId}-region-${index}`;
          return (
            <li
              key={key}
              className={`border-b motion-safe:transition-colors motion-safe:duration-300 ${open ? 'border-brand-400' : 'border-white/10'}`}
            >
              <h3>
                <button
                  id={buttonId}
                  type="button"
                  aria-expanded={open}
                  aria-controls={regionId}
                  onClick={() => setActive(open && !desktop ? -1 : index)}
                  onPointerEnter={(event) => {
                    if (desktop && event.pointerType === 'mouse') setActive(index);
                  }}
                  className="group focus-visible:outline-brand-400 flex w-full items-center gap-5 py-5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 lg:py-[1.1rem]"
                >
                  <span
                    className={`font-heading w-7 shrink-0 text-sm tracking-[0.06em] tabular-nums motion-safe:transition-colors ${open ? 'text-brand-400' : 'text-white/35'}`}
                  >
                    {pad(index + 1)}
                  </span>
                  <span
                    className={`font-heading flex-1 text-xl leading-tight font-medium tracking-[0.03em] uppercase group-hover:text-white motion-safe:transition-colors sm:text-2xl ${open ? 'text-white' : 'text-white/55'}`}
                  >
                    {items[key].title}
                  </span>
                  <PlusIcon
                    className={`size-5 shrink-0 motion-safe:transition-transform motion-safe:duration-300 lg:hidden ${open ? 'text-brand-400 rotate-45' : 'text-white/40'}`}
                  />
                  <ArrowRightIcon
                    className={`text-brand-400 hidden size-5 shrink-0 motion-safe:transition motion-safe:duration-300 lg:block ${open ? 'translate-x-0 opacity-100' : '-translate-x-2 opacity-0'}`}
                  />
                </button>
              </h3>
              <div
                id={regionId}
                role="region"
                aria-labelledby={buttonId}
                inert={!open}
                className={`grid motion-safe:transition-[grid-template-rows] motion-safe:duration-300 lg:sr-only ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
              >
                <div className="overflow-hidden">
                  <p className="pr-8 pb-6 pl-12 text-[15px] leading-relaxed text-white/60">
                    {items[key].description}
                  </p>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <div aria-hidden="true" className="hidden lg:col-span-6 lg:block">
        <div className="sticky top-28 isolate flex min-h-[30rem] flex-col justify-end overflow-hidden bg-[#141414] p-10 xl:p-12">
          <Image
            src={panelImage}
            alt=""
            fill
            placeholder="blur"
            sizes="600px"
            className="-z-20 object-cover opacity-35 grayscale"
          />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/70 to-black/20" />
          <span className="bg-brand-400 absolute inset-x-0 top-0 h-1" />
          <span className="font-heading absolute top-6 right-8 text-[9rem] leading-none font-semibold text-transparent [-webkit-text-stroke:1px_rgb(255_255_255/0.18)]">
            {pad(shown + 1)}
          </span>

          {/* Re-keyed on change so the entry animation replays for each feature. */}
          <div key={shownKey} className="animate-feature-in">
            <span className="bg-brand-400 grid size-16 place-items-center text-black">
              <ShownIcon className="size-8" strokeWidth={1.6} />
            </span>
            <p className="font-heading mt-8 text-4xl leading-[1.05] font-medium tracking-[0.02em] text-white uppercase xl:text-[2.75rem]">
              {items[shownKey].title}
            </p>
            <p className="mt-4 max-w-md text-lg leading-relaxed text-white/70">
              {items[shownKey].description}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
