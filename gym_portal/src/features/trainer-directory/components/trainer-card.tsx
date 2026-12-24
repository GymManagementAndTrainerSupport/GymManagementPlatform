import Image from 'next/image';
import Link from 'next/link';
import { publicRoutes } from '@/shared/config/routes';
import type { Locale } from '@/shared/i18n/config';
import type { PublicDictionary } from '@/shared/i18n/get-dictionary';
import { localizedPath } from '@/shared/i18n/localized-path';
import { ArrowRightIcon, BuildingIcon, CheckIcon, MapPinIcon } from '@/shared/ui/icons';
import type { PublicTrainer } from '../types';

export type TrainersDictionary = PublicDictionary['trainers'];

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');

/**
 * One published trainer. Only fields the trainer has filled in are shown (no empty labels). The
 * gym comes first because visitors compare trainers across gyms; further gyms are counted.
 * The whole card follows the name link to the trainer's public profile.
 */
export function TrainerCard({
  trainer,
  locale,
  t,
  priority = false,
}: {
  trainer: PublicTrainer;
  locale: Locale;
  t: TrainersDictionary;
  priority?: boolean;
}) {
  const [main, ...others] = trainer.affiliations;
  const places = [
    ...new Set(main.branches.map((b) => [b.area, b.city].filter(Boolean).join(', '))),
  ];
  const href = localizedPath(locale, publicRoutes.trainerDetails(trainer.slug));

  return (
    <article className="group has-[h3_a:focus-visible]:outline-brand-400 relative flex h-full flex-col border border-white/10 bg-[#141414] hover:border-white/25 has-[h3_a:focus-visible]:outline-2 has-[h3_a:focus-visible]:outline-offset-2 motion-safe:transition-colors">
      <div className="relative aspect-[4/3] overflow-hidden bg-[#1b1b1b]">
        {trainer.photo ? (
          <Image
            src={trainer.photo.url}
            alt={trainer.photo.alt}
            fill
            priority={priority}
            sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw"
            className="object-cover object-top group-hover:scale-[1.03] motion-safe:transition-transform motion-safe:duration-500"
          />
        ) : (
          <span
            aria-hidden="true"
            className="font-heading text-brand-400/80 absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_30%_20%,#1f2a24,#141414_70%)] text-7xl font-semibold"
          >
            {initials(trainer.name)}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-heading text-2xl leading-tight font-medium tracking-[0.02em] text-white uppercase">
          <Link href={href} className="after:absolute after:inset-0 focus-visible:outline-none">
            {trainer.name}
          </Link>
        </h3>

        <div className="mt-3 space-y-1.5 text-sm">
          <p className="flex items-start gap-2 text-white">
            <BuildingIcon className="text-brand-400 mt-0.5 size-4 shrink-0" />
            <span>
              <span className="sr-only">{t.card.trainsAt}: </span>
              <span className="font-semibold">{main.gym.name}</span>
              {others.length > 0 && (
                <span className="text-white/50">
                  {' '}
                  ·{' '}
                  {others.length === 1
                    ? t.card.moreGymsOne
                    : fill(t.card.moreGymsMany, { count: others.length })}
                </span>
              )}
            </span>
          </p>
          {main.branches.length > 0 && (
            <p className="flex items-start gap-2 text-white/65">
              <MapPinIcon className="text-brand-400 mt-0.5 size-4 shrink-0" />
              <span>
                {main.branches.map((b) => b.name).join(', ')}
                {places.length > 0 && <span className="text-white/45"> · {places.join('; ')}</span>}
              </span>
            </p>
          )}
        </div>

        {trainer.bio && (
          <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-white/60">{trainer.bio}</p>
        )}

        {trainer.specialties.length > 0 && (
          <ul aria-label={t.card.specialties} className="mt-4 flex flex-wrap gap-1.5">
            {trainer.specialties.map((specialty) => (
              <li
                key={specialty}
                className="border-brand-400/40 text-brand-200 border px-2 py-1 text-xs"
              >
                {specialty}
              </li>
            ))}
          </ul>
        )}

        {(trainer.yearsOfExperience !== null ||
          trainer.languages.length > 0 ||
          trainer.certifications.length > 0) && (
          <div className="mt-4 space-y-1.5 border-t border-white/10 pt-4 text-sm">
            {trainer.yearsOfExperience !== null && (
              <p className="text-white/80">
                {trainer.yearsOfExperience === 1
                  ? t.card.experienceOne
                  : fill(t.card.experienceMany, { count: trainer.yearsOfExperience })}
              </p>
            )}
            <dl className="space-y-1.5">
              {trainer.languages.length > 0 && (
                <div className="flex gap-2">
                  <dt className="text-white/45">{t.card.languages}:</dt>
                  <dd className="text-white/80">{trainer.languages.join(', ')}</dd>
                </div>
              )}
              {trainer.certifications.length > 0 && (
                <div>
                  <dt className="sr-only">{t.card.certifications}</dt>
                  <dd>
                    <ul className="space-y-1">
                      {trainer.certifications.slice(0, 2).map((certification) => (
                        <li key={certification} className="flex gap-2 text-white/70">
                          <CheckIcon className="text-brand-400 mt-0.5 size-4 shrink-0" />
                          {certification}
                        </li>
                      ))}
                      {trainer.certifications.length > 2 && (
                        <li className="pl-6 text-white/45">
                          {fill(t.card.more, { count: trainer.certifications.length - 2 })}
                        </li>
                      )}
                    </ul>
                  </dd>
                </div>
              )}
            </dl>
          </div>
        )}

        <span
          aria-hidden="true"
          className="text-brand-400 mt-auto flex items-center gap-1.5 pt-5 text-xs font-bold tracking-[0.12em] uppercase"
        >
          {t.card.viewProfile}
          <ArrowRightIcon className="size-4 group-hover:translate-x-0.5 motion-safe:transition-transform" />
        </span>
      </div>
    </article>
  );
}

export function TrainerCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="border border-white/10 bg-[#141414] motion-safe:animate-pulse"
    >
      <div className="aspect-[4/3] bg-white/5" />
      <div className="space-y-3 p-5">
        <div className="h-6 w-2/3 bg-white/10" />
        <div className="h-4 w-1/2 bg-white/5" />
        <div className="h-12 bg-white/5" />
        <div className="flex gap-1.5">
          <div className="h-6 w-24 bg-white/5" />
          <div className="h-6 w-20 bg-white/5" />
        </div>
      </div>
    </div>
  );
}
