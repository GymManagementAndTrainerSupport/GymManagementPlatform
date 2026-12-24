import Image from 'next/image';
import Link from 'next/link';
import { publicRoutes } from '@/shared/config/routes';
import type { Locale } from '@/shared/i18n/config';
import type { PublicDictionary } from '@/shared/i18n/get-dictionary';
import { localizedPath } from '@/shared/i18n/localized-path';
import { ArrowRightIcon, DumbbellIcon, MapPinIcon } from '@/shared/ui/icons';
import { formatPrice } from '@/shared/utils/format-price';
import { fill, formatDistance } from '../lib/format';
import type { DirectoryResult, PricePeriod } from '../types';

export type GymsDictionary = PublicDictionary['gyms'];
export type OptionLabels = { equipment: Map<string, string>; services: Map<string, string> };

function TagList({
  ids,
  labels,
  limit,
  more,
}: {
  ids: string[];
  labels: Map<string, string>;
  limit: number;
  more: string;
}) {
  const names = ids.map((id) => labels.get(id)).filter((name): name is string => Boolean(name));
  if (names.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {names.slice(0, limit).map((name) => (
        <li key={name} className="border border-white/12 px-2 py-1 text-xs text-white/75">
          {name}
        </li>
      ))}
      {names.length > limit && (
        <li className="px-1 py-1 text-xs text-white/45">
          {fill(more, { count: names.length - limit })}
        </li>
      )}
    </ul>
  );
}

/**
 * One gym in the directory. Everything shown comes from the published directory data; facts that
 * differ per branch (equipment, services, hours, distance) are those of the first matching branch,
 * which is named whenever the gym has more than one.
 */
