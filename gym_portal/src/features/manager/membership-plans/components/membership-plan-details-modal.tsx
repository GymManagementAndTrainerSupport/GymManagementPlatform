'use client';

import { useEffect, useId, useRef, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import {
  portalField,
  portalFieldSurface,
  portalPrimaryButton,
  portalQuietButton,
} from '@/shared/layout/portal/portal-styles';
import { AlertCircleIcon, BanIcon, CheckIcon, CloseIcon, PencilIcon } from '@/shared/ui/icons';
import { formatShortDate } from '@/shared/utils/format-date';
import { formatPrice } from '@/shared/utils/format-price';
import {
  deleteMembershipPlanAction,
  duplicateMembershipPlanAction,
  setMembershipPlanStatusAction,
  updateMembershipPlanAction,
} from '../actions';
import {
  DURATION_UNIT_OPTIONS,
  PLAN_LIMITS,
  cloneFeaturesForEditor,
  countExcludedFeatures,
  countIncludedFeatures,
  formatPlanDuration,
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

function toEditForm(plan: MembershipPlanRecord): SavePlanInput {
  return {
    name: plan.name,
    description: plan.description ?? '',
    price: String(plan.price),
    durationValue: String(plan.durationValue),
    durationUnit: plan.durationUnit,
    allBranches: plan.allBranches,
    branchIds: [...plan.branchIds],
    status: plan.status,
    features: cloneFeaturesForEditor(plan.features),
    appliedTemplateName: plan.appliedTemplateName,
  };
}

/**
 * Compact vertical modal for inspecting and quickly editing a membership plan inline.
 * Opens centered as a narrow vertical card on desktop and as a bottom sheet on small screens.
 */
export function MembershipPlanDetailsModal({
  locale,
  plan,
  branches,
  templates,
  initialEditing = false,
  onClose,
  onPlanUpdated,
  onPlanDuplicated,
  onPlanDeleted,
}: {
  locale: Locale;
  plan: MembershipPlanRecord;
  branches: PlanBranchOption[];
  templates: FeatureTemplateRecord[];
  initialEditing?: boolean;
  onClose: () => void;
  onPlanUpdated: (updated: MembershipPlanRecord, notice: string) => void;
  onPlanDuplicated: (copy: MembershipPlanRecord) => void;
  onPlanDeleted: (deletedId: string, name: string) => void;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [isEditing, setIsEditing] = useState(initialEditing);
  const [form, setForm] = useState<SavePlanInput>(() => toEditForm(plan));
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [templateNotice, setTemplateNotice] = useState<string | null>(null);
  const [errors, setErrors] = useState<SavePlanFieldErrors>({});
  const [confirmToggle, setConfirmToggle] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  const isActive = plan.status === 'ACTIVE';
  const canDelete = !plan.hasHistoricalRecords && plan.activeMembersCount === 0;
  const includedCount = countIncludedFeatures(plan.features);
  const excludedCount = countExcludedFeatures(plan.features);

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

  const startEdit = () => {
    setForm(toEditForm(plan));
    setErrors({});
    setActionError(null);
    setTemplateNotice(null);
    setConfirmToggle(false);
    setIsEditing(true);
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setErrors({});
    setActionError(null);
    setTemplateNotice(null);
  };

  const handleSaveEdit = (event: React.FormEvent) => {
    event.preventDefault();
    setErrors({});
    setActionError(null);
    startTransition(async () => {
      const result = await updateMembershipPlanAction(locale, plan.id, form);
      if (!result.ok) {
        if (result.fieldErrors) setErrors(result.fieldErrors);
        setActionError(result.message);
        return;
      }
      setIsEditing(false);
      setTemplateNotice(null);
      onPlanUpdated(result.plan, `Saved changes to "${result.plan.name}".`);
    });
  };

  const handleToggleStatus = () => {
    setActionError(null);
    const nextStatus = isActive ? 'INACTIVE' : 'ACTIVE';
    startTransition(async () => {
      const result = await setMembershipPlanStatusAction(locale, plan.id, nextStatus);
      if (!result.ok) {
        setActionError(result.message);
        return;
      }
      setConfirmToggle(false);
      onPlanUpdated(
        result.plan,
        nextStatus === 'INACTIVE'
          ? `"${result.plan.name}" deactivated. Existing member subscriptions remain intact.`
          : `"${result.plan.name}" is now active and available for new sales.`
      );
    });
  };

  const handleDuplicate = () => {
    setActionError(null);
    startTransition(async () => {
      const result = await duplicateMembershipPlanAction(locale, plan.id);
      if (!result.ok) {
        setActionError(result.message);
        return;
      }
      onPlanDuplicated(result.plan);
    });
  };

  const handleDelete = () => {
    setActionError(null);
    startTransition(async () => {
      const result = await deleteMembershipPlanAction(locale, plan.id);
      if (!result.ok) {
        setActionError(result.message);
        setConfirmDelete(false);
        return;
      }
      onPlanDeleted(result.deletedId, plan.name);
    });
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current && !pending) onClose();
      }}
      className="font-display border-t-brand-400 m-auto mb-0 flex max-h-[90dvh] w-full max-w-none flex-col border border-t-2 border-white/15 bg-zinc-950 p-0 text-white shadow-[0_24px_60px_rgba(0,0,0,0.65)] backdrop:bg-black/70 backdrop:backdrop-blur-sm sm:mb-auto sm:max-h-[86dvh] sm:w-[calc(100%-2rem)] sm:max-w-[26rem]"
    >
      {/* Compact Vertical Header */}
      <div className="flex shrink-0 items-start justify-between gap-3 border-b border-white/10 px-5 py-4">
        <div className="min-w-0">
          <h2
            id={titleId}
            className="font-heading truncate text-xl leading-tight font-semibold tracking-[0.02em] uppercase"
          >
            {isEditing ? 'Edit Plan' : plan.name}
          </h2>
          {!isEditing && (
            <p className="mt-1 flex items-center gap-2 text-xs text-white/65 tabular-nums">
              <span className="text-brand-400 font-semibold">
                {formatPrice(plan.price, plan.currency, locale)}
              </span>
              <span>· {formatPlanDuration(plan.durationValue, plan.durationUnit)}</span>
              {!isActive && (
                <span className="size-1.5 rounded-full bg-red-500" aria-hidden="true" />
              )}
              <span>{isActive ? 'Active' : 'Inactive'}</span>
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={pending}
          aria-label="Close plan modal"
          className="focus-visible:outline-brand-400 grid size-8 shrink-0 place-items-center border border-white/15 text-white/75 hover:bg-white/10 hover:text-white focus-visible:outline-2 disabled:opacity-40"
        >
          <CloseIcon className="size-4" />
        </button>
      </div>

      {isEditing ? (
        <form onSubmit={handleSaveEdit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
            {actionError && (
              <p
                role="alert"
                className="border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
              >
                {actionError}
              </p>
            )}

            <div>
              <label htmlFor={`${titleId}-name`} className={LABEL_CLASS}>
                Plan Name <span className="text-rose-300">*</span>
              </label>
              <input
                id={`${titleId}-name`}
                type="text"
                maxLength={PLAN_LIMITS.nameMax}
                value={form.name}
                onChange={(e) => setField('name', e.target.value)}
                disabled={pending}
                className={`${portalField} h-9 w-full px-3 text-xs`}
              />
              {errors.name && <p className="mt-1 text-xs text-rose-300">{errors.name}</p>}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor={`${titleId}-price`} className={LABEL_CLASS}>
                  Price (ETB) <span className="text-rose-300">*</span>
                </label>
                <input
                  id={`${titleId}-price`}
                  type="number"
                  min={1}
                  step="any"
                  value={form.price}
                  onChange={(e) => setField('price', e.target.value)}
                  disabled={pending}
                  className={`${portalField} h-9 w-full px-3 text-xs tabular-nums`}
                />
                {errors.price && <p className="mt-1 text-xs text-rose-300">{errors.price}</p>}
              </div>

              <div>
                <label htmlFor={`${titleId}-status`} className={LABEL_CLASS}>
                  Status
                </label>
                <select
                  id={`${titleId}-status`}
                  value={form.status}
                  onChange={(e) => setField('status', e.target.value as PlanStatus)}
                  disabled={pending}
                  className={`${portalField} h-9 w-full px-2.5 text-xs`}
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
                <label htmlFor={`${titleId}-dur`} className={LABEL_CLASS}>
                  Duration <span className="text-rose-300">*</span>
                </label>
                <input
                  id={`${titleId}-dur`}
                  type="number"
                  min={1}
                  max={365}
                  step={1}
                  value={form.durationValue}
                  onChange={(e) => setField('durationValue', e.target.value)}
                  disabled={pending}
                  className={`${portalField} h-9 w-full px-3 text-xs tabular-nums`}
                />
                {errors.durationValue && (
                  <p className="mt-1 text-xs text-rose-300">{errors.durationValue}</p>
                )}
              </div>

              <div>
                <label htmlFor={`${titleId}-unit`} className={LABEL_CLASS}>
                  Unit
                </label>
                <select
                  id={`${titleId}-unit`}
                  value={form.durationUnit}
                  onChange={(e) => setField('durationUnit', e.target.value as PlanDurationUnit)}
                  disabled={pending}
                  className={`${portalField} h-9 w-full px-2.5 text-xs`}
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
              <label htmlFor={`${titleId}-desc`} className={LABEL_CLASS}>
                Description
              </label>
              <textarea
                id={`${titleId}-desc`}
                rows={2}
                maxLength={PLAN_LIMITS.descriptionMax}
                value={form.description}
                onChange={(e) => setField('description', e.target.value)}
                disabled={pending}
                className={`${portalFieldSurface} w-full p-2.5 text-xs`}
              />
              {errors.description && (
                <p className="mt-1 text-xs text-rose-300">{errors.description}</p>
              )}
            </div>

            <div className="space-y-2 border-t border-white/10 pt-3">
              <p className={LABEL_CLASS}>Branch Access</p>
              <label className="flex cursor-pointer items-center gap-2 text-xs text-white/90">
                <input
                  type="checkbox"
                  checked={form.allBranches}
                  disabled={pending}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setForm((cur) => ({
                      ...cur,
                      allBranches: checked,
                      branchIds: checked ? branches.map((b) => b.id) : cur.branchIds,
                    }));
                  }}
                  className="accent-brand-400 size-3.5"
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
                        className="accent-brand-400 size-3.5"
                      />
                      <span>{branch.name}</span>
                    </label>
                  ))}
                </div>
              )}
              {errors.branchIds && <p className="text-xs text-rose-300">{errors.branchIds}</p>}
            </div>

            <div className="space-y-2.5 border-t border-white/10 pt-3">
              <p className={LABEL_CLASS}>Features</p>

              {templates.length > 0 && (
                <div className="flex gap-1.5">
                  <select
                    aria-label="Apply feature template"
                    value={selectedTemplateId}
                    onChange={(e) => setSelectedTemplateId(e.target.value)}
                    disabled={pending}
                    className={`${portalField} h-8 min-w-0 flex-1 px-2 text-xs`}
                  >
                    <option value="" className="bg-zinc-900">
                      Copy from template...
                    </option>
                    {templates.map((tpl) => (
                      <option key={tpl.id} value={tpl.id} className="bg-zinc-900">
                        {tpl.name}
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
              onClick={cancelEdit}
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
              {pending ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      ) : (
        <>
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
            {actionError && (
              <p
                role="alert"
                className="border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
              >
                {actionError}
              </p>
            )}

            {confirmToggle && (
              <div className="space-y-2.5 border border-rose-400/35 bg-rose-500/10 p-3">
                <div className="flex items-start gap-2 text-xs">
                  <AlertCircleIcon className="mt-0.5 size-3.5 shrink-0 text-rose-300" />
                  <p className="text-white/85">
                    {isActive
                      ? 'Deactivate this plan? New sales will stop, while existing memberships stay intact.'
                      : 'Activate this plan for new sales and renewals?'}
                  </p>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => setConfirmToggle(false)}
                    className={`${portalQuietButton} h-8 px-2.5 text-xs`}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={handleToggleStatus}
                    className={`inline-flex h-8 items-center px-3 text-xs font-semibold disabled:opacity-50 ${
                      isActive
                        ? 'bg-rose-500 text-white hover:bg-rose-400'
                        : 'bg-brand-400 hover:bg-brand-300 text-black'
                    }`}
                  >
                    {pending ? 'Updating...' : isActive ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              </div>
            )}

            {confirmDelete && (
              <div className="space-y-2.5 border border-rose-400/35 bg-rose-500/10 p-3">
                <div className="flex items-start gap-2 text-xs">
                  <AlertCircleIcon className="mt-0.5 size-3.5 shrink-0 text-rose-300" />
                  <p className="text-white/85">
                    {canDelete
                      ? `Delete "${plan.name}" permanently? This action cannot be undone.`
                      : 'This plan has existing memberships or payment history and cannot be deleted. Deactivate it instead.'}
                  </p>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => setConfirmDelete(false)}
                    className={`${portalQuietButton} h-8 px-2.5 text-xs`}
                  >
                    {canDelete ? 'Cancel' : 'Close'}
                  </button>
                  {canDelete ? (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={handleDelete}
                      className="inline-flex h-8 items-center bg-rose-500 px-3 text-xs font-semibold text-white hover:bg-rose-400 disabled:opacity-50"
                    >
                      {pending ? 'Deleting...' : 'Delete'}
                    </button>
                  ) : (
                    isActive && (
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => {
                          setConfirmDelete(false);
                          setConfirmToggle(true);
                        }}
                        className="inline-flex h-8 items-center border border-rose-400/40 bg-rose-500/20 px-3 text-xs font-semibold text-rose-100 hover:bg-rose-500/30"
                      >
                        Deactivate Instead
                      </button>
                    )
                  )}
                </div>
              </div>
            )}

            {plan.description && (
              <p className="text-xs leading-relaxed text-white/75">{plan.description}</p>
            )}

            {/* Vertical Info Stack */}
            <dl className="space-y-2.5 border-y border-white/10 py-3.5 text-xs">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-white/50">Branch access</dt>
                <dd className="text-right font-medium text-white">
                  {plan.allBranches ? 'All branches' : plan.branchNames.join(', ')}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-white/50">Features</dt>
                <dd className="text-right text-white">
                  {includedCount} included
                  {excludedCount > 0 ? ` · ${excludedCount} excluded` : ''}
                </dd>
              </div>
              {plan.appliedTemplateName && (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-white/50">Preset origin</dt>
                  <dd className="text-right text-white/80">{plan.appliedTemplateName}</dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-3">
                <dt className="text-white/50">Updated</dt>
                <dd className="text-right text-white/80">
                  {formatShortDate(plan.updatedAt, locale)}
                </dd>
              </div>
            </dl>

            {/* Vertical Feature Checklist */}
            <div>
              <p className={`${LABEL_CLASS} mb-2`}>Plan Features</p>
              {plan.features.length === 0 ? (
                <p className="text-xs text-white/50">No features configured yet.</p>
              ) : (
                <ul className="space-y-2">
                  {plan.features.map((feature) => (
                    <li key={feature.id} className="flex items-start gap-2 text-xs">
                      <span
                        className={`mt-0.5 shrink-0 ${
                          feature.included ? 'text-brand-400' : 'text-white/30'
                        }`}
                      >
                        {feature.included ? (
                          <CheckIcon className="size-3.5" />
                        ) : (
                          <BanIcon className="size-3.5" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className={
                            feature.included
                              ? 'font-medium text-white'
                              : 'text-white/45 line-through'
                          }
                        >
                          {feature.name}
                          {feature.usageLimit && (
                            <span className="font-normal text-white/60">
                              {' '}
                              · {feature.usageLimit}
                            </span>
                          )}
                        </p>
                        {feature.description && (
                          <p className="text-[11px] text-white/50">{feature.description}</p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {plan.hasHistoricalRecords && (
              <p className="text-[11px] text-white/45">
                Historical records preserved — deactivate instead of deleting.
              </p>
            )}
          </div>

          <div className="flex shrink-0 flex-col gap-2 border-t border-white/10 px-5 py-3.5">
            <button
              type="button"
              disabled={pending}
              onClick={startEdit}
              className={`${portalPrimaryButton} h-9 w-full text-xs`}
            >
              <PencilIcon className="size-3.5" />
              Edit Plan
            </button>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={pending}
                onClick={handleDuplicate}
                className="focus-visible:outline-brand-400 inline-flex h-9 items-center justify-center border border-white/20 bg-black/30 px-2.5 text-xs font-semibold text-white hover:border-white/40 hover:bg-white/10 focus-visible:outline-2 disabled:opacity-40 motion-safe:transition-colors"
              >
                Duplicate
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  setConfirmDelete(false);
                  setConfirmToggle((open) => !open);
                }}
                className="focus-visible:outline-brand-400 inline-flex h-9 items-center justify-center border border-white/20 bg-black/30 px-2.5 text-xs font-semibold text-white hover:border-white/40 hover:bg-white/10 focus-visible:outline-2 disabled:opacity-40 motion-safe:transition-colors"
              >
                {isActive ? 'Deactivate' : 'Activate'}
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  setConfirmToggle(false);
                  setConfirmDelete((open) => !open);
                }}
                className="focus-visible:outline-brand-400 inline-flex h-9 items-center justify-center border border-rose-400/35 bg-rose-500/10 px-2.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/20 focus-visible:outline-2 disabled:opacity-40 motion-safe:transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </>
      )}
    </dialog>
  );
}
