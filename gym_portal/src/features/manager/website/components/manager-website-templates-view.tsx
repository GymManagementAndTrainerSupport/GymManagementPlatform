'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import type { SiteTemplateId } from '@/features/gym-site/types';
import type { Locale } from '@/shared/i18n/config';
import { AlertCircleIcon, EyeIcon, PencilIcon } from '@/shared/ui/icons';
import { createWebsitePreviewDraftAction } from '../actions';
import type { ManagerWebsiteData } from '../types/manager-website.types';
import { WebsitePreviewModal } from './website-preview-modal';
import { WebsiteTemplateSection } from './website-template-section';

const TEMPLATE_LABELS: Record<SiteTemplateId, string> = {
  modern: 'Modern Fitness',
  classic: 'Classic Fitness Club',
  boutique: 'Minimal / Boutique',
};

/**
 * First step of the Manager Gym Website flow: choose one of the three website templates.
 * Selecting a template navigates directly to the dedicated editor page (`/manager/website/edit`).
 */
export function ManagerWebsiteTemplatesView({
  locale,
  data,
}: {
  locale: Locale;
  data: ManagerWebsiteData;
}) {
  const router = useRouter();
  const [previewPending, startPreview] = useTransition();
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewModal, setPreviewModal] = useState<{
    basePreviewUrl: string;
    draftId: string;
    template: SiteTemplateId;
  } | null>(null);
  const [latestPreviewDraftId, setLatestPreviewDraftId] = useState<string | null>(null);

  const goToEditor = (template: SiteTemplateId) => {
    router.push(`/${locale}/manager/website/edit?template=${encodeURIComponent(template)}`);
  };

  const openPreview = (templateOverride?: SiteTemplateId) => {
    setPreviewError(null);
    startPreview(async () => {
      const targetTemplate = templateOverride ?? data.config.template;
      const result = await createWebsitePreviewDraftAction(locale, data.config, {
        templateOverride: targetTemplate,
      });
      if (!result.ok) {
        setPreviewError(result.message);
        return;
      }
      setLatestPreviewDraftId(result.draftId);
      setPreviewModal({
        basePreviewUrl: result.previewUrl,
        draftId: result.draftId,
        template: targetTemplate,
      });
    });
  };

  return (
    <div className="space-y-6 py-1 sm:py-2">
      {/* Compact top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-4">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span className="border border-white/15 bg-white/5 px-2.5 py-1 font-medium text-white/80">
            Active template:{' '}
            <strong className="text-white">{TEMPLATE_LABELS[data.config.template]}</strong>
          </span>
          <span className="font-mono text-white/45">{data.gym.subdomain}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={previewPending}
            onClick={() => openPreview()}
            className="focus-visible:outline-brand-400 inline-flex h-10 items-center justify-center gap-2 border border-white/20 bg-black/30 px-3.5 text-sm font-semibold text-white hover:border-white/40 hover:bg-white/10 focus-visible:outline-2 disabled:opacity-50"
          >
            <EyeIcon className="size-4" />
            <span>{previewPending ? 'Preparing Preview…' : 'Preview Website'}</span>
          </button>

          <Link
            href={`/${locale}/manager/website/edit?template=${encodeURIComponent(data.config.template)}`}
            className="bg-brand-400 hover:bg-brand-300 focus-visible:outline-brand-400 inline-flex h-10 items-center justify-center gap-2 px-4 text-sm font-semibold whitespace-nowrap text-black focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <PencilIcon className="size-4" />
            <span>Edit Website Content</span>
          </Link>
        </div>
      </div>

      {previewError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 border border-red-400/35 bg-red-500/10 px-4 py-3 text-sm text-red-100"
        >
          <span className="flex items-center gap-2">
            <AlertCircleIcon className="size-4 shrink-0 text-red-400" />
            {previewError}
          </span>
          <button
            type="button"
            onClick={() => setPreviewError(null)}
            className="shrink-0 text-xs font-semibold text-red-200 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      <WebsiteTemplateSection
        locale={locale}
        selectedTemplate={data.config.template}
        previewDraftId={latestPreviewDraftId}
        previewPending={previewPending}
        onSelectTemplate={goToEditor}
        onPreviewTemplate={(template) => openPreview(template)}
      />

      {previewModal && (
        <WebsitePreviewModal
          basePreviewUrl={previewModal.basePreviewUrl}
          initialTemplate={previewModal.template}
          selectedTemplate={data.config.template}
          hasUnsavedChanges={false}
          onUseTemplate={(template) => {
            setPreviewModal(null);
            goToEditor(template);
          }}
          onClose={() => setPreviewModal(null)}
        />
      )}
    </div>
  );
}
