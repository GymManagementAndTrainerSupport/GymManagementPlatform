import Image from 'next/image';
import { buttonClassName } from '@/shared/ui/button';
import { Container } from '@/shared/ui/container';
import { SearchIcon } from '@/shared/ui/icons';
import heroImage from '../assets/trainers-hero.jpg';
import type { TrainersDictionary } from './trainer-card';

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );

// Compact page header: dark photo under the transparent navbar, title, and a slot for the search.
export function TrainersHero({
  t,
  children,
}: {
  t: TrainersDictionary;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby="trainers-title"
      className="relative isolate -mt-16 overflow-hidden lg:-mt-20"
    >
      <Image
        src={heroImage}
        alt=""
        fill
        preload
        placeholder="blur"
        sizes="100vw"
        className="-z-20 object-cover object-[50%_35%] grayscale"
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-black/80" />
      <Container className="pt-28 pb-10 sm:pt-32 lg:pt-36 lg:pb-12">
        <p className="text-brand-400 text-sm font-bold tracking-[0.12em] uppercase">
          {t.hero.eyebrow}
        </p>
        <h1
          id="trainers-title"
          className="font-heading mt-3 text-[2.25rem] leading-[1.05] font-semibold tracking-[0.01em] text-white uppercase sm:text-5xl lg:text-6xl"
        >
          {t.hero.title}
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/70 sm:text-lg">
          {t.hero.description}
        </p>
        <div className="mt-8">{children}</div>
      </Container>
    </section>
  );
}

export function TrainersEmptyState({
  onClear,
  t,
}: {
  onClear: (() => void) | null;
  t: TrainersDictionary;
}) {
  return (
    <div className="border-l-brand-400 flex flex-col items-start gap-5 border border-l-4 border-white/10 bg-[#141414] px-6 py-10 sm:px-8">
      <span className="bg-brand-400 grid size-12 place-items-center text-black">
        <SearchIcon className="size-6" />
      </span>
      <div>
        <h3 className="font-heading text-2xl font-medium tracking-[0.03em] text-white uppercase">
          {t.empty.title}
        </h3>
        <p className="mt-1.5 text-sm text-white/60">{t.empty.description}</p>
      </div>
      {onClear && (
        <button
          type="button"
          onClick={onClear}
          className={buttonClassName({ variant: 'brandOutline', size: 'md' })}
        >
          {t.empty.clear}
        </button>
      )}
    </div>
  );
}

export function TrainersErrorState({ onRetry, t }: { onRetry: () => void; t: TrainersDictionary }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-5 border border-l-4 border-white/10 border-l-red-400 bg-[#141414] px-6 py-10 sm:px-8"
    >
      <div>
        <h3 className="font-heading text-2xl font-medium tracking-[0.03em] text-white uppercase">
          {t.error.title}
        </h3>
        <p className="mt-1.5 text-sm text-white/60">{t.error.description}</p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className={buttonClassName({ variant: 'outline', size: 'md' })}
      >
        {t.error.retry}
      </button>
    </div>
  );
}

/** Page links; changing page keeps the search and filters (they live in the URL). */
export function TrainersPagination({
  page,
  pageCount,
  onChange,
  t,
}: {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
  t: TrainersDictionary;
}) {
  if (pageCount <= 1) return null;
  const pages = [...new Set([1, page - 1, page, page + 1, pageCount])]
    .filter((p) => p >= 1 && p <= pageCount)
    .sort((a, b) => a - b);
  const base =
    'focus-visible:outline-brand-400 grid h-11 min-w-11 place-items-center border px-3 text-sm focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-35';
  const idle = 'border-white/15 text-white/80 hover:border-white/40';
  return (
    <nav aria-label={t.pagination.label} className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        className={`${base} ${idle}`}
      >
        {t.pagination.previous}
      </button>
      {pages.map((p, index) => (
        <span key={p} className="contents">
          {index > 0 && p - pages[index - 1] > 1 && (
            <span aria-hidden="true" className="px-1 text-white/35">
              …
            </span>
          )}
          <button
            type="button"
            onClick={() => onChange(p)}
            aria-label={fill(t.pagination.page, { page: p })}
            aria-current={p === page ? 'page' : undefined}
            className={`${base} font-heading ${p === page ? 'border-brand-400 bg-brand-400 text-black' : idle}`}
          >
            {p}
          </button>
        </span>
      ))}
      <button
        type="button"
        disabled={page >= pageCount}
        onClick={() => onChange(page + 1)}
        className={`${base} ${idle}`}
      >
        {t.pagination.next}
      </button>
    </nav>
  );
}
