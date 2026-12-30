'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { SITE_TEMPLATES, type SiteTemplateId } from '@/features/gym-site/types';
import { CloseIcon, ExternalLinkIcon, MonitorIcon, SmartphoneIcon } from '@/shared/ui/icons';

const DESKTOP_VIEWPORT_WIDTH = 1280;

const TEMPLATE_LABELS: Record<SiteTemplateId, string> = {
  modern: 'Modern Fitness',
  classic: 'Classic Fitness Club',
  boutique: 'Minimal / Boutique',
};

const PREVIEW_PAGE_OPTIONS: { value: string; label: string }[] = [
  { value: 'home', label: 'Home' },
  { value: 'about', label: 'About' },
  { value: 'branches', label: 'Branches' },
  { value: 'membership', label: 'Membership' },
  { value: 'trainers', label: 'Trainers' },
  { value: 'gallery', label: 'Gallery' },
  { value: 'faq', label: 'FAQ & Policies' },
  { value: 'contact', label: 'Contact' },
];

/**
 * Full-screen native dialog displaying the actual selected gym website template in an
 * isolated iframe so desktop and mobile viewport media queries behave authentically.
 */
export function WebsitePreviewModal({
  basePreviewUrl,
  initialTemplate,
  selectedTemplate,
  hasUnsavedChanges,
  onUseTemplate,
  onClose,
}: {
  basePreviewUrl: string;
  initialTemplate: SiteTemplateId;
  selectedTemplate: SiteTemplateId;
  hasUnsavedChanges: boolean;
  onUseTemplate: (template: SiteTemplateId) => void;
  onClose: () => void;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const desktopContainerRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [desktopWidth, setDesktopWidth] = useState<number>(DESKTOP_VIEWPORT_WIDTH);
  const [template, setTemplate] = useState<SiteTemplateId>(initialTemplate);
  const [page, setPage] = useState<string>('home');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  // Measure the desktop preview container so phones/tablets still render a true 1280px desktop layout.
  useEffect(() => {
    if (viewport !== 'desktop') return;
    const node = desktopContainerRef.current;
    if (!node) return;
    const update = () => setDesktopWidth(node.clientWidth || DESKTOP_VIEWPORT_WIDTH);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [viewport]);

  const desktopScale =
    desktopWidth > 0 && desktopWidth < DESKTOP_VIEWPORT_WIDTH
      ? desktopWidth / DESKTOP_VIEWPORT_WIDTH
      : 1;

  const separator = basePreviewUrl.includes('?') ? '&' : '?';
  const iframeSrc = `${basePreviewUrl}${separator}template=${encodeURIComponent(template)}&page=${encodeURIComponent(page)}`;
  const mobileIframeSrc = `${iframeSrc}&embed=mobile`;
  const isCurrent = template === selectedTemplate;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="font-display m-0 flex h-dvh max-h-none w-full max-w-none flex-col bg-zinc-950 p-0 text-white backdrop:bg-black/80"
    >
      {/* Top toolbar */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/15 bg-zinc-950 px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <h2 id={titleId} className="truncate text-sm font-semibold text-white">
            Website Preview
          </h2>
          {hasUnsavedChanges && (
            <span className="inline-flex items-center gap-1.5 border border-amber-400/35 bg-amber-400/10 px-2 py-0.5 text-[11px] font-medium text-amber-200">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-amber-400" />
              Unsaved draft
            </span>
          )}
        </div>

        {/* Center controls: template + page + viewport */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Preview template"
            value={template}
            onChange={(event) => {
              setTemplate(event.target.value as SiteTemplateId);
              setLoading(true);
            }}
            className="focus-visible:border-brand-400 h-9 border border-white/20 bg-black/50 px-2.5 text-xs text-white focus-visible:outline-none"
          >
            {SITE_TEMPLATES.map((id) => (
              <option key={id} value={id} className="bg-zinc-900">
                {TEMPLATE_LABELS[id]}
              </option>
            ))}
          </select>

          <select
            aria-label="Preview page"
            value={page}
            onChange={(event) => {
              setPage(event.target.value);
              setLoading(true);
            }}
            className="focus-visible:border-brand-400 h-9 border border-white/20 bg-black/50 px-2.5 text-xs text-white focus-visible:outline-none"
          >
            {PREVIEW_PAGE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value} className="bg-zinc-900">
                {option.label}
              </option>
            ))}
          </select>

          <div
            role="group"
            aria-label="Preview viewport size"
            className="inline-flex border border-white/20 bg-black/40 p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewport('desktop')}
              aria-pressed={viewport === 'desktop'}
              className={`inline-flex h-8 items-center gap-1.5 px-2.5 text-xs font-medium ${
                viewport === 'desktop'
                  ? 'bg-brand-400 text-black'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              <MonitorIcon className="size-3.5" />
              <span className="hidden sm:inline">Desktop</span>
            </button>
            <button
              type="button"
              onClick={() => setViewport('mobile')}
              aria-pressed={viewport === 'mobile'}
              className={`inline-flex h-8 items-center gap-1.5 px-2.5 text-xs font-medium ${
                viewport === 'mobile' ? 'bg-brand-400 text-black' : 'text-white/70 hover:text-white'
              }`}
            >
              <SmartphoneIcon className="size-3.5" />
              <span className="hidden sm:inline">Mobile</span>
            </button>
          </div>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-2">
          {!isCurrent && (
            <button
              type="button"
              onClick={() => onUseTemplate(template)}
              className="bg-brand-400 hover:bg-brand-300 inline-flex h-9 items-center px-3 text-xs font-semibold text-black"
            >
              Use This Template
            </button>
          )}
          <a
            href={iframeSrc}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 border border-white/20 bg-black/30 px-3 text-xs font-semibold text-white hover:border-white/40 hover:bg-white/10"
          >
            <ExternalLinkIcon className="size-3.5" />
            <span className="hidden sm:inline">Open Tab</span>
          </a>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close website preview"
            className="focus-visible:outline-brand-400 grid size-9 place-items-center border border-white/20 bg-white/5 text-white/80 hover:border-white/40 hover:text-white focus-visible:outline-2"
          >
            <CloseIcon className="size-4" />
          </button>
        </div>
      </header>

      {/* Isolated live preview canvas */}
      <div className="relative flex min-h-0 flex-1 items-stretch justify-center overflow-auto bg-zinc-900 p-0 sm:p-5">
        {loading && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-zinc-950/60">
            <span className="text-xs font-medium text-white/75">Loading live preview…</span>
          </div>
        )}
        {viewport === 'mobile' ? (
          <div className="relative my-auto flex h-[610px] w-[300px] shrink-0 flex-col rounded-[2.6rem] bg-gradient-to-b from-zinc-200 via-zinc-400 to-zinc-300 p-[2px] shadow-[0_24px_64px_rgba(0,0,0,0.75)]">
            {/* Hardware side buttons */}
            <span
              aria-hidden="true"
              className="absolute top-[74px] -left-[3px] h-5 w-[3px] rounded-l-sm bg-zinc-400"
            />
            <span
              aria-hidden="true"
              className="absolute top-[106px] -left-[3px] h-9 w-[3px] rounded-l-sm bg-zinc-400"
            />
            <span
              aria-hidden="true"
              className="absolute top-[150px] -left-[3px] h-9 w-[3px] rounded-l-sm bg-zinc-400"
            />
            <span
              aria-hidden="true"
              className="absolute top-[120px] -right-[3px] h-12 w-[3px] rounded-r-sm bg-zinc-400"
            />

            {/* Outer black bezel */}
            <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-[2.45rem] bg-black p-[8px]">
              {/* Inner screen (280px wide, scaling true 390px mobile viewport) */}
              <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-[1.95rem] bg-black">
                {/* Top notch bar so site header starts cleanly below camera cutout */}
                <div
                  aria-hidden="true"
                  className="relative flex h-6 shrink-0 items-center justify-center bg-black"
                >
                  <div className="flex h-4 w-28 items-center justify-center gap-1.5 rounded-b-xl bg-black">
                    <span className="h-1 w-9 rounded-full bg-zinc-800" />
                    <span className="size-2 rounded-full bg-zinc-800 ring-1 ring-zinc-700" />
                  </div>
                </div>

                {/* Scaled 390px mobile-viewport iframe */}
                <div className="relative min-h-0 flex-1 overflow-hidden bg-white">
                  <iframe
                    key={mobileIframeSrc}
                    src={mobileIframeSrc}
                    title={`Live mobile preview of ${TEMPLATE_LABELS[template]}`}
                    onLoad={() => setLoading(false)}
                    style={{
                      width: '390px',
                      height: '139.3%',
                      transform: 'scale(0.7179)',
                      transformOrigin: 'top left',
                    }}
                    className="absolute top-0 left-0 border-0 bg-white"
                  />
                </div>

                {/* Bottom home indicator */}
                <div
                  aria-hidden="true"
                  className="flex h-4 shrink-0 items-center justify-center bg-black"
                >
                  <span className="h-1 w-24 rounded-full bg-white/40" />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div
            ref={desktopContainerRef}
            className="relative flex h-full min-h-0 w-full flex-col overflow-hidden border border-white/15 bg-white shadow-2xl"
          >
            <iframe
              key={iframeSrc}
              src={iframeSrc}
              title={`Live preview of ${TEMPLATE_LABELS[template]}`}
              onLoad={() => setLoading(false)}
              style={
                desktopScale < 1
                  ? {
                      width: `${DESKTOP_VIEWPORT_WIDTH}px`,
                      height: `${100 / desktopScale}%`,
                      transform: `scale(${desktopScale})`,
                      transformOrigin: 'top left',
                    }
                  : undefined
              }
              className={
                desktopScale < 1
                  ? 'absolute top-0 left-0 border-0 bg-white'
                  : 'h-full w-full border-0 bg-white'
              }
            />
          </div>
        )}
      </div>
    </dialog>
  );
}
