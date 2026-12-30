import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cloneFeaturesForEditor,
  filterPlans,
  formatPlanDuration,
  resolveInitialSection,
  validatePlanInput,
  validateTemplateInput,
} from '../lib/membership-plans-rules';
import { resetMockMembershipPlansForTest } from '../mocks/membership-plans.mock';
import {
  MembershipPlansUnavailableError,
  createFeatureTemplate,
  createMembershipPlan,
  deleteFeatureTemplate,
  deleteMembershipPlan,
  duplicateFeatureTemplate,
  duplicateMembershipPlan,
  getManagerMembershipPlansData,
  setMembershipPlanStatus,
  updateFeatureTemplate,
  updateMembershipPlan,
} from '../services/membership-plans.service';

const fixedNow = new Date('2026-12-30T12:00:00.000Z');

describe('manager membership plans and feature templates', () => {
  beforeEach(() => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
    resetMockMembershipPlansForTest();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    resetMockMembershipPlansForTest();
  });

  it('formats durations and resolves initial tab section cleanly', () => {
    expect(formatPlanDuration(1, 'MONTHS')).toBe('1 month');
    expect(formatPlanDuration(3, 'MONTHS')).toBe('3 months');
    expect(formatPlanDuration(14, 'DAYS')).toBe('14 days');
    expect(formatPlanDuration(1, 'YEARS')).toBe('1 year');
    expect(resolveInitialSection('templates')).toBe('templates');
    expect(resolveInitialSection('list')).toBe('plans');
    expect(resolveInitialSection(undefined)).toBe('plans');
  });

  it('validates plan and template inputs accurately', async () => {
    const data = await getManagerMembershipPlansData({
      gymId: 'mock-gym-a',
      referenceDate: fixedNow,
    });

    const badPlan = validatePlanInput(
      {
        name: data.plans[0].name,
        description: '',
        price: '0',
        durationValue: '0',
        durationUnit: 'MONTHS',
        allBranches: false,
        branchIds: [],
        status: 'ACTIVE',
        features: [{ id: 'f1', name: '   ', description: '', included: true, usageLimit: '' }],
        appliedTemplateName: null,
      },
      data.plans,
      data.branches
    );
    expect(badPlan.name).toBeDefined();
    expect(badPlan.price).toBeDefined();
    expect(badPlan.durationValue).toBeDefined();
    expect(badPlan.branchIds).toBeDefined();
    expect(badPlan.features).toBeDefined();

    const badTemplate = validateTemplateInput(
      { name: data.templates[0].name, description: '', features: [] },
      data.templates
    );
    expect(badTemplate.name).toBeDefined();
    expect(badTemplate.features).toBeDefined();
  });

  it('creates, updates, duplicates, and deactivates plans while keeping gym isolation', async () => {
    const created = await createMembershipPlan(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      {
        name: 'Student Quarterly',
        description: 'Discounted 3-month access.',
        price: '4200',
        durationValue: '3',
        durationUnit: 'MONTHS',
        allBranches: false,
        branchIds: ['branch-a-bole'],
        status: 'ACTIVE',
        features: [
          {
            id: 'tmp-1',
            name: 'Swimming pool access',
            description: 'Morning lap hours',
            included: true,
            usageLimit: '3 visits / week',
          },
          {
            id: 'tmp-2',
            name: 'Locker access',
            description: '',
            included: false,
            usageLimit: '',
          },
        ],
        appliedTemplateName: null,
      }
    );
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    expect(created.plan.price).toBe(4200);
    expect(created.plan.durationValue).toBe(3);
    expect(created.plan.features[0].usageLimit).toBe('3 visits / week');
    expect(created.plan.features[1].included).toBe(false);

    // Duplicate produces independent inactive copy with fresh feature IDs
    const dup = await duplicateMembershipPlan(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      created.plan.id
    );
    expect(dup.ok).toBe(true);
    if (!dup.ok) return;
    expect(dup.plan.id).not.toBe(created.plan.id);
    expect(dup.plan.status).toBe('INACTIVE');
    expect(dup.plan.hasHistoricalRecords).toBe(false);
    expect(dup.plan.features[0].id).not.toBe(created.plan.features[0].id);

    // Update price & branch access
    const updated = await updateMembershipPlan(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      created.plan.id,
      {
        name: 'Student Quarterly',
        description: 'Updated description.',
        price: '4500',
        durationValue: '3',
        durationUnit: 'MONTHS',
        allBranches: true,
        branchIds: [],
        status: 'ACTIVE',
        features: cloneFeaturesForEditor(created.plan.features),
        appliedTemplateName: null,
      }
    );
    expect(updated.ok).toBe(true);
    if (updated.ok) {
      expect(updated.plan.price).toBe(4500);
      expect(updated.plan.allBranches).toBe(true);
    }

    // Deactivate plan preserves it in list
    const deactivated = await setMembershipPlanStatus(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      created.plan.id,
      'INACTIVE'
    );
    expect(deactivated.ok).toBe(true);
    if (deactivated.ok) expect(deactivated.plan.status).toBe('INACTIVE');

    // Cross-gym isolation check
    const gymB = await getManagerMembershipPlansData({
      gymId: 'mock-gym-b',
      referenceDate: fixedNow,
    });
    expect(gymB.plans.some((plan) => plan.id === created.plan.id)).toBe(false);

    // Unused plan can be deleted permanently
    const deletedCopy = await deleteMembershipPlan(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      dup.plan.id
    );
    expect(deletedCopy.ok).toBe(true);

    // Historical seeded plan cannot be deleted
    const historicalPlan = (
      await getManagerMembershipPlansData({ gymId: 'mock-gym-a', referenceDate: fixedNow })
    ).plans.find((plan) => plan.hasHistoricalRecords);
    expect(historicalPlan).toBeDefined();
    const blockedDelete = await deleteMembershipPlan(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      historicalPlan!.id
    );
    expect(blockedDelete.ok).toBe(false);

    // Cross-gym delete is rejected
    const crossGymDelete = await deleteMembershipPlan(
      { gymId: 'mock-gym-b', referenceDate: fixedNow },
      created.plan.id
    );
    expect(crossGymDelete.ok).toBe(false);

    // Filter check
    const gymA = await getManagerMembershipPlansData({
      gymId: 'mock-gym-a',
      referenceDate: fixedNow,
    });
    const poolPlans = filterPlans(gymA.plans, 'swimming', 'all', 'all');
    expect(poolPlans.length).toBe(1);
  });

  it('keeps plans isolated when a template is edited or deleted after being copied', async () => {
    const tpl = await createFeatureTemplate(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      {
        name: 'Custom Recovery Template',
        description: 'Sauna & mobility preset.',
        features: [
          {
            id: 't1',
            name: 'Sauna access',
            description: 'Evening hours',
            included: true,
            usageLimit: '2 / week',
          },
        ],
      }
    );
    expect(tpl.ok).toBe(true);
    if (!tpl.ok) return;

    // Apply (copy) template into a new plan
    const copiedFeatures = cloneFeaturesForEditor(tpl.template.features);
    copiedFeatures.push({
      id: 'extra',
      name: 'Mobility session',
      description: 'Plan-specific bonus',
      included: true,
      usageLimit: '1 / month',
    });

    const plan = await createMembershipPlan(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      {
        name: 'Recovery Monthly',
        description: '',
        price: '3100',
        durationValue: '1',
        durationUnit: 'MONTHS',
        allBranches: true,
        branchIds: [],
        status: 'ACTIVE',
        features: copiedFeatures,
        appliedTemplateName: tpl.template.name,
      }
    );
    expect(plan.ok).toBe(true);
    if (!plan.ok) return;

    // Duplicate & edit the original template
    const dupTpl = await duplicateFeatureTemplate(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      tpl.template.id
    );
    expect(dupTpl.ok).toBe(true);

    const editedTpl = await updateFeatureTemplate(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      tpl.template.id,
      {
        name: 'Custom Recovery Template',
        description: 'Changed template.',
        features: [
          {
            id: 't-new',
            name: 'Ice bath access',
            description: 'Replacement item',
            included: true,
            usageLimit: '',
          },
        ],
      }
    );
    expect(editedTpl.ok).toBe(true);

    // Delete original template
    const deleted = await deleteFeatureTemplate(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      tpl.template.id
    );
    expect(deleted.ok).toBe(true);

    // Existing plan MUST retain its own copied features untouched
    const reloaded = await getManagerMembershipPlansData({
      gymId: 'mock-gym-a',
      referenceDate: fixedNow,
    });
    const savedPlan = reloaded.plans.find((p) => p.id === plan.plan.id);
    expect(savedPlan?.features.map((f) => f.name)).toEqual(['Sauna access', 'Mobility session']);
  });

  it('throws MembershipPlansUnavailableError when mock mode is disabled', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(getManagerMembershipPlansData({ referenceDate: fixedNow })).rejects.toThrow(
      MembershipPlansUnavailableError
    );
  });
});