export function GymCard({
  result,
  markerNumber,
  locale,
  t,
  labels,
  period,
  highlighted,
  onHighlight,
  compare,
  priority = false,
}: {
  result: DirectoryResult;
  /** Number of this gym's map markers, or null when no branch has a map position. */
  markerNumber: number | null;
  locale: Locale;
  t: GymsDictionary;
  labels: OptionLabels;
  period: PricePeriod;
  highlighted: boolean;
  onHighlight: (gymId: string | null) => void;
  compare: { checked: boolean; disabled: boolean; onChange: (checked: boolean) => void };
  priority?: boolean;
}) {
  const { gym, branches, startingPrice } = result;
  const branch = branches[0];
  const place = [branch.area?.name, branch.city.name].filter(Boolean).join(', ');
  const href = localizedPath(locale, publicRoutes.gymDetails(gym.slug));
  const multiBranch = gym.branchCount > 1;
  const status =
    branch.openNow === null ? null : branch.openNow ? t.card.openNow : t.card.closedNow;

  return (
    <article
      id={`gym-${gym.id}`}
      onMouseEnter={() => onHighlight(gym.id)}
      onMouseLeave={() => onHighlight(null)}
      className={`group has-[h3_a:focus-visible]:outline-brand-400 relative flex scroll-mt-40 flex-col border bg-[#141414] has-[h3_a:focus-visible]:outline-2 has-[h3_a:focus-visible]:outline-offset-2 motion-safe:transition-colors ${highlighted ? 'border-brand-400' : 'border-white/10 hover:border-white/25'}`}
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-zinc-900">
        {gym.coverImage ? (
          <Image
            src={gym.coverImage.url}
            alt={gym.coverImage.alt}
            fill
            priority={priority}
            sizes="(min-width: 1280px) 360px, (min-width: 1024px) 560px, (min-width: 640px) 50vw, 100vw"
            className="object-cover group-hover:scale-[1.03] motion-safe:transition-transform motion-safe:duration-500"
          />
        ) : (
          <div className="grid h-full place-items-center bg-[repeating-linear-gradient(135deg,#1a1a1a_0_14px,#141414_14px_28px)] text-white/25">
            <span className="flex flex-col items-center gap-2 text-xs font-bold tracking-[0.14em] uppercase">
              <DumbbellIcon className="size-7" />
              {t.card.noPhoto}
            </span>
          </div>
        )}
        {markerNumber !== null && (
          <span
            className={`font-heading absolute top-3 left-3 grid size-8 place-items-center text-sm font-semibold text-black ${highlighted ? 'bg-white' : 'bg-brand-400'}`}
          >
            <span aria-hidden="true">{markerNumber}</span>
            <span className="sr-only">{fill(t.card.marker, { number: markerNumber })}</span>
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-heading text-2xl leading-tight font-medium tracking-[0.02em] text-white uppercase">
          {/* The whole card follows this link; the compare checkbox sits above it. */}
          <Link href={href} className="after:absolute after:inset-0 focus-visible:outline-none">
            {gym.name}
          </Link>
        </h3>

        <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-white/65">
          <MapPinIcon className="text-brand-400 size-4 shrink-0" />
          <span>{place}</span>
          {branch.distanceKm !== null && (
            <span className="text-white">
              · {fill(t.card.kmAway, { km: formatDistance(branch.distanceKm, locale) })}
            </span>
          )}
        </p>
        {multiBranch && (
          <p className="mt-1 text-sm text-white/50">
            {fill(t.card.atBranch, { branch: branch.name })} ·{' '}
            {fill(t.card.matching, { count: branches.length, total: gym.branchCount })}
          </p>
        )}
        <p className="mt-1 flex items-center gap-2 text-sm">
          {status ? (
            <>
              <span
                aria-hidden="true"
                className={`size-2 shrink-0 ${branch.openNow ? 'bg-brand-400' : 'bg-white/30'}`}
              />
              <span className={branch.openNow ? 'text-brand-300' : 'text-white/55'}>{status}</span>
            </>
          ) : (
            <span className="text-white/40">{t.card.hoursUnknown}</span>
          )}
        </p>

        {gym.description && (
          <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-white/55">
            {gym.description}
          </p>
        )}

        <div className="mt-4 space-y-3">
          <div>
            <p className="sr-only">{t.card.equipment}</p>
            <TagList
              ids={branch.equipment}
              labels={labels.equipment}
              limit={4}
              more={t.card.more}
            />
          </div>
          <div>
            <p className="sr-only">{t.card.services}</p>
            <TagList ids={branch.services} labels={labels.services} limit={3} more={t.card.more} />
          </div>
        </div>

        <div className="mt-auto flex items-end justify-between gap-4 pt-5">
          {startingPrice ? (
            <p className="flex flex-col">
              <span className="text-[11px] font-bold tracking-[0.14em] text-white/45 uppercase">
                {t.card.from}
              </span>
              <span className="flex items-baseline gap-1.5">
                <span className="font-heading text-2xl leading-none font-medium text-white">
                  {formatPrice(startingPrice.amount, startingPrice.currency, locale)}
                </span>
                <span className="text-xs text-white/50">/ {t.periods[startingPrice.period]}</span>
              </span>
            </p>
          ) : (
            <p className="text-sm text-white/45">
              {fill(t.card.noPlan, { period: t.periods[period] })}
            </p>
          )}
          <span
            aria-hidden="true"
            className="text-brand-400 flex shrink-0 items-center gap-1.5 text-xs font-bold tracking-[0.12em] uppercase"
          >
            {t.card.viewGym}
            <ArrowRightIcon className="size-4 group-hover:translate-x-0.5 motion-safe:transition-transform" />
          </span>
        </div>

        <label
          title={compare.disabled ? t.card.compareFull : undefined}
          className={`relative z-10 mt-4 flex min-h-10 w-fit items-center gap-2.5 border-t border-white/10 pt-3 pr-3 text-sm ${compare.disabled ? 'cursor-not-allowed text-white/35' : 'cursor-pointer text-white/75 hover:text-white'}`}
        >
          <input
            type="checkbox"
            checked={compare.checked}
            disabled={compare.disabled}
            onChange={(event) => compare.onChange(event.target.checked)}
            className="accent-brand-400 focus-visible:outline-brand-400 size-4 focus-visible:outline-2 focus-visible:outline-offset-2"
          />
          {t.card.compare}
          <span className="sr-only">: {gym.name}</span>
        </label>
      </div>
    </article>
  );
}

export function GymCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="border border-white/10 bg-[#141414] motion-safe:animate-pulse"
    >
      <div className="aspect-[16/9] bg-white/5" />
      <div className="space-y-3 p-5">
        <div className="h-6 w-2/3 bg-white/10" />
        <div className="h-4 w-1/2 bg-white/5" />
        <div className="flex gap-1.5 pt-2">
          <div className="h-6 w-20 bg-white/5" />
          <div className="h-6 w-16 bg-white/5" />
          <div className="h-6 w-24 bg-white/5" />
        </div>
        <div className="h-7 w-1/3 bg-white/10 pt-4" />
      </div>
    </div>
  );
}
