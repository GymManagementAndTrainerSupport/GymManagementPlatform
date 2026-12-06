'use client';

import { useEffect, useId, useRef } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { buttonClassName } from '@/shared/ui/button';
import { Container } from '@/shared/ui/container';
import { CloseIcon } from '@/shared/ui/icons';
import { formatPrice } from '@/shared/utils/format-price';
import { fill, formatDistance } from '../lib/format';
import { WEEKDAYS } from '../lib/opening-hours';
import type { DirectoryResult, PricePeriod } from '../types';
import type { GymsDictionary, OptionLabels } from './gym-card';

export const MAX_COMPARE = 3;

/** Sticky bar showing the gyms picked for comparison. */
export function CompareBar({
  selected,
  onRemove,
  onClear,
  onOpen,
  t,
}: {
  selected: DirectoryResult[];
  onRemove: (gymId: string) => void;
  onClear: () => void;
  onOpen: () => void;
  t: GymsDictionary;
}) {
  if (selected.length === 0) return null;
  const ready = selected.length >= 2;
  return (
    <div
      role="region"
      aria-label={t.compare.title}
      className="border-t border-white/15 bg-black/95 backdrop-blur"
    >
      <Container className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <p
            className="text-brand-400 mr-1 text-xs font-bold tracking-[0.14em] uppercase"
            aria-live="polite"
          >
            {fill(t.compare.selected, { count: selected.length })}
          </p>
          {selected.map(({ gym }) => (
            <button
              key={gym.id}
              type="button"
              onClick={() => onRemove(gym.id)}
              aria-label={fill(t.compare.remove, { name: gym.name })}
              className="focus-visible:outline-brand-400 flex h-8 items-center gap-1.5 border border-white/20 pr-1.5 pl-2.5 text-xs text-white/85 hover:border-white/50 focus-visible:outline-2"
            >
              {gym.name}
              <CloseIcon className="size-3.5" />
            </button>
          ))}
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {!ready && <p className="text-xs text-white/50">{t.compare.needTwo}</p>}
          <button
            type="button"
            onClick={onClear}
            className="h-10 px-2 text-xs font-bold tracking-[0.12em] text-white/60 uppercase hover:text-white"
          >
            {t.compare.clear}
          </button>
          <button
            type="button"
            onClick={onOpen}
            disabled={!ready}
            className={buttonClassName({ variant: 'primary', size: 'sm' })}
          >
            {t.compare.open}
          </button>
        </div>
      </Container>
    </div>
  );
}

const NotPublished = ({ t }: { t: GymsDictionary }) => (
  <span className="text-white/40">{t.compare.notPublished}</span>
);

/** Side-by-side table of 2–3 gyms. Gaps are marked as not published, never filled in. */
export function CompareDialog({
  open,
  onClose,
  selected,
  labels,
  period,
  hasLocation,
  locale,
  t,
}: {
  open: boolean;
  onClose: () => void;
  selected: DirectoryResult[];
  labels: OptionLabels;
  period: PricePeriod;
  hasLocation: boolean;
  locale: Locale;
  t: GymsDictionary;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const names = (ids: string[], map: Map<string, string>) =>
    ids.map((id) => map.get(id)).filter((name): name is string => Boolean(name));

  const rows: { label: string; cell: (result: DirectoryResult) => React.ReactNode }[] = [
    {
      label: t.compare.rows.distance,
      cell: ({ branches }) =>
        branches[0].distanceKm !== null ? (
          fill(t.card.kmAway, { km: formatDistance(branches[0].distanceKm, locale) })
        ) : hasLocation ? (
          <NotPublished t={t} />
        ) : (
          <span className="text-white/40">{t.compare.locationOff}</span>
        ),
    },
    {
      label: t.compare.rows.hours,
      cell: ({ branches }) => {
        const hours = branches[0].openingHours;
        if (!hours) return <NotPublished t={t} />;
        return (
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 tabular-nums">
            {WEEKDAYS.map((day) => (
              <div key={day} className="contents">
                <dt className="text-white/50">{t.compare.days[day]}</dt>
                <dd>
                  {hours.weekly[day].length === 0
                    ? t.compare.closed
                    : hours.weekly[day].map((range) => `${range.open}–${range.close}`).join(', ')}
                </dd>
              </div>
            ))}
          </dl>
        );
      },
    },
    {
      label: t.compare.rows.equipment,
      cell: ({ branches }) => {
        const list = names(branches[0].equipment, labels.equipment);
        return list.length ? list.join(', ') : <NotPublished t={t} />;
      },
    },
    {
      label: t.compare.rows.services,
      cell: ({ branches }) => {
        const list = names(branches[0].services, labels.services);
        return list.length ? list.join(', ') : <NotPublished t={t} />;
      },
    },
    {
      label: t.compare.rows.plans,
      cell: ({ plans }) =>
        plans.length === 0 ? (
          <NotPublished t={t} />
        ) : (
          <ul className="space-y-2">
            {plans.map((plan) => (
              <li key={plan.id}>
                <span className="block text-white">{plan.name}</span>
                <span className="block text-white/60">
                  {formatPrice(plan.price, plan.currency, locale)} / {t.periods[plan.period]} ·{' '}
                  {plan.validAtAllBranches ? t.compare.allBranches : t.compare.someBranches}
                </span>
              </li>
            ))}
          </ul>
        ),
    },
    {
      label: fill(t.compare.rows.price, { period: t.periods[period] }),
      cell: ({ startingPrice }) =>
        startingPrice ? (
          <span className="font-heading text-xl text-white">
            {formatPrice(startingPrice.amount, startingPrice.currency, locale)}
          </span>
        ) : (
          <NotPublished t={t} />
        ),
    },
  ];

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => event.target === dialogRef.current && onClose()}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-5xl overflow-hidden border border-white/15 bg-[#0e0e0e] p-0 text-white backdrop:bg-black/75 open:flex open:flex-col"
    >
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 sm:px-6">
        <h2 id={titleId} className="font-heading text-2xl font-medium tracking-[0.03em] uppercase">
          {t.compare.title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.compare.close}
          className="focus-visible:outline-brand-400 grid size-11 place-items-center border border-white/15 hover:bg-white/5 focus-visible:outline-2"
        >
          <CloseIcon className="size-5" />
        </button>
      </div>
      <div className="overflow-auto">
        <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
          <thead>
            <tr>
              <td className="w-40 border-b border-white/10 p-4" />
              {selected.map(({ gym, branches }) => (
                <th
                  key={gym.id}
                  scope="col"
                  className="border-b border-l border-white/10 p-4 align-top"
                >
                  <span className="font-heading block text-xl font-medium tracking-[0.02em] uppercase">
                    {gym.name}
                  </span>
                  {gym.branchCount > 1 && (
                    <span className="mt-1 block text-xs font-normal text-white/50">
                      {fill(t.compare.shownBranch, { name: branches[0].name })}
                    </span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <th
                  scope="row"
                  className="border-b border-white/10 p-4 align-top text-xs font-bold tracking-[0.12em] text-white/55 uppercase"
                >
                  {row.label}
                </th>
                {selected.map((result) => (
                  <td
                    key={result.gym.id}
                    className="border-b border-l border-white/10 p-4 align-top text-white/85"
                  >
                    {row.cell(result)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </dialog>
  );
}
