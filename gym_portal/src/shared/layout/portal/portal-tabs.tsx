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
      <div className="border border-white/20 bg-white/10 text-white shadow-[0_8px_28px_rgba(0,0,0,0.28)] ring-1 ring-white/15 backdrop-blur-md ring-inset">
        <div className="border-b border-white/15 px-5 py-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-xl font-semibold tracking-[0.02em] text-white uppercase sm:text-2xl">
                {pageTitle}
              </h2>
              <p className="mt-1 text-sm text-white/75">{pageDescription}</p>
            </div>
            <span className="border-brand-400/30 bg-brand-400/10 text-brand-300 border px-3 py-1 text-xs font-bold tracking-[0.08em] uppercase">
              {tabs.length} Sections · Coming Soon
            </span>
          </div>
        </div>

        <div
          role="tablist"
          aria-label={`${pageTitle} sections`}
          onKeyDown={(event) => {
            const last = tabs.length - 1;
            if (event.key === 'ArrowRight')
              selectTab(activeIndex === last ? 0 : activeIndex + 1, true);
            else if (event.key === 'ArrowLeft')
              selectTab(activeIndex === 0 ? last : activeIndex - 1, true);
            else if (event.key === 'Home') selectTab(0, true);
            else if (event.key === 'End') selectTab(last, true);
            else return;
            event.preventDefault();
          }}
          className="flex [scrollbar-width:none] gap-1 overflow-x-auto border-b border-white/15 bg-black/25 px-4 sm:px-6 [&::-webkit-scrollbar]:hidden"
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
                className={`focus-visible:outline-brand-400 relative inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm whitespace-nowrap focus-visible:outline-2 focus-visible:-outline-offset-2 motion-safe:transition-colors ${
                  selected
                    ? 'border-brand-400 font-semibold text-white'
                    : 'border-transparent font-medium text-white/60 hover:border-white/30 hover:text-white'
                }`}
              >
                <PortalIcon
                  name={tab.icon}
                  className={`size-4 ${selected ? 'text-brand-400' : 'text-white/50'}`}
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
            <div className="border-brand-400/30 bg-brand-400/15 text-brand-300 mx-auto grid size-14 place-items-center border">
              <PortalIcon name={activeTab.icon} className="size-7" />
            </div>

            <p className="text-brand-400 mt-5 inline-flex items-center gap-1.5 border border-white/15 bg-black/45 px-3 py-1 text-xs font-bold tracking-[0.12em] uppercase">
              {portalName} · {pageTitle}
            </p>

            <h3 className="font-heading mt-4 text-2xl font-semibold tracking-[0.02em] text-white uppercase">
              {activeTab.label}
            </h3>

            <p className="mt-2 text-xs font-semibold tracking-[0.12em] text-white/60 uppercase">
              Coming Soon
            </p>

            <p className="mt-3 text-[15px] leading-relaxed text-white/80">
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
