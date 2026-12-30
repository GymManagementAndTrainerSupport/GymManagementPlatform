'use client';

import { SITE_TEMPLATES, type SiteTemplateId } from '@/features/gym-site/types';
import type { Locale } from '@/shared/i18n/config';
import { portalGlassPanel } from '@/shared/layout/portal/portal-styles';
import { CheckIcon, EyeIcon } from '@/shared/ui/icons';

const TEMPLATE_META: Record<SiteTemplateId, { name: string; tagline: string }> = {
  modern: {
    name: 'Modern Fitness',
    tagline: 'Dark & high-energy',
  },
  classic: {
    name: 'Classic Fitness Club',
    tagline: 'Light & structured',
  },
  boutique: {
    name: 'Minimal / Boutique',
    tagline: 'Editorial & calm',
  },
};

export function WebsiteTemplateSection({
  locale,
  selectedTemplate,
  previewDraftId,
  previewPending,
  onSelectTemplate,
  onPreviewTemplate,
}: {
  locale: Locale;
  selectedTemplate: SiteTemplateId;
  previewDraftId: string | null;
  previewPending: boolean;
  onSelectTemplate: (template: SiteTemplateId) => void;
  onPreviewTemplate: (template: SiteTemplateId) => void;
}) {
  const draftParam = previewDraftId ? `&draft=${encodeURIComponent(previewDraftId)}` : '';

  return (
    <section aria-label="Website templates" className="space-y-4">
      <p className="text-sm text-white/70">
        Choose how your public gym website looks. Switching templates preserves all of your gym
        information and branding.
      </p>

      <ul className="space-y-10">
        {SITE_TEMPLATES.map((id, index) => {
          const meta = TEMPLATE_META[id];
          const isSelected = selectedTemplate === id;
          const thumbSrc = `/${locale}/website-preview?template=${encodeURIComponent(id)}&page=home${draftParam}`;

          return (
            <li
              key={id}
              className={`${portalGlassPanel} group overflow-hidden rounded-lg border-2 shadow-[0_18px_48px_rgba(0,0,0,0.45)] transition-colors ${
                isSelected
                  ? 'border-brand-400 ring-brand-400/35 ring-2'
                  : 'border-white/25 hover:border-white/45'
              }`}
            >
              {/* Browser-style boundary bar clearly separating each template */}
              <div className="flex items-center justify-between gap-3 border-b border-white/15 bg-zinc-950/95 px-4 py-2.5 sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <div aria-hidden="true" className="hidden items-center gap-1.5 sm:flex">
                    <span className="size-2.5 rounded-full bg-white/20" />
                    <span className="size-2.5 rounded-full bg-white/20" />
                    <span className="size-2.5 rounded-full bg-white/20" />
                  </div>
                  <div className="flex min-w-0 items-center gap-2 text-xs sm:text-sm">
                    <span className="shrink-0 font-mono text-[11px] font-semibold text-white/50 uppercase">
                      Template {index + 1}
                    </span>
                    <span aria-hidden="true" className="text-white/25">
                      |
                    </span>
                    <h3 className="truncate font-semibold text-white">{meta.name}</h3>
                    <span className="hidden truncate text-xs text-white/55 sm:inline">
                      · {meta.tagline}
                    </span>
                  </div>
                </div>

                {isSelected && (
                  <span className="border-brand-400/60 bg-brand-400/15 text-brand-300 inline-flex shrink-0 items-center gap-1 border px-2.5 py-0.5 text-[11px] font-semibold">
                    <CheckIcon className="size-3" />
                    Selected
                  </span>
                )}
              </div>

              {/* Entire preview surface is clickable to open the full preview */}
              <div
                role="button"
                tabIndex={0}
                aria-label={`Preview ${meta.name} template`}
                aria-disabled={previewPending || undefined}
                onClick={() => {
                  if (!previewPending) onPreviewTemplate(id);
                }}
                onKeyDown={(event) => {
                  if ((event.key === 'Enter' || event.key === ' ') && !previewPending) {
                    event.preventDefault();
                    onPreviewTemplate(id);
                  }
                }}
                className={`focus-visible:outline-brand-400 relative h-[260px] w-full overflow-hidden bg-zinc-900 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 sm:h-[340px] lg:h-[400px] ${
                  previewPending ? 'cursor-wait' : 'cursor-pointer'
                }`}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 overflow-hidden"
                >
                  <iframe
                    src={thumbSrc}
                    title={`${meta.name} thumbnail`}
                    tabIndex={-1}
                    loading="lazy"
                    className="pointer-events-none absolute top-0 left-0 h-[350%] w-[350%] origin-top-left scale-[0.2857] border-0 bg-white sm:h-[200%] sm:w-[200%] sm:scale-50 lg:h-[125%] lg:w-[125%] lg:scale-[0.8]"
                  />
                </div>

                {/* Subtle scrim + floating actions */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-wrap items-end justify-end gap-2.5 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-4 pt-14 pb-4 sm:px-5 sm:pb-5">
                  <div className="pointer-events-auto flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={previewPending}
                      onClick={(event) => {
                        event.stopPropagation();
                        onPreviewTemplate(id);
                      }}
                      className="focus-visible:outline-brand-400 inline-flex h-10 items-center justify-center gap-1.5 border border-white/30 bg-black/70 px-4 text-xs font-semibold text-white shadow-lg backdrop-blur-md hover:border-white/55 hover:bg-black/85 focus-visible:outline-2 disabled:opacity-50 sm:text-sm"
                    >
                      <EyeIcon className="size-4" />
                      Preview
                    </button>
                    <button
                      type="button"
                      disabled={isSelected}
                      onClick={(event) => {
                        event.stopPropagation();
                        onSelectTemplate(id);
                      }}
                      className={`inline-flex h-10 items-center justify-center px-4 text-xs font-semibold shadow-lg focus-visible:outline-2 sm:text-sm ${
                        isSelected
                          ? 'cursor-default border border-white/25 bg-black/65 text-white/70 backdrop-blur-md'
                          : 'bg-brand-400 hover:bg-brand-300 focus-visible:outline-brand-400 text-black'
                      }`}
                    >
                      {isSelected ? 'Selected' : 'Use This Template'}
                    </button>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
