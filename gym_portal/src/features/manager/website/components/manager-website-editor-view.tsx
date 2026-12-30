'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, useTransition } from 'react';
import { isSiteTemplateId, type SiteTemplateId } from '@/features/gym-site/types';
import type { Locale } from '@/shared/i18n/config';
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckIcon,
  ChevronLeftIcon,
  EyeIcon,
} from '@/shared/ui/icons';
import { createWebsitePreviewDraftAction, saveManagerWebsiteAction } from '../actions';
import {
  areWebsiteConfigsEqual,
  hasWebsiteValidationErrors,
  validateWebsiteConfig,
} from '../lib/manager-website-rules';
import type {
  ManagerWebsiteConfig,
  ManagerWebsiteData,
  WebsiteValidationErrors,
} from '../types/manager-website.types';
import { WebsiteBrandingSection } from './website-branding-section';
import { WebsiteInfoSection } from './website-info-section';
import { WebsitePoliciesFaqsSection } from './website-policies-faqs-section';
import { WebsitePreviewModal } from './website-preview-modal';
import { WebsiteServicesPhotosSection } from './website-services-photos-section';

interface EditorStep {
  id: 'info' | 'branding' | 'services-photos' | 'policies-faqs';
  number: number;
  shortLabel: string;
  label: string;
  subtitle: string;
}

const STEPS: readonly EditorStep[] = [
  {
    id: 'info',
    number: 1,
    shortLabel: 'Info',
    label: 'Gym Information',
    subtitle: 'Identity, about summary, and public contact details.',
  },
  {
    id: 'branding',
    number: 2,
    shortLabel: 'Branding',
    label: 'Branding',
    subtitle: 'Logo, brand colors, and WCAG contrast check.',
  },
  {
    id: 'services-photos',
    number: 3,
    shortLabel: 'Services',
    label: 'Services & Photos',
    subtitle: 'Highlight services and curate your public gallery.',
  },
  {
    id: 'policies-faqs',
    number: 4,
    shortLabel: 'Policies',
    label: 'Policies & FAQs',
    subtitle: 'Approved public info for visitors and the Member Assistant.',
  },
];

function errorsForStep(
  stepId: EditorStep['id'],
  allErrors: WebsiteValidationErrors
): WebsiteValidationErrors {
  switch (stepId) {
    case 'info': {
      const subset: WebsiteValidationErrors = {};
      if (allErrors.name) subset.name = allErrors.name;
      if (allErrors.description) subset.description = allErrors.description;
      if (allErrors.contactEmail) subset.contactEmail = allErrors.contactEmail;
      return subset;
    }
    case 'branding': {
      const subset: WebsiteValidationErrors = {};
      if (allErrors.primaryColor) subset.primaryColor = allErrors.primaryColor;
      if (allErrors.secondaryColor) subset.secondaryColor = allErrors.secondaryColor;
      return subset;
    }
    case 'services-photos': {
      const subset: WebsiteValidationErrors = {};
      if (allErrors.services) subset.services = allErrors.services;
      if (allErrors.photos) subset.photos = allErrors.photos;
      return subset;
    }
    case 'policies-faqs': {
      const subset: WebsiteValidationErrors = {};
      if (allErrors.policies) subset.policies = allErrors.policies;
      if (allErrors.faqs) subset.faqs = allErrors.faqs;
      return subset;
    }
  }
}

function resolveInitialStepIndex(step?: string): number {
  const index = STEPS.findIndex((item) => item.id === step);
  return index >= 0 ? index : 0;
}

/**
 * Step-by-step Manager Gym Website setup wizard shown after selecting a template.
 * Renders one focused form per step and auto-saves progress after each step completes
 * (backed by the mock service until backend endpoints are wired).
 */
