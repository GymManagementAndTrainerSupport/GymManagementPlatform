import Link from 'next/link';
import type { IconComponent } from '@/shared/ui/icons';
import { portalGlassPanel, portalInteractiveCard } from './portal-styles';

export type PortalStatCardItem = {
  key: string;
  label: string;
  value: number;
  subtitle: string;
  href?: string;
  icon: IconComponent;
};

/**
 * Shared clickable 4-column summary stat card grid used by portal dashboards.
 * Renders each metric inside a full-card link so the entire surface navigates on click.
 */
export function PortalStatCardsGrid({
  ariaLabel = 'Overview statistics',
  items,
}: {
  ariaLabel?: string;
  items: PortalStatCardItem[];
}) {
  return (
    <section aria-label={ariaLabel} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((card) => {
        const Icon = card.icon;
        const content = (
          <>
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-medium tracking-[0.04em] text-white/80 uppercase">
                {card.label}
              </p>
              <Icon className="size-4 shrink-0 text-white/70" />
            </div>

            <div className="mt-4">
              <p className="text-3xl font-semibold tracking-tight text-white tabular-nums">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-white/70">{card.subtitle}</p>
            </div>
          </>
        );

        if (!card.href) {
          return (
            <div
              key={card.key}
              className={`${portalGlassPanel} flex flex-col justify-between rounded p-5`}
            >
              {content}
            </div>
          );
        }

        return (
          <Link
            key={card.key}
            href={card.href}
            className={`${portalInteractiveCard} flex flex-col justify-between`}
          >
            {content}
          </Link>
        );
      })}
    </section>
  );
}

/** Shared loading skeleton matching PortalWelcomeHeader + PortalStatCardsGrid. */
export function PortalStatCardsSkeleton({
  ariaLabel = 'Loading dashboard',
  count = 4,
}: {
  ariaLabel?: string;
  count?: number;
}) {
  return (
    <div aria-busy="true" aria-label={ariaLabel} className="py-1 sm:py-2">
      <div className="mb-6 space-y-2">
        <div className="h-6 w-48 animate-pulse rounded bg-white/20" />
        <div className="h-4 w-56 animate-pulse rounded bg-white/10" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: count }, (_, idx) => (
          <div
            key={idx}
            className="h-32 animate-pulse rounded border border-white/20 bg-white/10 p-5 backdrop-blur-md"
          />
        ))}
      </div>
    </div>
  );
}
