'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useId, useRef } from 'react';
import { buttonClassName } from '@/shared/ui/button';
import { ArrowRightIcon } from '@/shared/ui/icons';
import type { PortalTabDef } from './portal-config-shared';
import { PortalIcon } from './portal-icons';

type PortalTabsProps = {
  portalName: string;
  pageTitle: string;
  pageDescription: string;
  tabs: PortalTabDef[];
  defaultTab?: string;
  dashboardHref: string;
  isDashboard?: boolean;
};

/**
 * Reusable horizontal WAI-ARIA tab bar + Coming Soon panel for consolidated portal pages.
 * Syncs active tab with the `?tab=` URL query parameter so deep links and refreshes preserve state.
 */
export function PortalTabs({
  portalName,
  pageTitle,
  pageDescription,
  tabs,
  defaultTab,
  dashboardHref,
  isDashboard = false,
}: PortalTabsProps) {
  const baseId = useId();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const requestedTab = searchParams.get('tab');
  const activeIndex = Math.max(
    0,
    tabs.findIndex((entry) => entry.id === requestedTab) !== -1
      ? tabs.findIndex((entry) => entry.id === requestedTab)
      : tabs.findIndex((entry) => entry.id === defaultTab)
  );
  const activeTab = tabs[activeIndex] ?? tabs[0];

  const selectTab = (index: number, focus = false) => {
    const target = tabs[index];
    if (!target) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', target.id);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    if (focus) tabRefs.current[index]?.focus();
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-zinc-200 bg-white shadow-sm">
        <div className="border-b border-zinc-100 px-5 py-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-zinc-950 sm:text-xl">
                {pageTitle}
              </h2>
              <p className="mt-1 text-sm text-zinc-600">{pageDescription}</p>
            </div>
            <span className="text-brand-700 border-brand-500/25 bg-brand-400/10 rounded-full border px-3 py-1 text-xs font-bold tracking-[0.08em] uppercase">
              {tabs.length} Sections · Coming Soon
            </span>
          </div>
        </div>

        <div
          role="tablist"
          aria-label={`${pageTitle} sections`}
          onKeyDown={(event) => {
            const last = tabs.length - 1;
            if (event.key === 'ArrowRight') selectTab(activeIndex === last ? 0 : activeIndex + 1, true);
            else if (event.key === 'ArrowLeft')
              selectTab(activeIndex === 0 ? last : activeIndex - 1, true);
            else if (event.key === 'Home') selectTab(0, true);
            else if (event.key === 'End') selectTab(last, true);
            else return;
            event.preventDefault();
          }}
          className="flex gap-1 overflow-x-auto border-b border-zinc-200 px-4 [scrollbar-width:none] sm:px-6 [&::-webkit-scrollbar]:hidden"
        >
          {tabs.map((tab, index) => {
            const selected = index === activeIndex;
            return (
              <button
                key={tab.id}
                ref={(element) => {
                  tabRefs.current[index] = element;
                }}
                id={`${baseId}-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`${baseId}-panel`}
                tabIndex={selected ? 0 : -1}
                onClick={() => selectTab(index)}
                className={`focus-visible:outline-brand-600 relative inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm whitespace-nowrap motion-safe:transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 ${
                  selected
                    ? 'border-brand-600 font-semibold text-zinc-950'
                    : 'border-transparent font-medium text-zinc-500 hover:border-zinc-300 hover:text-zinc-900'
                }`}
              >
                <PortalIcon
                  name={tab.icon}
                  className={`size-4 ${selected ? 'text-brand-600' : 'text-zinc-400'}`}
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div
          id={`${baseId}-panel`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${activeTab.id}`}
          className="p-6 sm:p-10"
        >
          <div className="mx-auto max-w-xl py-4 text-center sm:py-6">
            <div className="border-brand-500/25 bg-brand-400/15 text-brand-700 mx-auto grid size-14 place-items-center rounded-xl border">
              <PortalIcon name={activeTab.icon} className="size-7" />
            </div>

            <p className="text-brand-700 mt-5 inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-bold tracking-[0.12em] uppercase">
              {portalName} · {pageTitle}
            </p>

            <h3 className="mt-4 text-2xl font-bold tracking-tight text-zinc-950">
              {activeTab.label}
            </h3>

            <p className="mt-2 text-xs font-semibold tracking-wider text-zinc-500 uppercase">
              Coming Soon
            </p>

            <p className="mt-3 text-[15px] leading-relaxed text-zinc-600">
              {activeTab.description}
            </p>

            {!isDashboard && (
              <div className="mt-8 flex justify-center">
                <Link
                  href={dashboardHref}
                  className={buttonClassName({ variant: 'primary', size: 'md' })}
                >
                  <span>Return to Dashboard</span>
                  <ArrowRightIcon className="size-4" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
