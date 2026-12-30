'use client';

import { useMemo, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import {
  portalGlassPanel,
  portalPrimaryButton,
  portalQuietButton,
} from '@/shared/layout/portal/portal-styles';
import { AlertCircleIcon, BanIcon, CheckIcon, PlusIcon } from '@/shared/ui/icons';
import { PortalSearchField } from '@/shared/ui/portal-search-field';
import { deleteFeatureTemplateAction, duplicateFeatureTemplateAction } from '../actions';
import {
  countExcludedFeatures,
  countIncludedFeatures,
  filterTemplates,
} from '../lib/membership-plans-rules';
import type { FeatureTemplateRecord } from '../types/membership-plans.types';

/**
 * Reusable Feature Templates library section inside the Membership Plans page.
 * Lets Managers create, edit, duplicate, and safely delete presets (with confirmation).
 */
export function FeatureTemplatesSection({
  locale,
  templates,
  onCreate,
  onEdit,
  onTemplateDuplicated,
  onTemplateDeleted,
  onError,
}: {
  locale: Locale;
  templates: FeatureTemplateRecord[];
  onCreate: () => void;
  onEdit: (template: FeatureTemplateRecord) => void;
  onTemplateDuplicated: (copy: FeatureTemplateRecord) => void;
  onTemplateDeleted: (deletedId: string, name: string) => void;
  onError: (message: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const matching = useMemo(() => filterTemplates(templates, search), [templates, search]);

  const handleDuplicate = (templateId: string) => {
    startTransition(async () => {
      const result = await duplicateFeatureTemplateAction(locale, templateId);
      if (!result.ok) {
        onError(result.message);
        return;
      }
      onTemplateDuplicated(result.template);
    });
  };

  const handleDelete = (template: FeatureTemplateRecord) => {
    startTransition(async () => {
      const result = await deleteFeatureTemplateAction(locale, template.id);
      if (!result.ok) {
        onError(result.message);
        return;
      }
      setConfirmDeleteId(null);
      onTemplateDeleted(result.deletedId, template.name);
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <PortalSearchField
          label="Search feature templates"
          value={search}
          onChange={setSearch}
          placeholder="Search template name or feature"
          className="w-full sm:max-w-sm"
        />
        <p className="text-xs text-white/60">
          Templates are copied into plans when applied; editing a template never changes existing
          plans.
        </p>
      </div>

      {templates.length === 0 ? (
        <section className={`${portalGlassPanel} px-6 py-12 text-center`}>
          <p className="text-sm font-semibold text-white">No feature templates saved yet.</p>
          <p className="mt-1 text-xs text-white/65">
            Create reusable presets like Basic, Standard, or Premium to speed up plan creation.
          </p>
          <button type="button" onClick={onCreate} className={`${portalPrimaryButton} mt-4`}>
            <PlusIcon className="size-4" />
            Create Template
          </button>
        </section>
      ) : matching.length === 0 ? (
        <section className={`${portalGlassPanel} px-6 py-10 text-center`}>
          <p className="text-sm font-semibold text-white">No templates match your search.</p>
        </section>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {matching.map((template) => {
            const includedCount = countIncludedFeatures(template.features);
            const excludedCount = countExcludedFeatures(template.features);
            const isConfirmingDelete = confirmDeleteId === template.id;

            return (
              <article
                key={template.id}
                className={`${portalGlassPanel} flex min-h-[19rem] flex-col justify-between p-5`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-semibold text-white">{template.name}</h3>
                    <span className="shrink-0 text-xs text-white/60 tabular-nums">
                      {includedCount} incl.
                      {excludedCount > 0 ? ` · ${excludedCount} excl.` : ''}
                    </span>
                  </div>

                  {template.description && (
                    <p className="mt-1.5 text-xs leading-relaxed text-white/70">
                      {template.description}
                    </p>
                  )}

                  <ul className="mt-3.5 space-y-1.5 border-t border-white/10 pt-3">
                    {template.features.slice(0, 5).map((feature) => (
                      <li key={feature.id} className="flex items-start gap-2 text-xs">
                        <span
                          className={`mt-0.5 shrink-0 ${
                            feature.included ? 'text-brand-400' : 'text-white/35'
                          }`}
                        >
                          {feature.included ? (
                            <CheckIcon className="size-3.5" />
                          ) : (
                            <BanIcon className="size-3.5" />
                          )}
                        </span>
                        <span
                          className={`min-w-0 flex-1 truncate ${
                            feature.included ? 'text-white/85' : 'text-white/45 line-through'
                          }`}
                        >
                          {feature.name}
                          {feature.usageLimit && (
                            <span className="text-white/50"> · {feature.usageLimit}</span>
                          )}
                        </span>
                      </li>
                    ))}
                    {template.features.length > 5 && (
                      <li className="text-[11px] text-white/50">
                        + {template.features.length - 5} more features
                      </li>
                    )}
                  </ul>
                </div>

                {isConfirmingDelete ? (
                  <div className="mt-4 space-y-2.5 border border-rose-400/35 bg-rose-500/10 p-3">
                    <div className="flex items-start gap-2 text-xs text-rose-100">
                      <AlertCircleIcon className="mt-0.5 size-3.5 shrink-0 text-rose-300" />
                      <span>
                        Delete &ldquo;{template.name}&rdquo;? Existing plans that used it keep their
                        own features.
                      </span>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => setConfirmDeleteId(null)}
                        className={`${portalQuietButton} h-8 px-2.5 text-xs`}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => handleDelete(template)}
                        className="inline-flex h-8 items-center bg-rose-500 px-3 text-xs font-semibold text-white hover:bg-rose-400 disabled:opacity-50"
                      >
                        {pending ? 'Deleting...' : 'Delete'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => onEdit(template)}
                      className={`${portalQuietButton} h-8 px-3 text-xs`}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => handleDuplicate(template.id)}
                      className={`${portalQuietButton} h-8 px-3 text-xs`}
                    >
                      Duplicate
                    </button>
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => setConfirmDeleteId(template.id)}
                      className="ms-auto inline-flex h-8 items-center border border-rose-400/30 px-2.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/15 disabled:opacity-40"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
