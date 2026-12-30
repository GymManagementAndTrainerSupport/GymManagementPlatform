'use client';

import { useEffect, useId, useRef, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import {
  portalFieldSurface,
  portalPrimaryButton,
  portalQuietButton,
} from '@/shared/layout/portal/portal-styles';
import { CloseIcon } from '@/shared/ui/icons';
import { createMembershipPlanAction, updateMembershipPlanAction } from '../actions';
import {
  DURATION_UNIT_OPTIONS,
  PLAN_LIMITS,
  cloneFeaturesForEditor,
} from '../lib/membership-plans-rules';
import type {
  FeatureTemplateRecord,
  MembershipPlanRecord,
  PlanBranchOption,
  PlanDurationUnit,
  PlanStatus,
  SavePlanFieldErrors,
  SavePlanInput,
} from '../types/membership-plans.types';
import { FeatureListEditor } from './feature-list-editor';

const LABEL_CLASS =
  'mb-1 block text-[10px] font-semibold tracking-[0.08em] text-white/55 uppercase';

function buildInitialPlanInput(
  editing: MembershipPlanRecord | null,
  branches: PlanBranchOption[]
): SavePlanInput {
  if (editing) {
    return {
      name: editing.name,
      description: editing.description ?? '',
      price: String(editing.price),
      durationValue: String(editing.durationValue),
      durationUnit: editing.durationUnit,
      allBranches: editing.allBranches,
      branchIds: [...editing.branchIds],
      status: editing.status,
      features: cloneFeaturesForEditor(editing.features),
      appliedTemplateName: editing.appliedTemplateName,
    };
  }

  return {
    name: '',
    description: '',
    price: '',
    durationValue: '1',
    durationUnit: 'MONTHS',
    allBranches: branches.length > 1,
    branchIds: branches.map((branch) => branch.id),
    status: 'ACTIVE',
    features: [],
    appliedTemplateName: null,
  };
}

/**
 * Compact vertical Create / Edit Membership Plan modal rendered via native <dialog>
 * so it always sits cleanly above the portal header on every screen size.
 */
export function MembershipPlanFormPanel({
  locale,
  branches,
  templates,
  editing,
  onClose,
  onSaved,
}: {
  locale: Locale;
  branches: PlanBranchOption[];
  templates: FeatureTemplateRecord[];
  editing: MembershipPlanRecord | null;
  onClose: () => void;
  onSaved: (plan: MembershipPlanRecord, isEdit: boolean) => void;
}) {
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [form, setForm] = useState<SavePlanInput>(() => buildInitialPlanInput(editing, branches));
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [templateNotice, setTemplateNotice] = useState<string | null>(null);
  const [errors, setErrors] = useState<SavePlanFieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  const setField = <K extends keyof SavePlanInput>(key: K, value: SavePlanInput[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    if (key in errors) {
      setErrors((current) => {
        const next = { ...current };
        delete next[key as keyof SavePlanFieldErrors];
        return next;
      });
    }
  };

  const toggleBranch = (branchId: string) => {
    setForm((current) => {
      const exists = current.branchIds.includes(branchId);
      return {
        ...current,
        branchIds: exists
          ? current.branchIds.filter((item) => item !== branchId)
          : [...current.branchIds, branchId],
      };
    });
    if (errors.branchIds) {
      setErrors((current) => {
        const next = { ...current };
        delete next.branchIds;
        return next;
      });
    }
  };

  const handleApplyTemplate = () => {
    const template = templates.find((item) => item.id === selectedTemplateId);
    if (!template) return;

    setForm((current) => ({
      ...current,
      features: cloneFeaturesForEditor(template.features),
      appliedTemplateName: template.name,
    }));
    setErrors((current) => {
      const next = { ...current };
      delete next.features;
      return next;
    });
    setTemplateNotice(`Copied ${template.features.length} features from "${template.name}".`);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setErrors({});
    setSubmitError(null);

    startTransition(async () => {
      const result = editing
        ? await updateMembershipPlanAction(locale, editing.id, form)
        : await createMembershipPlanAction(locale, form);

      if (!result.ok) {
        if (result.fieldErrors) setErrors(result.fieldErrors);
        setSubmitError(result.message);
        return;
      }

      onSaved(result.plan, Boolean(editing));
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
          {editing ? 'Edit Plan' : 'Create Plan'}
        </h2>
        <button
          type="button"
          onClick={onClose}
          disabled={pending}
          aria-label="Close plan form"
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
              Plan Name <span className="text-rose-300">*</span>
            </label>
            <input
              id={`${id}-name`}
              type="text"
              maxLength={PLAN_LIMITS.nameMax}
              value={form.name}
              onChange={(e) => setField('name', e.target.value)}
              placeholder="e.g. Standard Monthly"
              disabled={pending}
              className={`${portalFieldSurface} h-9 w-full px-3 text-xs`}
            />
            {errors.name && <p className="mt-1 text-xs text-rose-300">{errors.name}</p>}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor={`${id}-price`} className={LABEL_CLASS}>
                Price (ETB) <span className="text-rose-300">*</span>
              </label>
              <input
                id={`${id}-price`}
                type="number"
                min={1}
                step="any"
                value={form.price}
                onChange={(e) => setField('price', e.target.value)}
                placeholder="2400"
                disabled={pending}
                className={`${portalFieldSurface} h-9 w-full px-3 text-xs tabular-nums`}
              />
              {errors.price && <p className="mt-1 text-xs text-rose-300">{errors.price}</p>}
            </div>

            <div>
              <label htmlFor={`${id}-status`} className={LABEL_CLASS}>
                Status
              </label>
              <select
                id={`${id}-status`}
                value={form.status}
                onChange={(e) => setField('status', e.target.value as PlanStatus)}
                disabled={pending}
                className={`${portalFieldSurface} h-9 w-full px-2.5 text-xs`}
              >
                <option value="ACTIVE" className="bg-zinc-900">
                  Active
                </option>
                <option value="INACTIVE" className="bg-zinc-900">
                  Inactive
                </option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor={`${id}-duration`} className={LABEL_CLASS}>
                Duration <span className="text-rose-300">*</span>
              </label>
              <input
                id={`${id}-duration`}
                type="number"
                min={1}
                max={365}
                step={1}
                value={form.durationValue}
                onChange={(e) => setField('durationValue', e.target.value)}
                disabled={pending}
                className={`${portalFieldSurface} h-9 w-full px-3 text-xs tabular-nums`}
              />
              {errors.durationValue && (
                <p className="mt-1 text-xs text-rose-300">{errors.durationValue}</p>
              )}
            </div>

            <div>
              <label htmlFor={`${id}-unit`} className={LABEL_CLASS}>
                Unit
              </label>
              <select
                id={`${id}-unit`}
                value={form.durationUnit}
                onChange={(e) => setField('durationUnit', e.target.value as PlanDurationUnit)}
                disabled={pending}
                className={`${portalFieldSurface} h-9 w-full px-2.5 text-xs`}
              >
                {DURATION_UNIT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value} className="bg-zinc-900">
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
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
              onChange={(e) => setField('description', e.target.value)}
              placeholder="Short summary of this plan"
              disabled={pending}
              className={`${portalFieldSurface} w-full p-2.5 text-xs`}
            />
            {errors.description && (
              <p className="mt-1 text-xs text-rose-300">{errors.description}</p>
            )}
          </div>

          {/* Branch Access */}
          <div className="space-y-2 border-t border-white/10 pt-3">
            <p className={LABEL_CLASS}>Branch Access</p>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-white/90">
              <input
                type="checkbox"
                checked={form.allBranches}
                disabled={pending}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setForm((current) => ({
                    ...current,
                    allBranches: checked,
                    branchIds: checked ? branches.map((b) => b.id) : current.branchIds,
                  }));
                }}
                className="accent-brand-400 size-4 shrink-0"
              />
              <span>Valid at all branches</span>
            </label>

            {!form.allBranches && (
              <div className="space-y-1.5 pl-1">
                {branches.map((branch) => (
                  <label
                    key={branch.id}
                    className="flex cursor-pointer items-center gap-2 text-xs text-white/75"
                  >
                    <input
                      type="checkbox"
                      checked={form.branchIds.includes(branch.id)}
                      disabled={pending}
                      onChange={() => toggleBranch(branch.id)}
                      className="accent-brand-400 size-4 shrink-0"
                    />
                    <span>{branch.name}</span>
                  </label>
                ))}
              </div>
            )}
            {errors.branchIds && <p className="text-xs text-rose-300">{errors.branchIds}</p>}
          </div>

          {/* Features & Template */}
          <div className="space-y-2.5 border-t border-white/10 pt-3">
            <p className={LABEL_CLASS}>Features</p>

            {templates.length > 0 && (
              <div className="flex gap-1.5">
                <select
                  aria-label="Select feature template"
                  value={selectedTemplateId}
                  onChange={(e) => setSelectedTemplateId(e.target.value)}
                  disabled={pending}
                  className={`${portalFieldSurface} h-8 min-w-0 flex-1 px-2 text-xs`}
                >
                  <option value="" className="bg-zinc-900">
                    Copy from template...
                  </option>
                  {templates.map((template) => (
                    <option key={template.id} value={template.id} className="bg-zinc-900">
                      {template.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={pending || !selectedTemplateId}
                  onClick={handleApplyTemplate}
                  className={`${portalQuietButton} h-8 shrink-0 px-2.5 text-xs disabled:opacity-40`}
                >
                  Apply
                </button>
              </div>
            )}

            {templateNotice && <p className="text-brand-300 text-[11px]">{templateNotice}</p>}

            <FeatureListEditor
              features={form.features}
              onChange={(next) => {
                setField('features', next);
                if (errors.features) {
                  setErrors((current) => {
                    const updated = { ...current };
                    delete updated.features;
                    return updated;
                  });
                }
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
            {pending ? 'Saving...' : editing ? 'Save Plan' : 'Create Plan'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
