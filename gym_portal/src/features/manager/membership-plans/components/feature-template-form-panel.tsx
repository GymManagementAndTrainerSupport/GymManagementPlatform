'use client';

import { useEffect, useId, useRef, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import {
  portalFieldSurface,
  portalPrimaryButton,
  portalQuietButton,
} from '@/shared/layout/portal/portal-styles';
import { CloseIcon } from '@/shared/ui/icons';
import { createFeatureTemplateAction, updateFeatureTemplateAction } from '../actions';
import { PLAN_LIMITS, cloneFeaturesForEditor } from '../lib/membership-plans-rules';
import type {
  FeatureTemplateRecord,
  SaveTemplateFieldErrors,
  SaveTemplateInput,
} from '../types/membership-plans.types';
import { FeatureListEditor } from './feature-list-editor';

const LABEL_CLASS =
  'mb-1 block text-[10px] font-semibold tracking-[0.08em] text-white/55 uppercase';

/**
 * Compact vertical Create / Edit Feature Template modal rendered via native <dialog>
 * so it sits cleanly above the portal header on every screen size.
 */
export function FeatureTemplateFormPanel({
  locale,
  editing,
  onClose,
  onSaved,
}: {
  locale: Locale;
  editing: FeatureTemplateRecord | null;
  onClose: () => void;
  onSaved: (template: FeatureTemplateRecord, isEdit: boolean) => void;
}) {
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [form, setForm] = useState<SaveTemplateInput>(() =>
    editing
      ? {
          name: editing.name,
          description: editing.description ?? '',
          features: cloneFeaturesForEditor(editing.features),
        }
      : { name: '', description: '', features: [] }
  );
  const [errors, setErrors] = useState<SaveTemplateFieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setErrors({});
    setSubmitError(null);

    startTransition(async () => {
      const result = editing
        ? await updateFeatureTemplateAction(locale, editing.id, form)
        : await createFeatureTemplateAction(locale, form);

      if (!result.ok) {
        if (result.fieldErrors) setErrors(result.fieldErrors);
        setSubmitError(result.message);
        return;
      }

      onSaved(result.template, Boolean(editing));
    });
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`${id}-title`}
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current && !pending) onClose();
      }}
      className="font-display border-t-brand-400 sm:border-l-brand-400 m-auto mb-0 flex max-h-[90dvh] w-full max-w-none flex-col border border-t-2 border-white/15 bg-zinc-950 p-0 text-white shadow-[-16px_0_48px_rgba(0,0,0,0.65)] backdrop:bg-black/70 backdrop:backdrop-blur-sm sm:my-0 sm:mr-0 sm:ml-auto sm:h-dvh sm:max-h-dvh sm:w-[calc(100%-2rem)] sm:max-w-[26rem] sm:border-t-0 sm:border-l"
    >
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5">
        <h2
          id={`${id}-title`}
          className="font-heading text-xl font-semibold tracking-[0.02em] uppercase"
        >
          {editing ? 'Edit Template' : 'Create Template'}
        </h2>
        <button
          type="button"
          onClick={onClose}
          disabled={pending}
          aria-label="Close template form"
          className="focus-visible:outline-brand-400 grid size-8 shrink-0 place-items-center border border-white/15 text-white/75 hover:bg-white/10 hover:text-white focus-visible:outline-2 disabled:opacity-40"
        >
          <CloseIcon className="size-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto px-5 py-4">
          {submitError && (
            <p
              role="alert"
              className="border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
            >
              {submitError}
            </p>
          )}

          <div>
            <label htmlFor={`${id}-name`} className={LABEL_CLASS}>
              Template Name <span className="text-rose-300">*</span>
            </label>
            <input
              id={`${id}-name`}
              type="text"
              maxLength={PLAN_LIMITS.nameMax}
              value={form.name}
              onChange={(e) => {
                setForm((cur) => ({ ...cur, name: e.target.value }));
                if (errors.name) setErrors((cur) => ({ ...cur, name: undefined }));
              }}
              placeholder="e.g. Standard Plan Template"
              disabled={pending}
              className={`${portalFieldSurface} h-9 w-full px-3 text-xs`}
            />
            {errors.name && <p className="mt-1 text-xs text-rose-300">{errors.name}</p>}
          </div>

          <div>
            <label htmlFor={`${id}-desc`} className={LABEL_CLASS}>
              Description <span className="font-normal text-white/35">(optional)</span>
            </label>
            <textarea
              id={`${id}-desc`}
              rows={2}
              maxLength={PLAN_LIMITS.descriptionMax}
              value={form.description}
              onChange={(e) => setForm((cur) => ({ ...cur, description: e.target.value }))}
              placeholder="Short note about this preset"
              disabled={pending}
              className={`${portalFieldSurface} w-full p-2.5 text-xs`}
            />
            {errors.description && (
              <p className="mt-1 text-xs text-rose-300">{errors.description}</p>
            )}
          </div>

          <div className="space-y-2 border-t border-white/10 pt-3">
            <p className={LABEL_CLASS}>Features</p>
            <FeatureListEditor
              features={form.features}
              onChange={(next) => {
                setForm((cur) => ({ ...cur, features: next }));
                if (errors.features) setErrors((cur) => ({ ...cur, features: undefined }));
              }}
              disabled={pending}
              error={errors.features}
            />
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-white/10 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            className={`${portalQuietButton} h-9 px-3 text-xs disabled:opacity-40`}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={pending}
            className={`${portalPrimaryButton} h-9 px-4 text-xs`}
          >
            {pending ? 'Saving...' : 'Save Template'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
