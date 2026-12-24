'use client';

import Image, { type StaticImageData } from 'next/image';
import { useId, useRef, useState } from 'react';
import {
  ActivityIcon,
  CalendarIcon,
  ClipboardListIcon,
  DumbbellIcon,
  MessageIcon,
  SparklesIcon,
  TrendingUpIcon,
  UsersIcon,
  type IconComponent,
} from '@/shared/ui/icons';
import membersImage from '../assets/members-home-workout.jpg';
import trainersImage from '../assets/trainers-group-session.jpg';

type Role = { title: string; lead: string; imageAlt: string; points: string[] };

// The points drop in one after another, 60ms apart (one entry per point).
const pointDelays = [
  '[animation-delay:0ms]',
  '[animation-delay:60ms]',
  '[animation-delay:120ms]',
  '[animation-delay:180ms]',
  '[animation-delay:240ms]',
  '[animation-delay:300ms]',
];

// One icon per point, in dictionary order.
const roles: {
  key: 'trainers' | 'members';
  image: StaticImageData;
  position: string;
  icons: IconComponent[];
}[] = [
  {
    key: 'trainers',
    image: trainersImage,
    position: 'object-[60%_50%]',
    icons: [UsersIcon, ClipboardListIcon, CalendarIcon, TrendingUpIcon, MessageIcon, SparklesIcon],
  },
  {
    key: 'members',
    image: membersImage,
    position: 'object-[80%_50%]',
    icons: [
      ClipboardListIcon,
      DumbbellIcon,
      ActivityIcon,
      TrendingUpIcon,
      CalendarIcon,
      MessageIcon,
    ],
  },
];

// Trainer / member switch (WAI-ARIA tabs). A green block slides under the active tab; the
// photos crossfade and the points drop in one after another.
export function RoleSwitch({
  label,
  trainers,
  members,
}: {
  label: string;
  trainers: Role;
  members: Role;
}) {
  const baseId = useId();
  const [active, setActive] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const content = { trainers, members };
  const current = roles[active];
  const role = content[current.key];

  const select = (index: number, focus = false) => {
    setActive(index);
    if (focus) tabRefs.current[index]?.focus();
  };

  return (
    <div>
      <div
        role="tablist"
        aria-label={label}
        onKeyDown={(event) => {
          const last = roles.length - 1;
          if (event.key === 'ArrowRight') select(active === last ? 0 : active + 1, true);
          else if (event.key === 'ArrowLeft') select(active === 0 ? last : active - 1, true);
          else if (event.key === 'Home') select(0, true);
          else if (event.key === 'End') select(last, true);
          else return;
          event.preventDefault();
        }}
        className="relative grid w-full grid-cols-2 border border-white/15 p-1 sm:w-[26rem]"
      >
        <span
          aria-hidden="true"
          className={`bg-brand-400 ${active === 0 ? 'translate-x-0' : 'translate-x-full'} absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] motion-safe:transition-transform motion-safe:duration-400 motion-safe:ease-[cubic-bezier(0.2,0.8,0.2,1)]`}
        />
        {roles.map(({ key }, index) => {
          const selected = active === index;
          return (
            <button
              key={key}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              id={`${baseId}-tab-${key}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${baseId}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => select(index)}
              className={`focus-visible:outline-brand-200 relative h-12 text-[13px] font-bold tracking-[0.12em] uppercase focus-visible:outline-2 focus-visible:-outline-offset-2 motion-safe:transition-colors motion-safe:duration-300 ${selected ? 'text-black' : 'text-white/70 hover:text-white'}`}
            >
              {content[key].title}
            </button>
          );
        })}
      </div>

      <div
        id={`${baseId}-panel`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${current.key}`}
        className="mt-8 grid gap-6 sm:gap-8 lg:mt-12 lg:grid-cols-12 lg:items-center lg:gap-14"
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-zinc-900 sm:aspect-[2/1] lg:col-span-5 lg:aspect-[4/3]">
          {/* Both photos stay mounted so switching is an instant crossfade. */}
          {roles.map(({ key, image, position }, index) => (
            <Image
              key={key}
              src={image}
              alt={index === active ? content[key].imageAlt : ''}
              aria-hidden={index !== active || undefined}
              fill
              placeholder="blur"
              sizes="(min-width: 1024px) 500px, 100vw"
              className={`object-cover ${position} motion-safe:transition-opacity motion-safe:duration-500 ${index === active ? 'opacity-100' : 'opacity-0'}`}
            />
          ))}
          <div aria-hidden="true" className="absolute inset-0 bg-black/25" />
          <div className="border-brand-400 absolute bottom-0 left-0 max-w-[80%] border-t-4 bg-black px-5 py-4 sm:max-w-[85%] sm:px-7 sm:py-5">
            <p key={current.key} className="animate-feature-in">
              <span className="font-heading block text-xl leading-none font-medium tracking-[0.03em] text-white uppercase sm:text-2xl">
                {role.title}
              </span>
              <span className="mt-1.5 block text-sm text-white/65 sm:mt-2 sm:text-[15px]">
                {role.lead}
              </span>
            </p>
          </div>
        </div>

        <ul key={current.key} className="grid content-center gap-x-8 sm:grid-cols-2 lg:col-span-7">
          {role.points.map((point, index) => {
            const Icon = current.icons[index] ?? ClipboardListIcon;
            return (
              <li
                key={point}
                className={`animate-feature-in ${pointDelays[index] ?? ''} flex items-center gap-4 border-b border-white/10 py-3 sm:py-4`}
              >
                <span className="text-brand-400 grid size-10 shrink-0 place-items-center border border-white/15 sm:size-11">
                  <Icon className="size-5" />
                </span>
                <span className="text-[15px] leading-snug text-white/85">{point}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
