import Form from 'next/form';
import Link from 'next/link';
import { Suspense } from 'react';
import { getFeaturedGyms, GymPreviewCard, GymPreviewCardSkeleton } from '@/features/discovery';
import { publicRoutes } from '@/shared/config/routes';
import type { Locale } from '@/shared/i18n/config';
import type { PublicDictionary } from '@/shared/i18n/get-dictionary';
import { localizedPath } from '@/shared/i18n/localized-path';
import { buttonClassName } from '@/shared/ui/button';
import { Container } from '@/shared/ui/container';
import { DumbbellIcon, MapPinIcon, SearchIcon } from '@/shared/ui/icons';
import { StackedDeck } from '@/shared/ui/stacked-deck';
import { EmptyState, SectionHeader, sectionSpacing } from './section-parts';

type DiscoveryDictionary = PublicDictionary['home']['discovery'];

function SearchField({
  id,
  name,
  label,
  placeholder,
  icon: Icon,
  autoComplete,
  type = 'text',
}: {
  id: string;
  name: string;
  label: string;
  placeholder: string;
  icon: typeof SearchIcon;
  autoComplete: string;
  type?: 'text' | 'search';
}) {
  return (
    // The green underline marks the field being typed in.
    <div className="relative flex flex-1 flex-col justify-center px-6 py-4 focus-within:shadow-[inset_0_-2px_0_var(--color-brand-400)] motion-safe:transition-shadow">
      <label
        htmlFor={id}
        className="text-[11px] font-bold tracking-[0.16em] text-white/45 uppercase"
      >
        {label}
      </label>
      <div className="mt-1.5 flex items-center gap-3">
        <Icon className="text-brand-400 size-5 shrink-0" />
        <input
          id={id}
          name={name}
          type={type}
          autoComplete={autoComplete}
          placeholder={placeholder}
          className="w-full min-w-0 bg-transparent text-base text-white placeholder:text-white/35 focus:outline-none"
        />
      </div>
    </div>
  );
}

// Submits to /gyms with ?q=&city= so the directory page can pick the filters up.
function GymSearchForm({ locale, t }: { locale: Locale; t: DiscoveryDictionary['search'] }) {
  return (
    <Form
      action={localizedPath(locale, publicRoutes.gyms)}
      role="search"
      aria-label={t.formLabel}
      className="flex flex-col border border-white/10 bg-[#141414] lg:flex-row"
    >
      {/* Fields stack on phones, sit side by side from `sm`; the button joins the row at `lg`. */}
      <div className="flex flex-1 flex-col sm:flex-row">
        <SearchField
          id="gym-search-query"
          name="q"
          type="search"
          label={t.queryLabel}
          placeholder={t.queryPlaceholder}
          icon={SearchIcon}
          autoComplete="off"
        />
        <div
          aria-hidden="true"
          className="mx-6 h-px bg-white/10 sm:mx-0 sm:my-4 sm:h-auto sm:w-px"
        />
        <SearchField
          id="gym-search-city"
          name="city"
          label={t.locationLabel}
          placeholder={t.locationPlaceholder}
          icon={MapPinIcon}
          autoComplete="address-level2"
        />
      </div>
      <button
        type="submit"
        className="bg-brand-400 hover:bg-brand-300 focus-visible:outline-brand-200 flex min-h-14 items-center justify-center gap-2.5 px-10 text-[13px] font-bold tracking-[0.1em] text-black uppercase focus-visible:outline-2 focus-visible:-outline-offset-4 motion-safe:transition-colors lg:min-w-52"
      >
        <SearchIcon className="size-4" strokeWidth={2.5} />
        {t.submit}
      </button>
    </Form>
  );
}

async function FeaturedGyms({ locale, t }: { locale: Locale; t: DiscoveryDictionary }) {
  const { gyms } = await getFeaturedGyms(3);

  if (gyms.length === 0) {
    return (
      <EmptyState
        icon={<DumbbellIcon className="size-6" />}
        title={t.empty.title}
        description={t.empty.description}
      />
    );
  }

  return (
    <StackedDeck labels={t.deck}>
      {gyms.map((gym) => (
        <GymPreviewCard key={gym.id} gym={gym} locale={locale} t={t.card} periods={t.periods} />
      ))}
    </StackedDeck>
  );
}

// Same footprint as the deck (one card below `lg`, three columns above), so nothing jumps
// when the listings stream in.
function FeaturedGymsFallback() {
  return (
    <div className="mx-auto grid max-w-md grid-cols-1 px-3 pt-2 pb-5 lg:max-w-none lg:grid-cols-3 lg:gap-7 lg:p-0">
      {[0, 1, 2].map((index) => (
        <div key={index} className={index > 0 ? 'hidden lg:block' : undefined}>
          <GymPreviewCardSkeleton />
        </div>
      ))}
    </div>
  );
}

export function GymDiscoverySection({ locale, t }: { locale: Locale; t: DiscoveryDictionary }) {
  const browseHref = localizedPath(locale, publicRoutes.gyms);

  return (
    <section
      aria-labelledby="discovery-title"
      className={`overflow-x-clip bg-black ${sectionSpacing}`}
    >
      <Container>
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeader
            id="discovery-title"
            eyebrow={t.eyebrow}
            title={t.title}
            description={t.description}
          />
          <div className="hidden shrink-0 sm:block">
            <Link
              href={browseHref}
              className={buttonClassName({ variant: 'brandOutline', size: 'lg' })}
            >
              {t.browseAll}
            </Link>
          </div>
        </div>

        <div className="mt-10 lg:mt-12">
          <GymSearchForm locale={locale} t={t.search} />
        </div>

        <div className="mt-12 lg:mt-14">
          <Suspense fallback={<FeaturedGymsFallback />}>
            <FeaturedGyms locale={locale} t={t} />
          </Suspense>
        </div>

        <Link
          href={browseHref}
          className={buttonClassName({
            variant: 'brandOutline',
            size: 'lg',
            className: 'mt-8 w-full sm:hidden',
          })}
        >
          {t.browseAll}
        </Link>
      </Container>
    </section>
  );
}
