'use client';

import { useMemo, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import {
  portalField,
  portalGlassPanel,
  portalPrimaryButton,
  portalQuietButton,
} from '@/shared/layout/portal/portal-styles';
import { BanIcon, CheckIcon, CloseIcon, PlusIcon } from '@/shared/ui/icons';
import { PortalSearchField } from '@/shared/ui/portal-search-field';
import { formatPrice } from '@/shared/utils/format-price';
import { duplicateMembershipPlanAction, setMembershipPlanStatusAction } from '../actions';
import {
  countIncludedFeatures,
  filterPlans,
  formatPlanDuration,
  resolveInitialSection,
} from '../lib/membership-plans-rules';
import type {
  FeatureTemplateRecord,
  ManagerMembershipPlansData,
  MembershipPlanRecord,
  PlanStatus,
} from '../types/membership-plans.types';
import { FeatureTemplateFormPanel } from './feature-template-form-panel';
import { FeatureTemplatesSection } from './feature-templates-section';
import { MembershipPlanDetailsModal } from './membership-plan-details-modal';
import { MembershipPlanFormPanel } from './membership-plan-form-panel';

/**
 * Manager Membership Plans explorer with vertical plan cards, compact inline-editable
 * detail modal, and reusable Feature Templates tab (no duplicate page headline).
 */
export function MembershipPlansExplorer({
  locale,
  data,
  initialTab,
}: {
  locale: Locale;
  data: ManagerMembershipPlansData;
  initialTab?: string;
}) {
  const [syncedData, setSyncedData] = useState(data);
  const [plans, setPlans] = useState<MembershipPlanRecord[]>(data.plans);
  const [templates, setTemplates] = useState<FeatureTemplateRecord[]>(data.templates);
  const [section, setSection] = useState<'plans' | 'templates'>(() =>
    resolveInitialSection(initialTab)
  );

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PlanStatus>('all');
  const [branchFilter, setBranchFilter] = useState('all');

  const [modalState, setModalState] = useState<{
    planId: string | null;
    startEditing: boolean;
  }>({ planId: null, startEditing: false });
  const [createPlanOpen, setCreatePlanOpen] = useState(false);
  const [templateForm, setTemplateForm] = useState<{
    open: boolean;
    editing: FeatureTemplateRecord | null;
  }>({ open: false, editing: null });

  const [notice, setNotice] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (syncedData !== data) {
    setSyncedData(data);
    setPlans(data.plans);
    setTemplates(data.templates);
  }

  const matchingPlans = useMemo(
    () => filterPlans(plans, search, statusFilter, branchFilter),
    [plans, search, statusFilter, branchFilter]
  );

  const openPlan = plans.find((plan) => plan.id === modalState.planId) ?? null;

  const showNotice = (message: string) => {
    setErrorBanner(null);
    setNotice(message);
  };

  const handlePlanCreated = (saved: MembershipPlanRecord) => {
    setPlans((current) => [saved, ...current]);
    setCreatePlanOpen(false);
    showNotice(`Created membership plan "${saved.name}".`);
  };

  const handleQuickDuplicatePlan = (plan: MembershipPlanRecord) => {
    setErrorBanner(null);
    startTransition(async () => {
      const result = await duplicateMembershipPlanAction(locale, plan.id);
      if (!result.ok) {
        setErrorBanner(result.message);
        return;
      }
      setPlans((current) => [result.plan, ...current]);
      showNotice(`Created duplicate plan "${result.plan.name}" as inactive.`);
    });
  };

  const handleQuickTogglePlanStatus = (plan: MembershipPlanRecord) => {
    setErrorBanner(null);
    const nextStatus: PlanStatus = plan.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    startTransition(async () => {
      const result = await setMembershipPlanStatusAction(locale, plan.id, nextStatus);
      if (!result.ok) {
        setErrorBanner(result.message);
        return;
      }
      setPlans((current) =>
        current.map((item) => (item.id === result.plan.id ? result.plan : item))
      );
      showNotice(
        nextStatus === 'INACTIVE'
          ? `"${result.plan.name}" deactivated. Historical memberships remain preserved.`
          : `"${result.plan.name}" activated for new sales.`
      );
    });
  };

  const handleTemplateSaved = (saved: FeatureTemplateRecord, isEdit: boolean) => {
    setTemplates((current) =>
      isEdit ? current.map((item) => (item.id === saved.id ? saved : item)) : [saved, ...current]
    );
    setTemplateForm({ open: false, editing: null });
    showNotice(
      isEdit
        ? `Updated template "${saved.name}". Existing plans were not modified.`
        : `Saved feature template "${saved.name}".`
    );
  };

  return (
    <div className="py-1 sm:py-2">
      {notice && (
        <div
          role="status"
          className="border-brand-400/35 bg-brand-400/10 text-brand-200 mb-4 flex items-center justify-between gap-3 border px-4 py-2.5 text-xs font-medium"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notice"
            className="text-brand-200/75 hover:text-white"
          >
            <CloseIcon className="size-3.5" />
          </button>
        </div>
      )}

      {errorBanner && (
        <div
          role="alert"
          className="mb-4 flex items-center justify-between gap-3 border border-rose-400/35 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-200"
        >
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            aria-label="Dismiss error"
            className="text-rose-200/75 hover:text-white"
          >
            <CloseIcon className="size-3.5" />
          </button>
        </div>
      )}

      {/* Section Switcher + Primary Action */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Membership plan views">
          <button
            type="button"
            role="tab"
            aria-selected={section === 'plans'}
            onClick={() => setSection('plans')}
            className={`focus-visible:outline-brand-400 inline-flex h-9 items-center gap-1.5 border px-3 text-xs font-semibold whitespace-nowrap focus-visible:outline-2 motion-safe:transition-colors ${
              section === 'plans'
                ? 'border-brand-400 bg-brand-400/15 text-brand-300'
                : 'border-white/20 bg-black/30 text-white/75 hover:border-white/35 hover:text-white'
            }`}
          >
            <span>Plans</span>
            <span
              className={
                section === 'plans'
                  ? 'text-brand-300/80 tabular-nums'
                  : 'text-white/50 tabular-nums'
              }
            >
              {plans.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={section === 'templates'}
            onClick={() => setSection('templates')}
            className={`focus-visible:outline-brand-400 inline-flex h-9 items-center gap-1.5 border px-3 text-xs font-semibold whitespace-nowrap focus-visible:outline-2 motion-safe:transition-colors ${
              section === 'templates'
                ? 'border-brand-400 bg-brand-400/15 text-brand-300'
                : 'border-white/20 bg-black/30 text-white/75 hover:border-white/35 hover:text-white'
            }`}
          >
            <span>Feature Templates</span>
            <span
              className={
                section === 'templates'
                  ? 'text-brand-300/80 tabular-nums'
                  : 'text-white/50 tabular-nums'
              }
            >
              {templates.length}
            </span>
          </button>
        </div>

        {section === 'plans' ? (
          <button
            type="button"
            onClick={() => {
              setModalState({ planId: null, startEditing: false });
              setCreatePlanOpen(true);
            }}
            className={`${portalPrimaryButton} w-full sm:w-auto`}
          >
            <PlusIcon className="size-4" />
            Create Plan
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setTemplateForm({ open: true, editing: null })}
            className={`${portalPrimaryButton} w-full sm:w-auto`}
          >
            <PlusIcon className="size-4" />
            Create Template
          </button>
        )}
      </div>

      {section === 'templates' ? (
        <FeatureTemplatesSection
          locale={locale}
          templates={templates}
          onCreate={() => setTemplateForm({ open: true, editing: null })}
          onEdit={(template) => setTemplateForm({ open: true, editing: template })}
          onTemplateDuplicated={(copy) => {
            setTemplates((current) => [copy, ...current]);
            showNotice(`Duplicated template "${copy.name}".`);
          }}
          onTemplateDeleted={(deletedId, name) => {
            setTemplates((current) => current.filter((item) => item.id !== deletedId));
            showNotice(`Deleted template "${name}". Existing plans kept their features.`);
          }}
          onError={(msg) => setErrorBanner(msg)}
        />
      ) : (
        <>
          {/* Search + Status & Branch Filters */}
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <PortalSearchField
              label="Search membership plans"
              value={search}
              onChange={setSearch}
              placeholder="Search plan name or feature"
              className="w-full sm:max-w-sm"
            />

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | PlanStatus)}
                className={`${portalField} px-3`}
              >
                <option value="all" className="bg-zinc-900">
                  All statuses
                </option>
                <option value="ACTIVE" className="bg-zinc-900">
                  Active
                </option>
                <option value="INACTIVE" className="bg-zinc-900">
                  Inactive
                </option>
              </select>

              <select
                aria-label="Filter by branch"
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
                className={`${portalField} px-3`}
              >
                <option value="all" className="bg-zinc-900">
                  All branches
                </option>
                {data.branches.map((branch) => (
                  <option key={branch.id} value={branch.id} className="bg-zinc-900">
                    {branch.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {plans.length === 0 ? (
            <section className={`${portalGlassPanel} px-6 py-14 text-center`}>
              <p className="text-sm font-semibold text-white">No membership plans created yet.</p>
              <p className="mt-1 text-xs text-white/65">
                Create your first gym membership plan to start selling subscriptions.
              </p>
              <button
                type="button"
                onClick={() => setCreatePlanOpen(true)}
                className={`${portalPrimaryButton} mt-5`}
              >
                <PlusIcon className="size-4" />
                Create Plan
              </button>
            </section>
          ) : matchingPlans.length === 0 ? (
            <section className={`${portalGlassPanel} px-6 py-12 text-center`}>
              <p className="text-sm font-semibold text-white">
                No membership plans match your search or filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('all');
                  setBranchFilter('all');
                }}
                className={`${portalQuietButton} mt-4`}
              >
                <CloseIcon className="size-4" />
                Clear filters
              </button>
            </section>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {matchingPlans.map((plan) => {
                const isActive = plan.status === 'ACTIVE';
                const includedCount = countIncludedFeatures(plan.features);

                return (
                  <article
                    key={plan.id}
                    onClick={() => setModalState({ planId: plan.id, startEditing: false })}
                    className={`${portalGlassPanel} hover:border-brand-400/45 flex min-h-[22rem] cursor-pointer flex-col justify-between p-5 motion-safe:transition-colors`}
                  >
                    <div className="flex flex-1 flex-col">
                      {/* Header: Status + Name */}
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-base leading-snug font-semibold text-white">
                          {plan.name}
                        </h3>
                        <span
                          className={`inline-flex shrink-0 items-center gap-1.5 text-[11px] font-medium whitespace-nowrap ${
                            isActive ? 'text-white/80' : 'text-white/45'
                          }`}
                        >
                          {!isActive && (
                            <span aria-hidden="true" className="size-1.5 rounded-full bg-red-500" />
                          )}
                          <span>{isActive ? 'Active' : 'Inactive'}</span>
                        </span>
                      </div>

                      {/* Vertical Price Block */}
                      <div className="mt-4 border-b border-white/10 pb-4">
                        <p className="text-brand-400 text-2xl font-bold tracking-tight tabular-nums">
                          {formatPrice(plan.price, plan.currency, locale)}
                        </p>
                        <p className="mt-0.5 text-xs text-white/60">
                          per {formatPlanDuration(plan.durationValue, plan.durationUnit)} ·{' '}
                          {plan.allBranches ? 'All branches' : plan.branchNames.join(', ')}
                        </p>
                      </div>

                      {/* Vertical Feature Preview */}
                      <div className="mt-4 flex-1">
                        <p className="mb-2 text-[11px] font-semibold tracking-[0.06em] text-white/50 uppercase">
                          {includedCount} included
                          {plan.features.length > includedCount
                            ? ` · ${plan.features.length - includedCount} excluded`
                            : ''}
                        </p>
                        <ul className="space-y-1.5">
                          {plan.features.slice(0, 4).map((feature) => (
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
                              <span
                                className={`min-w-0 truncate ${
                                  feature.included ? 'text-white/85' : 'text-white/45 line-through'
                                }`}
                              >
                                {feature.name}
                              </span>
                            </li>
                          ))}
                          {plan.features.length > 4 && (
                            <li className="text-[11px] text-white/45">
                              + {plan.features.length - 4} more features
                            </li>
                          )}
                        </ul>
                      </div>
                    </div>

                    {/* Stacked Compact Footer Actions */}
                    <div
                      className="mt-5 space-y-2 border-t border-white/10 pt-3.5"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => setModalState({ planId: plan.id, startEditing: true })}
                        className="focus-visible:outline-brand-400 inline-flex h-8 w-full items-center justify-center border border-white/20 bg-black/30 px-3 text-xs font-semibold text-white hover:border-white/40 hover:bg-white/10 focus-visible:outline-2 motion-safe:transition-colors"
                      >
                        Edit Plan
                      </button>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => handleQuickDuplicatePlan(plan)}
                          className="focus-visible:outline-brand-400 inline-flex h-8 items-center justify-center border border-white/20 bg-black/30 px-2 text-xs font-semibold text-white hover:border-white/40 hover:bg-white/10 focus-visible:outline-2 disabled:opacity-40 motion-safe:transition-colors"
                        >
                          Duplicate
                        </button>
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => handleQuickTogglePlanStatus(plan)}
                          className="focus-visible:outline-brand-400 inline-flex h-8 items-center justify-center border border-white/20 bg-black/30 px-2 text-xs font-semibold text-white hover:border-white/40 hover:bg-white/10 focus-visible:outline-2 disabled:opacity-40 motion-safe:transition-colors"
                        >
                          {isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {openPlan && (
        <MembershipPlanDetailsModal
          key={`${openPlan.id}-${modalState.startEditing ? 'edit' : 'view'}`}
          locale={locale}
          plan={openPlan}
          branches={data.branches}
          templates={templates}
          initialEditing={modalState.startEditing}
          onClose={() => setModalState({ planId: null, startEditing: false })}
          onPlanUpdated={(updated, message) => {
            setPlans((current) => current.map((item) => (item.id === updated.id ? updated : item)));
            showNotice(message);
          }}
          onPlanDuplicated={(copy) => {
            setPlans((current) => [copy, ...current]);
            setModalState({ planId: copy.id, startEditing: false });
            showNotice(`Created duplicate plan "${copy.name}" as inactive.`);
          }}
          onPlanDeleted={(deletedId, name) => {
            setPlans((current) => current.filter((item) => item.id !== deletedId));
            setModalState({ planId: null, startEditing: false });
            showNotice(`Deleted membership plan "${name}".`);
          }}
        />
      )}

      {createPlanOpen && (
        <MembershipPlanFormPanel
          locale={locale}
          branches={data.branches}
          templates={templates}
          editing={null}
          onClose={() => setCreatePlanOpen(false)}
          onSaved={(saved) => handlePlanCreated(saved)}
        />
      )}

      {templateForm.open && (
        <FeatureTemplateFormPanel
          locale={locale}
          editing={templateForm.editing}
          onClose={() => setTemplateForm({ open: false, editing: null })}
          onSaved={handleTemplateSaved}
        />
      )}
    </div>
  );
}