export function ManagerWebsiteEditorView({
  locale,
  data,
  initialTemplate,
  initialStep,
}: {
  locale: Locale;
  data: ManagerWebsiteData;
  initialTemplate?: string;
  initialStep?: string;
}) {
  const startingConfig = useMemo<ManagerWebsiteConfig>(() => {
    if (initialTemplate && isSiteTemplateId(initialTemplate)) {
      return { ...data.config, template: initialTemplate };
    }
    return data.config;
  }, [data.config, initialTemplate]);

  const [savedConfig, setSavedConfig] = useState<ManagerWebsiteConfig>(data.config);
  const [draft, setDraft] = useState<ManagerWebsiteConfig>(startingConfig);
  const [stepIndex, setStepIndex] = useState(() => resolveInitialStepIndex(initialStep));
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(() => new Set());
  const [errors, setErrors] = useState<WebsiteValidationErrors>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();

  const [previewPending, startPreview] = useTransition();
  const [previewModal, setPreviewModal] = useState<{
    basePreviewUrl: string;
    draftId: string;
    template: SiteTemplateId;
  } | null>(null);

  const currentStep = STEPS[stepIndex];
  const isFirstStep = stepIndex === 0;
  const isLastStep = stepIndex === STEPS.length - 1;

  const isDirty = useMemo(() => !areWebsiteConfigsEqual(savedConfig, draft), [savedConfig, draft]);

  // Warn before closing or refreshing the tab if the current step has unsaved edits.
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const updateDraft = (patch: Partial<ManagerWebsiteConfig>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
    setNotice(null);
    setSubmitError(null);
  };

  /**
   * Validates the active step (or full config on final step) and automatically saves progress
   * before advancing to the next step.
   */
  const persistStep = (options: { advanceTo?: number; finish?: boolean }) => {
    const allErrors = validateWebsiteConfig(draft);
    const relevantErrors = options.finish ? allErrors : errorsForStep(currentStep.id, allErrors);

    if (hasWebsiteValidationErrors(relevantErrors)) {
      setErrors(relevantErrors);
      setSubmitError(
        options.finish
          ? 'Please fix the highlighted fields before publishing.'
          : `Please fix the highlighted fields in ${currentStep.label} before continuing.`
      );
      setNotice(null);
      return;
    }

    setErrors({});
    setSubmitError(null);

    startSaving(async () => {
      // Save draft automatically when advancing/publishing.
      // TODO(api): replace mock persistence with step-level PATCH endpoint when backend is ready.
      const result = await saveManagerWebsiteAction(locale, draft);
      if (!result.ok) {
        // Only block advancement on validation errors belonging to this step (or all on finish).
        if (result.fieldErrors) {
          const blocking = options.finish
            ? result.fieldErrors
            : errorsForStep(currentStep.id, result.fieldErrors);
          if (hasWebsiteValidationErrors(blocking)) {
            setErrors(blocking);
            setSubmitError(result.message);
            return;
          }
        } else {
          setSubmitError(result.message);
          return;
        }
      }

      if (result.ok) {
        setSavedConfig(result.config);
        setDraft(result.config);
      }

      setCompletedSteps((prev) => {
        const next = new Set(prev);
        next.add(stepIndex);
        return next;
      });

      if (options.finish) {
        setNotice('All steps saved and published to your gym website.');
        return;
      }

      if (options.advanceTo !== undefined) {
        setStepIndex(options.advanceTo);
        setNotice(
          result.ok
            ? `${currentStep.label} saved automatically.`
            : `Moved to ${STEPS[options.advanceTo].label}. Complete remaining required fields before publishing.`
        );
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  };

  const handleBack = () => {
    if (isFirstStep || saving) return;
    setErrors({});
    setSubmitError(null);
    setStepIndex(stepIndex - 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToStep = (targetIndex: number) => {
    if (targetIndex === stepIndex || saving) return;
    if (targetIndex < stepIndex) {
      setErrors({});
      setSubmitError(null);
      setStepIndex(targetIndex);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    persistStep({ advanceTo: targetIndex });
  };

  const openPreview = (templateOverride?: SiteTemplateId) => {
    setSubmitError(null);
    startPreview(async () => {
      const targetTemplate = templateOverride ?? draft.template;
      const result = await createWebsitePreviewDraftAction(locale, draft, {
        templateOverride: targetTemplate,
      });
      if (!result.ok) {
        setSubmitError(result.message);
        return;
      }
      setPreviewModal({
        basePreviewUrl: result.previewUrl,
        draftId: result.draftId,
        template: targetTemplate,
      });
    });
  };

  return (
    <div className="space-y-4">
      {/* Single combined header row: Change Template | Stepper | Preview Website */}
      <div className="grid gap-3 md:grid-cols-[auto_minmax(0,1fr)_auto] md:items-end md:gap-6">
        <div className="flex items-center justify-between gap-2 md:contents">
          <Link
            href={`/${locale}/manager/website`}
            onClick={(event) => {
              if (
                isDirty &&
                !window.confirm(
                  'You have unsaved changes on this step. Leave this page and discard them?'
                )
              ) {
                event.preventDefault();
              }
            }}
            className="focus-visible:outline-brand-400 inline-flex h-9 items-center gap-1 border border-white/20 bg-black/40 px-3 text-xs font-semibold text-white/85 hover:border-white/40 hover:bg-white/10 hover:text-white focus-visible:outline-2 md:order-1 md:self-center"
          >
            <ChevronLeftIcon className="size-3.5" />
            Change Template
          </Link>

          <button
            type="button"
            disabled={previewPending}
            onClick={() => openPreview()}
            className="focus-visible:outline-brand-400 inline-flex h-9 items-center justify-center gap-1.5 border border-white/20 bg-black/30 px-3 text-xs font-semibold text-white hover:border-white/40 hover:bg-white/10 focus-visible:outline-2 disabled:opacity-50 md:order-3 md:self-center"
          >
            <EyeIcon className="size-3.5" />
            <span>{previewPending ? 'Preparing Preview…' : 'Preview Website'}</span>
          </button>
        </div>

        {/* Connected circle step progress indicator */}
        <nav aria-label="Website setup steps" className="mx-auto w-full max-w-xl px-1 md:order-2">
          <ol className="flex items-start">
            {STEPS.map((step, index) => {
              const active = index === stepIndex;
              const completed = completedSteps.has(index) && !active;
              const isLast = index === STEPS.length - 1;
              const lineActive = completed || index < stepIndex;

              return (
                <li
                  key={step.id}
                  className={`relative flex flex-col items-center ${isLast ? 'shrink-0' : 'flex-1'}`}
                >
                  <div className="flex w-full items-center">
                    <button
                      type="button"
                      disabled={saving}
                      aria-current={active ? 'step' : undefined}
                      onClick={() => handleJumpToStep(index)}
                      className="group focus-visible:outline-brand-400 relative z-10 flex shrink-0 flex-col items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-4 disabled:opacity-50"
                    >
                      <span
                        className={`text-xs font-medium whitespace-nowrap transition-colors ${
                          active || completed
                            ? 'text-brand-300'
                            : 'text-white/65 group-hover:text-white'
                        }`}
                      >
                        {step.shortLabel}
                      </span>
                      <span
                        className={`grid size-8 place-items-center rounded-full text-xs font-semibold transition-colors ${
                          completed
                            ? 'bg-brand-400 text-black'
                            : active
                              ? 'border-brand-400 text-brand-300 border-2 bg-zinc-950'
                              : 'border border-white/35 bg-zinc-950 text-white/70 group-hover:border-white/60 group-hover:text-white'
                        }`}
                      >
                        {completed ? <CheckIcon className="size-4" /> : step.number}
                      </span>
                    </button>

                    {!isLast && (
                      <span
                        aria-hidden="true"
                        className={`mx-1.5 mt-[22px] h-0.5 flex-1 transition-colors ${
                          lineActive ? 'bg-brand-400' : 'bg-white/25'
                        }`}
                      />
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </nav>
      </div>

      {/* Feedback banners */}
      {notice && (
        <div
          role="status"
          className="border-brand-400/35 bg-brand-400/10 mx-auto flex max-w-2xl items-center justify-between gap-3 border px-4 py-2.5 text-sm text-white"
        >
          <span className="flex items-center gap-2">
            <CheckIcon className="text-brand-300 size-4 shrink-0" />
            {notice}
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="shrink-0 text-xs font-semibold text-white/75 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="mx-auto flex max-w-2xl items-center justify-between gap-3 border border-red-400/35 bg-red-500/10 px-4 py-2.5 text-sm text-red-100"
        >
          <span className="flex items-center gap-2">
            <AlertCircleIcon className="size-4 shrink-0 text-red-400" />
            {submitError}
          </span>
          <button
            type="button"
            onClick={() => setSubmitError(null)}
            className="shrink-0 text-xs font-semibold text-red-200 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Centered outlined step form */}
      <div className="mx-auto max-w-2xl space-y-4 border border-white/20 bg-black p-4 sm:p-5">
        <div>
          <h2 className="text-sm font-semibold text-white">
            {currentStep.number}. {currentStep.label}
          </h2>
          <p className="mt-0.5 text-[11px] text-white/55">{currentStep.subtitle}</p>
        </div>

        {currentStep.id === 'info' && (
          <WebsiteInfoSection
            locale={locale}
            config={draft}
            activeBranches={data.activeBranches}
            errors={errors}
            onChange={updateDraft}
          />
        )}

        {currentStep.id === 'branding' && (
          <WebsiteBrandingSection config={draft} errors={errors} onChange={updateDraft} />
        )}

        {currentStep.id === 'services-photos' && (
          <WebsiteServicesPhotosSection config={draft} errors={errors} onChange={updateDraft} />
        )}

        {currentStep.id === 'policies-faqs' && (
          <WebsitePoliciesFaqsSection config={draft} errors={errors} onChange={updateDraft} />
        )}

        {/* Step navigation footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-3.5">
          <div>
            {!isFirstStep && (
              <button
                type="button"
                disabled={saving}
                onClick={handleBack}
                className="focus-visible:outline-brand-400 inline-flex h-9 items-center justify-center gap-1.5 border border-white/20 bg-black/30 px-3.5 text-xs font-semibold text-white hover:border-white/40 hover:bg-white/10 focus-visible:outline-2 disabled:opacity-50"
              >
                <ChevronLeftIcon className="size-3.5" />
                Previous Step
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="hidden text-[11px] text-white/45 sm:inline">
              Auto-saves after each step
            </span>
            {isLastStep ? (
              <button
                type="button"
                disabled={saving}
                onClick={() => persistStep({ finish: true })}
                className="bg-brand-400 hover:bg-brand-300 focus-visible:outline-brand-400 inline-flex h-9 items-center justify-center gap-1.5 px-4 text-xs font-semibold text-black focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50"
              >
                <CheckIcon className="size-3.5" />
                {saving ? 'Publishing…' : 'Save & Publish'}
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={() => persistStep({ advanceTo: stepIndex + 1 })}
                className="bg-brand-400 hover:bg-brand-300 focus-visible:outline-brand-400 inline-flex h-9 items-center justify-center gap-1.5 px-4 text-xs font-semibold text-black focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50"
              >
                <span>{saving ? 'Saving…' : 'Save & Next'}</span>
                {!saving && <ArrowRightIcon className="size-3.5" />}
              </button>
            )}
          </div>
        </div>
      </div>

      {previewModal && (
        <WebsitePreviewModal
          basePreviewUrl={previewModal.basePreviewUrl}
          initialTemplate={previewModal.template}
          selectedTemplate={draft.template}
          hasUnsavedChanges={isDirty}
          onUseTemplate={(template) => {
            updateDraft({ template });
            setPreviewModal(null);
          }}
          onClose={() => setPreviewModal(null)}
        />
      )}
    </div>
  );
}
